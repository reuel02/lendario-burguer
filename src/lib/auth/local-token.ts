import crypto from "node:crypto";
import type { StaffSession } from "@/lib/domain/types";

export const STAFF_COOKIE_NAME = "lendario_staff_session";

const DEFAULT_LOCAL_EMAIL = "equipe@lendarioburger.local";
const DEFAULT_LOCAL_PASSWORD = "lendario-equipe-2026";
const DEFAULT_LOCAL_SECRET =
  "lendario-burger-dev-session-secret-alterar-em-producao";

export function getLocalStaffCredentials(): {
  email: string;
  password: string;
  secret: string;
} {
  return {
    email: (process.env.STAFF_EMAIL || DEFAULT_LOCAL_EMAIL).trim().toLowerCase(),
    password: process.env.STAFF_PASSWORD || DEFAULT_LOCAL_PASSWORD,
    secret: process.env.STAFF_SESSION_SECRET || DEFAULT_LOCAL_SECRET,
  };
}

export function constantTimeMatches(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

interface LocalTokenPayload {
  email: string;
  fullName: string;
  role: "STAFF" | "ADMIN";
  exp: number;
}

export function createLocalStaffToken(
  session: StaffSession,
  secret: string = getLocalStaffCredentials().secret,
  ttlMs: number = 24 * 60 * 60 * 1000,
): string {
  const payload: LocalTokenPayload = {
    email: session.email,
    fullName: session.fullName,
    role: session.role,
    exp: Date.now() + ttlMs,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${sig}`;
}

export function verifyLocalStaffToken(
  token: string | undefined | null,
  secret: string = getLocalStaffCredentials().secret,
): StaffSession | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");

  if (!constantTimeMatches(signature, expectedSig)) {
    return null;
  }

  try {
    const raw = Buffer.from(encodedPayload, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as Partial<LocalTokenPayload>;
    if (
      typeof parsed.email !== "string" ||
      typeof parsed.fullName !== "string" ||
      (parsed.role !== "STAFF" && parsed.role !== "ADMIN") ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return {
      email: parsed.email,
      fullName: parsed.fullName,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}
