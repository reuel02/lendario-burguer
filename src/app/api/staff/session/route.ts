import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  return NextResponse.json(
    {
      authenticated: true,
      staff: session,
      realtimeMode: isSupabaseConfigured() ? "supabase" : "sse",
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
