import { NextResponse } from "next/server";
import { requireStaffSession } from "@/lib/auth/session";
import { updateOrderStatusSchema } from "@/lib/domain/validation";
import { publishOrderEvent } from "@/lib/realtime/event-bus";
import { getRepository } from "@/lib/repositories";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await requireStaffSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 },
    );
  }

  const parsed = updateOrderStatusSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Status inválido." },
      { status: 400 },
    );
  }

  try {
    const repo = getRepository();
    const updated = await repo.updateOrderStatus(id, parsed.data.status);
    if (!updated) {
      return NextResponse.json(
        { error: "Pedido não encontrado." },
        { status: 404 },
      );
    }

    publishOrderEvent({ type: "order_updated", order: updated });

    return NextResponse.json(
      { order: updated },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Erro ao atualizar status do pedido:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar status do pedido." },
      { status: 500 },
    );
  }
}
