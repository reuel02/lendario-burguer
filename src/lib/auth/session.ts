import { cookies } from "next/headers";
import type { StaffSession } from "@/lib/domain/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import {
  STAFF_COOKIE_NAME,
  constantTimeMatches,
  createLocalStaffToken,
  getLocalStaffCredentials,
  verifyLocalStaffToken,
} from "@/lib/auth/local-token";

export async function getStaffSession(): Promise<StaffSession | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) return null;

      const admin = createSupabaseAdminClient();
      const { data: profile, error: profileErr } = await admin
        .from("staff_profiles")
        .select("user_id, email, full_name, role, is_active")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (profileErr || !profile) return null;

      return {
        userId: profile.user_id,
        email: profile.email,
        fullName: profile.full_name,
        role: profile.role === "ADMIN" ? "ADMIN" : "STAFF",
      };
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  return verifyLocalStaffToken(token);
}

export async function requireStaffSession(): Promise<StaffSession | null> {
  return getStaffSession();
}

export async function signInStaff(
  emailInput: string,
  passwordInput: string,
): Promise<{ ok: true; session: StaffSession } | { ok: false; error: string }> {
  const normalizedEmail = emailInput.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: passwordInput,
    });

    if (error || !data.user) {
      return { ok: false, error: "E-mail ou senha inválidos." };
    }

    const admin = createSupabaseAdminClient();
    const { data: profile, error: profileErr } = await admin
      .from("staff_profiles")
      .select("user_id, email, full_name, role, is_active")
      .eq("user_id", data.user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (profileErr || !profile) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: "Este usuário não possui acesso ativo de equipe.",
      };
    }

    return {
      ok: true,
      session: {
        userId: profile.user_id,
        email: profile.email,
        fullName: profile.full_name,
        role: profile.role === "ADMIN" ? "ADMIN" : "STAFF",
      },
    };
  }

  const expected = getLocalStaffCredentials();
  const emailMatches = constantTimeMatches(normalizedEmail, expected.email);
  const passwordMatches = constantTimeMatches(passwordInput, expected.password);

  if (!emailMatches || !passwordMatches) {
    return { ok: false, error: "E-mail ou senha inválidos." };
  }

  const session: StaffSession = {
    email: expected.email,
    fullName: "Equipe Lendário Burger",
    role: "ADMIN",
  };
  const token = createLocalStaffToken(session, expected.secret);
  const cookieStore = await cookies();
  cookieStore.set(STAFF_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 24 * 60 * 60,
  });

  return { ok: true, session };
}

export async function signOutStaff(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return;
  }

  const cookieStore = await cookies();
  cookieStore.delete(STAFF_COOKIE_NAME);
}
