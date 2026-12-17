import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { OFFICIAL_MENU } from "@/data/official-menu";
import type {
  CategoryDTO,
  MenuCatalogDTO,
  OptionGroupDTO,
  OptionItemDTO,
  OrderDTO,
  OrderItemOptionSnapshot,
  OrderItemSnapshot,
  OrderStatus,
  OrderType,
  PaymentMethod,
  ProductDTO,
} from "@/lib/domain/types";
import type { ValidatedOrderInsert } from "@/lib/domain/order-pricing";
import type {
  CreateOrderResult,
  DataRepository,
} from "@/lib/repositories/types";

declare global {
  var __lendarioSqliteDbs: Map<string, DatabaseSync> | undefined;
}

function getDbRegistry(): Map<string, DatabaseSync> {
  if (!globalThis.__lendarioSqliteDbs) {
    globalThis.__lendarioSqliteDbs = new Map<string, DatabaseSync>();
  }
  return globalThis.__lendarioSqliteDbs;
}

function resolveDbPath(customPath?: string): string {
  const raw =
    customPath ??
    process.env.SQLITE_DB_PATH ??
    path.resolve(process.cwd(), "data", "lendario-burger.sqlite");
  if (raw === ":memory:") return raw;
  return path.isAbsolute(raw)
    ? raw
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), raw);
}

