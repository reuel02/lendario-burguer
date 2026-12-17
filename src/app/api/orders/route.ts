import { NextResponse } from "next/server";
import { createOrderSchema } from "@/lib/domain/validation";
import {
  OrderValidationError,
  buildValidatedOrderPayload,
  toPublicOrderConfirmation,
} from "@/lib/domain/order-pricing";
import { publishOrderEvent } from "@/lib/realtime/event-bus";
import { getRepository } from "@/lib/repositories";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido (JSON esperado)." },
      { status: 400 },
    );
  }

  const parsed = createOrderSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Dados do pedido inválidos.",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const repo = getRepository();
    const catalog = await repo.getActiveCatalog();
    const validated = buildValidatedOrderPayload(parsed.data, catalog);
    const { order, deduplicated } = await repo.createOrder(validated);

    if (!deduplicated) {
      publishOrderEvent({ type: "order_created", order });
    }

    return NextResponse.json(
      {
        deduplicated,
        order: toPublicOrderConfirmation(order),
      },
      {
        status: deduplicated ? 200 : 201,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    if (error instanceof OrderValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }

    console.error("Erro ao registrar pedido:", error);
    return NextResponse.json(
      {
        error:
          "Não foi possível registrar seu pedido no momento. Tente novamente.",
      },
      { status: 500 },
    );
  }
}
