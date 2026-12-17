import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";

export async function GET() {
  const session = await requireStaffSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const repo = getRepository();
    const orders = await repo.listOrders();
    return NextResponse.json(
      { orders },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Erro ao listar pedidos:", error);
    return NextResponse.json(
      { error: "Erro ao carregar pedidos." },
      { status: 500 },
    );
  }
}
