import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () =>
      Array.from(cookieJar.entries()).map(([name, value]) => ({ name, value })),
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
}));

vi.mock("next/server", async () => {
  const actual = await vi.importActual<typeof import("next/server")>("next/server");
  return {
    ...actual,
    connection: async () => undefined,
  };
});

import { GET as getMenuRoute } from "@/app/api/menu/route";
import { POST as createOrderRoute } from "@/app/api/orders/route";
import { POST as staffLoginRoute } from "@/app/api/staff/login/route";
import { POST as staffLogoutRoute } from "@/app/api/staff/logout/route";
import { GET as listOrdersRoute } from "@/app/api/staff/orders/route";
import { GET as getOrderRoute } from "@/app/api/staff/orders/[id]/route";
import { PATCH as updateOrderStatusRoute } from "@/app/api/staff/orders/[id]/status/route";
import { GET as streamOrdersRoute } from "@/app/api/staff/orders/stream/route";

let tmpDir = "";
let previousDbPath: string | undefined;

beforeEach(() => {
  cookieJar.clear();
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "lendario-api-"));
  previousDbPath = process.env.SQLITE_DB_PATH;
  process.env.SQLITE_DB_PATH = path.join(tmpDir, "api-test.sqlite");
});

afterEach(() => {
  if (previousDbPath === undefined) {
    delete process.env.SQLITE_DB_PATH;
  } else {
    process.env.SQLITE_DB_PATH = previousDbPath;
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("Fluxo de API, segurança da equipe e idempotência", () => {
  it("carrega o cardápio oficial pela rota GET /api/menu", async () => {
    const res = await getMenuRoute();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      categories: unknown[];
      products: unknown[];
    };
    expect(body.categories).toHaveLength(7);
    expect(body.products).toHaveLength(31);
  });

  it("bloqueia rotas privadas da equipe (401) para quem não está autenticado", async () => {
    const listRes = await listOrdersRoute();
    expect(listRes.status).toBe(401);

    const detailRes = await getOrderRoute(
      new Request("http://localhost/api/staff/orders/fake-id"),
      { params: Promise.resolve({ id: "fake-id" }) },
    );
    expect(detailRes.status).toBe(401);

    const patchRes = await updateOrderStatusRoute(
      new Request("http://localhost/api/staff/orders/fake-id/status", {
        method: "PATCH",
        body: JSON.stringify({ status: "PREPARING" }),
      }),
      { params: Promise.resolve({ id: "fake-id" }) },
    );
    expect(patchRes.status).toBe(401);

    const streamRes = await streamOrdersRoute(
      new Request("http://localhost/api/staff/orders/stream"),
    );
    expect(streamRes.status).toBe(401);
  });

  it("impede duplicidade em clique duplo/concorrência e não expõe telefone/endereço no retorno público", async () => {
    const deliveryPayload = {
      idempotencyKey: "double-click-idem-9999",
      orderType: "DELIVERY",
      customerName: "Fernanda Lima",
      customerPhone: "(13) 99123-4567",
      deliveryAddress: "Av. da Praia, 100 - Centro",
      paymentMethod: "PIX",
      items: [
        {
          productId: "prod-x-tudo",
          quantity: 1,
          selectedOptionIds: [],
        },
      ],
    };

    const [resA, resB] = await Promise.all([
      createOrderRoute(
        new Request("http://localhost/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(deliveryPayload),
        }),
      ),
      createOrderRoute(
        new Request("http://localhost/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(deliveryPayload),
        }),
      ),
    ]);

    expect([200, 201]).toContain(resA.status);
    expect([200, 201]).toContain(resB.status);

    const dataA = (await resA.json()) as {
      deduplicated: boolean;
      order: Record<string, unknown>;
    };
    const dataB = (await resB.json()) as {
      deduplicated: boolean;
      order: Record<string, unknown>;
    };

    expect(dataA.order.id).toBe(dataB.order.id);
    expect(dataA.order.orderNumber).toBe(1);
    expect(dataA.deduplicated !== dataB.deduplicated).toBe(true);

    // Resposta pública não pode vazar dados sensíveis
    expect(dataA.order.customerPhone).toBeUndefined();
    expect(dataA.order.deliveryAddress).toBeUndefined();
  });

  it("permite login da equipe, listagem completa, avanço no Kanban e logout seguro", async () => {
    // Cria pedido No local apenas com nome e mesa
    const dineInRes = await createOrderRoute(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: "dine-in-idem-0001",
          orderType: "DINE_IN",
          customerName: "Lucas",
          tableNumber: "07",
          items: [
            {
              productId: "prod-acai-300ml",
              quantity: 1,
              selectedOptionIds: ["opt-acai-granola", "opt-acai-banana"],
            },
          ],
        }),
      }),
    );
    expect(dineInRes.status).toBe(201);
    const dineInJson = (await dineInRes.json()) as {
      order: { id: string; orderNumber: number; status: string };
    };
    expect(dineInJson.order.status).toBe("NEW");

    // Login com senha errada falha (401)
    const badLogin = await staffLoginRoute(
      new Request("http://localhost/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "equipe@lendarioburger.local",
          password: "errada",
        }),
      }),
    );
    expect(badLogin.status).toBe(401);

    // Login válido grava cookie da equipe
    const loginRes = await staffLoginRoute(
      new Request("http://localhost/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "equipe@lendarioburger.local",
          password: "lendario-equipe-2026",
        }),
      }),
    );
    expect(loginRes.status).toBe(200);

    // Equipe autenticada consulta pedidos e avança as 3 colunas
    const listRes = await listOrdersRoute();
    expect(listRes.status).toBe(200);
    const listData = (await listRes.json()) as {
      orders: Array<{ id: string; status: string; source: string }>;
    };
    expect(listData.orders).toHaveLength(1);
    expect(listData.orders[0].source).toBe("Cardápio próprio");

    const prepRes = await updateOrderStatusRoute(
      new Request(
        `http://localhost/api/staff/orders/${dineInJson.order.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "PREPARING" }),
        },
      ),
      { params: Promise.resolve({ id: dineInJson.order.id }) },
    );
    expect(prepRes.status).toBe(200);
    expect(((await prepRes.json()) as { order: { status: string } }).order.status).toBe(
      "PREPARING",
    );

    const finishRes = await updateOrderStatusRoute(
      new Request(
        `http://localhost/api/staff/orders/${dineInJson.order.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "FINISHED" }),
        },
      ),
      { params: Promise.resolve({ id: dineInJson.order.id }) },
    );
    expect(finishRes.status).toBe(200);
    expect(
      ((await finishRes.json()) as { order: { status: string } }).order.status,
    ).toBe("FINISHED");

    // Logout invalida o acesso novamente
    await staffLogoutRoute();
    const afterLogout = await listOrdersRoute();
    expect(afterLogout.status).toBe(401);
  });
});
