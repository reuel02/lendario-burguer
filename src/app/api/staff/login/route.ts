import { NextResponse } from "next/server";
import { signInStaff } from "@/lib/auth/session";
import { staffLoginSchema } from "@/lib/domain/validation";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 },
    );
  }

  const parsed = staffLoginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Credenciais inválidas." },
      { status: 400 },
    );
  }

  const result = await signInStaff(parsed.data.email, parsed.data.password);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  return NextResponse.json(
    { authenticated: true, staff: result.session },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
