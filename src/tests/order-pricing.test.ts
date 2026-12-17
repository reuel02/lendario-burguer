import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildCatalogFromOfficialMenu } from "@/data/official-menu";
import {
  OrderValidationError,
  buildValidatedOrderPayload,
} from "@/lib/domain/order-pricing";
import { createOrderSchema } from "@/lib/domain/validation";
import { SqliteRepository } from "@/lib/repositories/sqlite-repository";

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("Validação estrita e cálculo de preços no servidor", () => {
  const catalog = buildCatalogFromOfficialMenu();

  it("rejeita campos extras ou inválidos por tipo de pedido", () => {
    // Pedido No local não pode enviar telefone, endereço, pagamento nem total adulterado
    const invalidDineIn = createOrderSchema.safeParse({
      idempotencyKey: "idem-key-12345678",
      orderType: "DINE_IN",
      customerName: "Ana",
      tableNumber: "05",
      customerPhone: "13999999999",
      items: [{ productId: "prod-tradicional", quantity: 1, selectedOptionIds: [] }],
    });
    expect(invalidDineIn.success).toBe(false);

    // Pedido Delivery não pode enviar tableNumber e exige forma de pagamento
    const invalidDelivery = createOrderSchema.safeParse({
      idempotencyKey: "idem-key-12345678",
      orderType: "DELIVERY",
      customerName: "Bruno",
      customerPhone: "(13) 98888-7777",
      deliveryAddress: "Rua A, 120",
      tableNumber: "02",
      paymentMethod: "PIX",
      items: [{ productId: "prod-tradicional", quantity: 1, selectedOptionIds: [] }],
    });
    expect(invalidDelivery.success).toBe(false);

    const missingPayment = createOrderSchema.safeParse({
      idempotencyKey: "idem-key-12345678",
      orderType: "DELIVERY",
      customerName: "Bruno",
      customerPhone: "(13) 98888-7777",
      deliveryAddress: "Rua A, 120",
      items: [{ productId: "prod-tradicional", quantity: 1, selectedOptionIds: [] }],
    });
    expect(missingPayment.success).toBe(false);
  });

  it("recalcula preços no servidor e rejeita complementos indevidos ou regras violadas", () => {
    // Rejeita complemento de açaí em hambúrguer
    expect(() =>
      buildValidatedOrderPayload(
        {
          idempotencyKey: "idem-key-12345678",
          orderType: "DINE_IN",
          customerName: "Carlos",
          tableNumber: "03",
          items: [
            {
              productId: "prod-tradicional",
              quantity: 1,
              selectedOptionIds: ["opt-acai-granola"],
            },
          ],
        },
        catalog,
      ),
    ).toThrow(OrderValidationError);

    // Rejeita pastel 2 recheios com apenas 1 recheio
    expect(() =>
      buildValidatedOrderPayload(
        {
          idempotencyKey: "idem-key-12345678",
          orderType: "DINE_IN",
          customerName: "Carlos",
          tableNumber: "03",
          items: [
            {
              productId: "prod-pastel-2-recheios",
              quantity: 1,
              selectedOptionIds: ["opt-pastel-recheios-2-carne"],
            },
          ],
        },
        catalog,
      ),
    ).toThrow(OrderValidationError);

    // Aceita pastel 2 recheios com exatamente 2 recheios + combo válido e calcula total oficial
    const validated = buildValidatedOrderPayload(
      {
        idempotencyKey: "idem-key-valid-123",
        orderType: "DELIVERY",
        customerName: "Marina",
        customerPhone: "(13) 98196-2135",
        deliveryAddress: "Av. Principal, 450 - Centro",
        paymentMethod: "CARD_ON_DELIVERY",
        items: [
          {
            productId: "prod-pastel-2-recheios",
            quantity: 2,
            selectedOptionIds: [
              "opt-pastel-recheios-2-carne",
              "opt-pastel-recheios-2-queijo",
            ],
          },
          {
            productId: "prod-combo-2-lanches",
            quantity: 1,
            selectedOptionIds: [
              "opt-combo-lanche-1-bacon-burger",
              "opt-combo-lanche-2-egg-burger",
              "opt-combo-refri-coca-1l",
            ],
          },
        ],
      },
      catalog,
    );

    expect(validated.source).toBe("Cardápio próprio");
    expect(validated.customerPhone).toBe("13981962135");
    // 2 x 14,00 (28,00) + 1 x 79,90 = 107,90 (10790 centavos)
    expect(validated.totalCents).toBe(10790);
    expect(validated.items[0].productNameSnapshot).toBe("Pastel 2 Recheios");
    expect(validated.items[0].options).toHaveLength(2);
  });

  it("preserva snapshot imutável do pedido após alterações futuras no cardápio", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lendario-snap-"));
    tempDirs.push(tmpDir);
    const dbPath = path.join(tmpDir, "test.sqlite");
    const repo = new SqliteRepository(dbPath);

    const catalogSnapshot = await repo.getActiveCatalog();
    const validated = buildValidatedOrderPayload(
      {
        idempotencyKey: "idem-snapshot-test-01",
        orderType: "DINE_IN",
        customerName: "João",
        tableNumber: "09",
        items: [
          {
            productId: "prod-tradicional",
            quantity: 2,
            selectedOptionIds: [],
          },
        ],
      },
      catalogSnapshot,
    );

    const { order } = await repo.createOrder(validated);
    expect(order.totalCents).toBe(4000);

    // Altera o preço e o nome do produto diretamente no banco (simulando mudança futura no cardápio)
    const db = repo.getDb();
    db.prepare(
      "UPDATE products SET name = 'Tradicional Alterado', price_cents = 9900 WHERE id = 'prod-tradicional'",
    ).run();

    const savedOrder = await repo.getOrderById(order.id);
    expect(savedOrder).not.toBeNull();
    expect(savedOrder!.totalCents).toBe(4000);
    expect(savedOrder!.items[0].productNameSnapshot).toBe("Tradicional");
    expect(savedOrder!.items[0].unitPriceCentsSnapshot).toBe(2000);
  });
});