function initializeSchema(db: DatabaseSync, isMemory: boolean): void {
  if (!isMemory) {
    db.exec("PRAGMA journal_mode = WAL;");
  }
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS counters (
      name TEXT PRIMARY KEY,
      value INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      subtitle TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      name TEXT NOT NULL,
      description TEXT,
      price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
      image_url TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS option_groups (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      selection_type TEXT NOT NULL CHECK (selection_type IN ('SINGLE', 'MULTIPLE')),
      min_selections INTEGER NOT NULL DEFAULT 0,
      max_selections INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS option_items (
      id TEXT PRIMARY KEY,
      option_group_id TEXT NOT NULL REFERENCES option_groups(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      price_cents INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS product_option_groups (
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      option_group_id TEXT NOT NULL REFERENCES option_groups(id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (product_id, option_group_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number INTEGER NOT NULL UNIQUE,
      idempotency_key TEXT NOT NULL UNIQUE,
      source TEXT NOT NULL DEFAULT 'Cardápio próprio',
      order_type TEXT NOT NULL CHECK (order_type IN ('DINE_IN', 'DELIVERY')),
      status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'PREPARING', 'FINISHED')),
      customer_name TEXT NOT NULL,
      table_number TEXT,
      customer_phone TEXT,
      delivery_address TEXT,
      payment_method TEXT CHECK (payment_method IN ('PIX', 'CASH', 'CARD_ON_DELIVERY')),
      subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
      total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      preparing_at TEXT,
      finished_at TEXT,
      CHECK (
        (
          order_type = 'DINE_IN'
          AND table_number IS NOT NULL
          AND length(trim(table_number)) > 0
          AND customer_phone IS NULL
          AND delivery_address IS NULL
          AND payment_method IS NULL
        )
        OR
        (
          order_type = 'DELIVERY'
          AND table_number IS NULL
          AND customer_phone IS NOT NULL
          AND length(trim(customer_phone)) > 0
          AND delivery_address IS NOT NULL
          AND length(trim(delivery_address)) > 0
          AND payment_method IS NOT NULL
        )
      )
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
      product_name_snapshot TEXT NOT NULL,
      unit_price_cents_snapshot INTEGER NOT NULL CHECK (unit_price_cents_snapshot >= 0),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0),
      sort_index INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS order_item_options (
      id TEXT PRIMARY KEY,
      order_item_id TEXT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
      option_item_id TEXT REFERENCES option_items(id) ON DELETE SET NULL,
      option_group_name_snapshot TEXT NOT NULL,
      option_item_name_snapshot TEXT NOT NULL,
      option_price_cents_snapshot INTEGER NOT NULL DEFAULT 0 CHECK (option_price_cents_snapshot >= 0),
      sort_index INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders (status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items (order_id);
    CREATE INDEX IF NOT EXISTS idx_order_item_options_item ON order_item_options (order_item_id);
  `);
}

function seedOfficialMenuIfEmpty(db: DatabaseSync): void {
  const row = db
    .prepare("SELECT COUNT(*) AS cnt FROM categories")
    .get() as { cnt: number };
  if (Number(row.cnt) > 0) return;

  db.exec("BEGIN IMMEDIATE;");
  try {
    const insertCat = db.prepare(
      "INSERT INTO categories (id, slug, name, subtitle, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)",
    );
    for (const c of OFFICIAL_MENU.categories) {
      insertCat.run(c.id, c.slug, c.name, c.subtitle, c.sortOrder);
    }

    const insertGrp = db.prepare(
      "INSERT INTO option_groups (id, slug, name, description, selection_type, min_selections, max_selections, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)",
    );
    const insertOpt = db.prepare(
      "INSERT INTO option_items (id, option_group_id, slug, name, price_cents, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)",
    );
    for (const g of OFFICIAL_MENU.optionGroups) {
      insertGrp.run(
        g.id,
        g.slug,
        g.name,
        g.description,
        g.selectionType,
        g.minSelections,
        g.maxSelections,
      );
      for (const item of g.items) {
        insertOpt.run(
          item.id,
          g.id,
          item.slug,
          item.name,
          item.priceCents,
          item.sortOrder,
        );
      }
    }

    const insertProd = db.prepare(
      "INSERT INTO products (id, slug, category_id, name, description, price_cents, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)",
    );
    const insertLink = db.prepare(
      "INSERT INTO product_option_groups (product_id, option_group_id, sort_order) VALUES (?, ?, ?)",
    );
    for (const p of OFFICIAL_MENU.products) {
      insertProd.run(
        p.id,
        p.slug,
        p.categoryId,
        p.name,
        p.description,
        p.priceCents,
        p.imageUrl,
        p.sortOrder,
      );
      p.optionGroupIds.forEach((groupId, idx) => {
        insertLink.run(p.id, groupId, idx + 1);
      });
    }

    db.prepare(
      "INSERT OR IGNORE INTO counters (name, value) VALUES ('order_number', 0)",
    ).run();

    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

export class SqliteRepository implements DataRepository {
  private readonly dbPath: string;

  constructor(customDbPath?: string) {
    this.dbPath = resolveDbPath(customDbPath);
  }

  getDb(): DatabaseSync {
    const isMemory = this.dbPath === ":memory:";
    const registry = getDbRegistry();

    if (!isMemory && registry.has(this.dbPath)) {
      return registry.get(this.dbPath)!;
    }

    if (!isMemory) {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    }

    const db = new DatabaseSync(this.dbPath);
    initializeSchema(db, isMemory);
    seedOfficialMenuIfEmpty(db);

    if (!isMemory) {
      registry.set(this.dbPath, db);
    }
    return db;
  }

  async getActiveCatalog(): Promise<MenuCatalogDTO> {
    const db = this.getDb();

    const catRows = db
      .prepare(
        "SELECT id, slug, name, subtitle, sort_order FROM categories WHERE is_active = 1 ORDER BY sort_order ASC",
      )
      .all() as Array<{
      id: string;
      slug: string;
      name: string;
      subtitle: string | null;
      sort_order: number;
    }>;

    const categories: CategoryDTO[] = catRows.map((c) => ({
      id: String(c.id),
      slug: String(c.slug),
      name: String(c.name),
      subtitle: c.subtitle !== null ? String(c.subtitle) : null,
      sortOrder: Number(c.sort_order),
    }));

    const catById = new Map(categories.map((c) => [c.id, c]));

    const grpRows = db
      .prepare(
        "SELECT id, slug, name, description, selection_type, min_selections, max_selections FROM option_groups WHERE is_active = 1",
      )
      .all() as Array<{
      id: string;
      slug: string;
      name: string;
      description: string | null;
      selection_type: "SINGLE" | "MULTIPLE";
      min_selections: number;
      max_selections: number;
    }>;

    const groupsById = new Map(
      grpRows.map((g) => [
        String(g.id),
        {
          id: String(g.id),
          slug: String(g.slug),
          name: String(g.name),
          description: g.description !== null ? String(g.description) : null,
          selectionType: g.selection_type,
          minSelections: Number(g.min_selections),
          maxSelections: Number(g.max_selections),
        },
      ]),
    );

    const optRows = db
      .prepare(
        "SELECT id, option_group_id, slug, name, price_cents, sort_order FROM option_items WHERE is_active = 1 ORDER BY sort_order ASC",
      )
      .all() as Array<{
      id: string;
      option_group_id: string;
      slug: string;
      name: string;
      price_cents: number;
      sort_order: number;
    }>;

    const optionsByGroup = new Map<string, OptionItemDTO[]>();
    for (const o of optRows) {
      const grpId = String(o.option_group_id);
      const list = optionsByGroup.get(grpId) ?? [];
      list.push({
        id: String(o.id),
        slug: String(o.slug),
        name: String(o.name),
        priceCents: Number(o.price_cents),
        sortOrder: Number(o.sort_order),
      });
      optionsByGroup.set(grpId, list);
    }

    const linkRows = db
      .prepare(
        "SELECT product_id, option_group_id, sort_order FROM product_option_groups ORDER BY sort_order ASC",
      )
      .all() as Array<{
      product_id: string;
      option_group_id: string;
      sort_order: number;
    }>;

    const linksByProduct = new Map<
      string,
      Array<{ groupId: string; sortOrder: number }>
    >();
    for (const link of linkRows) {
      const pid = String(link.product_id);
      const list = linksByProduct.get(pid) ?? [];
      list.push({
        groupId: String(link.option_group_id),
        sortOrder: Number(link.sort_order),
      });
      linksByProduct.set(pid, list);
    }

    const prodRows = db
      .prepare(
        "SELECT id, slug, category_id, name, description, price_cents, image_url, sort_order FROM products WHERE is_active = 1 ORDER BY sort_order ASC",
      )
      .all() as Array<{
      id: string;
      slug: string;
      category_id: string;
      name: string;
      description: string | null;
      price_cents: number;
      image_url: string | null;
      sort_order: number;
    }>;

    const products: ProductDTO[] = prodRows
      .filter((p) => catById.has(String(p.category_id)))
      .sort((a, b) => {
        const catDiff =
          (catById.get(String(a.category_id))?.sortOrder ?? 99) -
          (catById.get(String(b.category_id))?.sortOrder ?? 99);
        if (catDiff !== 0) return catDiff;
        return Number(a.sort_order) - Number(b.sort_order);
      })
      .map((p) => {
        const pid = String(p.id);
        const cat = catById.get(String(p.category_id))!;
        const pLinks = linksByProduct.get(pid) ?? [];
        const optionGroups: OptionGroupDTO[] = pLinks
          .map((link) => {
            const grp = groupsById.get(link.groupId);
            if (!grp) return null;
            return {
              ...grp,
              sortOrder: link.sortOrder,
              items: optionsByGroup.get(grp.id) ?? [],
            };
          })
          .filter((g): g is OptionGroupDTO => g !== null);

        return {
          id: pid,
          slug: String(p.slug),
          categoryId: String(p.category_id),
          categorySlug: cat.slug,
          name: String(p.name),
          description: p.description !== null ? String(p.description) : null,
          priceCents: Number(p.price_cents),
          imageUrl: p.image_url !== null ? String(p.image_url) : null,
          sortOrder: Number(p.sort_order),
          optionGroups,
        };
      });

    return { categories, products };
  }

  private hydrateOrder(db: DatabaseSync, orderId: string): OrderDTO | null {
    const orderRow = db
      .prepare("SELECT * FROM orders WHERE id = ?")
      .get(orderId) as Record<string, unknown> | undefined;
    if (!orderRow) return null;

    const itemRows = db
      .prepare(
        "SELECT * FROM order_items WHERE order_id = ? ORDER BY sort_index ASC",
      )
      .all(orderId) as Array<Record<string, unknown>>;

    const items: OrderItemSnapshot[] = itemRows.map((itemRow) => {
      const itemId = String(itemRow.id);
      const optRows = db
        .prepare(
          "SELECT * FROM order_item_options WHERE order_item_id = ? ORDER BY sort_index ASC",
        )
        .all(itemId) as Array<Record<string, unknown>>;

      const options: OrderItemOptionSnapshot[] = optRows.map((opt) => ({
        id: String(opt.id),
        optionItemId:
          opt.option_item_id !== null ? String(opt.option_item_id) : null,
        optionGroupNameSnapshot: String(opt.option_group_name_snapshot),
        optionItemNameSnapshot: String(opt.option_item_name_snapshot),
        optionPriceCentsSnapshot: Number(opt.option_price_cents_snapshot),
      }));

      return {
        id: itemId,
        productId:
          itemRow.product_id !== null ? String(itemRow.product_id) : null,
        productNameSnapshot: String(itemRow.product_name_snapshot),
        unitPriceCentsSnapshot: Number(itemRow.unit_price_cents_snapshot),
        quantity: Number(itemRow.quantity),
        lineTotalCents: Number(itemRow.line_total_cents),
        options,
      };
    });

    return {
      id: String(orderRow.id),
      orderNumber: Number(orderRow.order_number),
      idempotencyKey: String(orderRow.idempotency_key),
      source: String(orderRow.source),
      orderType: String(orderRow.order_type) as OrderType,
      status: String(orderRow.status) as OrderStatus,
      customerName: String(orderRow.customer_name),
      tableNumber:
        orderRow.table_number !== null ? String(orderRow.table_number) : null,
      customerPhone:
        orderRow.customer_phone !== null
          ? String(orderRow.customer_phone)
          : null,
      deliveryAddress:
        orderRow.delivery_address !== null
          ? String(orderRow.delivery_address)
          : null,
      paymentMethod:
        orderRow.payment_method !== null
          ? (String(orderRow.payment_method) as PaymentMethod)
          : null,
      subtotalCents: Number(orderRow.subtotal_cents),
      totalCents: Number(orderRow.total_cents),
      createdAt: String(orderRow.created_at),
      updatedAt: String(orderRow.updated_at),
      preparingAt:
        orderRow.preparing_at !== null ? String(orderRow.preparing_at) : null,
      finishedAt:
        orderRow.finished_at !== null ? String(orderRow.finished_at) : null,
      items,
    };
  }

  async createOrder(input: ValidatedOrderInsert): Promise<CreateOrderResult> {
    const db = this.getDb();

    db.exec("BEGIN IMMEDIATE;");
    try {
      const existing = db
        .prepare("SELECT id FROM orders WHERE idempotency_key = ? LIMIT 1")
        .get(input.idempotencyKey) as { id: string } | undefined;

      if (existing) {
        const order = this.hydrateOrder(db, String(existing.id))!;
        db.exec("COMMIT;");
        return { order, deduplicated: true };
      }

      db.prepare(
        "INSERT OR IGNORE INTO counters (name, value) VALUES ('order_number', 0)",
      ).run();
      db.prepare(
        "UPDATE counters SET value = value + 1 WHERE name = 'order_number'",
      ).run();
      const counterRow = db
        .prepare("SELECT value FROM counters WHERE name = 'order_number'")
        .get() as { value: number };
      const orderNumber = Number(counterRow.value);

      const orderId = crypto.randomUUID();
      const nowIso = new Date().toISOString();

      db.prepare(
        `INSERT INTO orders (
          id, order_number, idempotency_key, source, order_type, status,
          customer_name, table_number, customer_phone, delivery_address, payment_method,
          subtotal_cents, total_cents, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'NEW', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        orderId,
        orderNumber,
        input.idempotencyKey,
        input.source,
        input.orderType,
        input.customerName,
        input.tableNumber,
        input.customerPhone,
        input.deliveryAddress,
        input.paymentMethod,
        input.subtotalCents,
        input.totalCents,
        nowIso,
        nowIso,
      );

      const insertItemStmt = db.prepare(
        `INSERT INTO order_items (
          id, order_id, product_id, product_name_snapshot, unit_price_cents_snapshot,
          quantity, line_total_cents, sort_index
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      const insertOptStmt = db.prepare(
        `INSERT INTO order_item_options (
          id, order_item_id, option_item_id, option_group_name_snapshot,
          option_item_name_snapshot, option_price_cents_snapshot, sort_index
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      );

      input.items.forEach((item, itemIdx) => {
        const orderItemId = crypto.randomUUID();
        insertItemStmt.run(
          orderItemId,
          orderId,
          item.productId,
          item.productNameSnapshot,
          item.unitPriceCentsSnapshot,
          item.quantity,
          item.lineTotalCents,
          itemIdx,
        );

        item.options.forEach((opt, optIdx) => {
          insertOptStmt.run(
            crypto.randomUUID(),
            orderItemId,
            opt.optionItemId,
            opt.optionGroupNameSnapshot,
            opt.optionItemNameSnapshot,
            opt.optionPriceCentsSnapshot,
            optIdx,
          );
        });
      });

      const order = this.hydrateOrder(db, orderId)!;
      db.exec("COMMIT;");
      return { order, deduplicated: false };
    } catch (err) {
      db.exec("ROLLBACK;");
      throw err;
    }
  }

  async listOrders(): Promise<OrderDTO[]> {
    const db = this.getDb();
    const rows = db
      .prepare("SELECT id FROM orders ORDER BY created_at DESC LIMIT 200")
      .all() as Array<{ id: string }>;

    return rows
      .map((r) => this.hydrateOrder(db, String(r.id)))
      .filter((o): o is OrderDTO => o !== null);
  }

  async getOrderById(id: string): Promise<OrderDTO | null> {
    const db = this.getDb();
    return this.hydrateOrder(db, id);
  }

  async updateOrderStatus(
    id: string,
    status: OrderStatus,
  ): Promise<OrderDTO | null> {
    const db = this.getDb();
    const existing = this.hydrateOrder(db, id);
    if (!existing) return null;

    const nowIso = new Date().toISOString();
    const preparingAt =
      status === "NEW" ? existing.preparingAt : (existing.preparingAt ?? nowIso);
    const finishedAt =
      status === "FINISHED" ? (existing.finishedAt ?? nowIso) : null;

    db.prepare(
      `UPDATE orders
       SET status = ?, updated_at = ?, preparing_at = ?, finished_at = ?
       WHERE id = ?`,
    ).run(status, nowIso, preparingAt, finishedAt, id);

    return this.hydrateOrder(db, id);
  }
}
