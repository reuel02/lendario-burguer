import type {
  CategoryDTO,
  MenuCatalogDTO,
  OptionGroupDTO,
  OptionItemDTO,
  OrderDTO,
  OrderItemOptionSnapshot,
  OrderItemSnapshot,
  OrderStatus,
  ProductDTO,
} from "@/lib/domain/types";
import type { ValidatedOrderInsert } from "@/lib/domain/order-pricing";
import type {
  CreateOrderResult,
  DataRepository,
} from "@/lib/repositories/types";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

interface RawOptionItemRow {
  id: string;
  option_group_id: string;
  slug: string;
  name: string;
  price_cents: number;
  sort_order: number;
}

interface RawOptionGroupRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  selection_type: "SINGLE" | "MULTIPLE";
  min_selections: number;
  max_selections: number;
}

interface RawProductOptionGroupRow {
  product_id: string;
  option_group_id: string;
  sort_order: number;
}

interface RawOrderItemOptionRow {
  id: string;
  option_item_id: string | null;
  option_group_name_snapshot: string;
  option_item_name_snapshot: string;
  option_price_cents_snapshot: number;
  created_at?: string;
}

interface RawOrderItemRow {
  id: string;
  product_id: string | null;
  product_name_snapshot: string;
  unit_price_cents_snapshot: number;
  quantity: number;
  line_total_cents: number;
  created_at?: string;
  order_item_options?: RawOrderItemOptionRow[];
}

interface RawOrderRow {
  id: string;
  order_number: number;
  idempotency_key: string;
  source: string;
  order_type: "DINE_IN" | "DELIVERY";
  status: OrderStatus;
  customer_name: string;
  table_number: string | null;
  customer_phone: string | null;
  delivery_address: string | null;
  payment_method: "PIX" | "CASH" | "CARD_ON_DELIVERY" | null;
  subtotal_cents: number;
  total_cents: number;
  created_at: string;
  updated_at: string;
  preparing_at: string | null;
  finished_at: string | null;
  order_items?: RawOrderItemRow[];
}

function mapSupabaseOrderRow(row: RawOrderRow): OrderDTO {
  const items: OrderItemSnapshot[] = [...(row.order_items ?? [])]
    .sort((a, b) =>
      String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
    )
    .map((item) => {
      const options: OrderItemOptionSnapshot[] = [
        ...(item.order_item_options ?? []),
      ]
        .sort((a, b) =>
          String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
        )
        .map((opt) => ({
          id: opt.id,
          optionItemId: opt.option_item_id,
          optionGroupNameSnapshot: opt.option_group_name_snapshot,
          optionItemNameSnapshot: opt.option_item_name_snapshot,
          optionPriceCentsSnapshot: opt.option_price_cents_snapshot,
        }));

      return {
        id: item.id,
        productId: item.product_id,
        productNameSnapshot: item.product_name_snapshot,
        unitPriceCentsSnapshot: item.unit_price_cents_snapshot,
        quantity: item.quantity,
        lineTotalCents: item.line_total_cents,
        options,
      };
    });

  return {
    id: row.id,
    orderNumber: row.order_number,
    idempotencyKey: row.idempotency_key,
    source: row.source,
    orderType: row.order_type,
    status: row.status,
    customerName: row.customer_name,
    tableNumber: row.table_number,
    customerPhone: row.customer_phone,
    deliveryAddress: row.delivery_address,
    paymentMethod: row.payment_method,
    subtotalCents: row.subtotal_cents,
    totalCents: row.total_cents,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    preparingAt: row.preparing_at,
    finishedAt: row.finished_at,
    items,
  };
}

export class SupabaseRepository implements DataRepository {
  async getActiveCatalog(): Promise<MenuCatalogDTO> {
    const admin = createSupabaseAdminClient();

    const [catRes, prodRes, grpRes, optRes, linkRes] = await Promise.all([
      admin
        .from("categories")
        .select("id, slug, name, subtitle, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      admin
        .from("products")
        .select(
          "id, slug, category_id, name, description, price_cents, image_url, sort_order",
        )
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      admin
        .from("option_groups")
        .select(
          "id, slug, name, description, selection_type, min_selections, max_selections",
        )
        .eq("is_active", true),
      admin
        .from("option_items")
        .select("id, option_group_id, slug, name, price_cents, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      admin
        .from("product_option_groups")
        .select("product_id, option_group_id, sort_order")
        .order("sort_order", { ascending: true }),
    ]);

    if (catRes.error) throw catRes.error;
    if (prodRes.error) throw prodRes.error;
    if (grpRes.error) throw grpRes.error;
    if (optRes.error) throw optRes.error;
    if (linkRes.error) throw linkRes.error;

    const categories: CategoryDTO[] = (catRes.data ?? []).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      subtitle: c.subtitle,
      sortOrder: c.sort_order,
    }));

    const catById = new Map(categories.map((c) => [c.id, c]));

    const itemsByGroup = new Map<string, OptionItemDTO[]>();
    for (const rawItem of (optRes.data ?? []) as RawOptionItemRow[]) {
      const list = itemsByGroup.get(rawItem.option_group_id) ?? [];
      list.push({
        id: rawItem.id,
        slug: rawItem.slug,
        name: rawItem.name,
        priceCents: rawItem.price_cents,
        sortOrder: rawItem.sort_order,
      });
      itemsByGroup.set(rawItem.option_group_id, list);
    }

    const groupsById = new Map<string, RawOptionGroupRow>(
      ((grpRes.data ?? []) as RawOptionGroupRow[]).map((g) => [g.id, g]),
    );

    const linksByProduct = new Map<string, RawProductOptionGroupRow[]>();
    for (const link of (linkRes.data ?? []) as RawProductOptionGroupRow[]) {
      const list = linksByProduct.get(link.product_id) ?? [];
      list.push(link);
      linksByProduct.set(link.product_id, list);
    }

    const products: ProductDTO[] = (prodRes.data ?? [])
      .filter((p) => catById.has(p.category_id))
      .sort((a, b) => {
        const catDiff =
          (catById.get(a.category_id)?.sortOrder ?? 99) -
          (catById.get(b.category_id)?.sortOrder ?? 99);
        if (catDiff !== 0) return catDiff;
        return a.sort_order - b.sort_order;
      })
      .map((p) => {
        const cat = catById.get(p.category_id)!;
        const productLinks = linksByProduct.get(p.id) ?? [];
        const optionGroups: OptionGroupDTO[] = productLinks
          .map((link) => {
            const grp = groupsById.get(link.option_group_id);
            if (!grp) return null;
            return {
              id: grp.id,
              slug: grp.slug,
              name: grp.name,
              description: grp.description,
              selectionType: grp.selection_type,
              minSelections: grp.min_selections,
              maxSelections: grp.max_selections,
              sortOrder: link.sort_order,
              items: itemsByGroup.get(grp.id) ?? [],
            };
          })
          .filter((g): g is OptionGroupDTO => g !== null);

        return {
          id: p.id,
          slug: p.slug,
          categoryId: p.category_id,
          categorySlug: cat.slug,
          name: p.name,
          description: p.description,
          priceCents: p.price_cents,
          imageUrl: p.image_url,
          sortOrder: p.sort_order,
          optionGroups,
        };
      });

    return { categories, products };
  }

  async createOrder(input: ValidatedOrderInsert): Promise<CreateOrderResult> {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.rpc("create_order_atomic", {
      p_order: input,
    });

    if (error) {
      throw error;
    }

    const result = data as { deduplicated: boolean; order: OrderDTO };
    return {
      deduplicated: Boolean(result.deduplicated),
      order: result.order,
    };
  }

  async listOrders(): Promise<OrderDTO[]> {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("orders")
      .select("*, order_items (*, order_item_options (*))")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) throw error;
    return ((data ?? []) as RawOrderRow[]).map(mapSupabaseOrderRow);
  }

  async getOrderById(id: string): Promise<OrderDTO | null> {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("orders")
      .select("*, order_items (*, order_item_options (*))")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return mapSupabaseOrderRow(data as RawOrderRow);
  }

  async updateOrderStatus(
    id: string,
    status: OrderStatus,
  ): Promise<OrderDTO | null> {
    const admin = createSupabaseAdminClient();
    const existing = await this.getOrderById(id);
    if (!existing) return null;

    const nowIso = new Date().toISOString();
    const patch: {
      status: OrderStatus;
      preparing_at?: string | null;
      finished_at?: string | null;
    } = { status };

    if (status === "NEW") {
      patch.preparing_at = existing.preparingAt;
      patch.finished_at = null;
    } else if (status === "PREPARING") {
      patch.preparing_at = existing.preparingAt ?? nowIso;
      patch.finished_at = null;
    } else if (status === "FINISHED") {
      patch.preparing_at = existing.preparingAt ?? nowIso;
      patch.finished_at = existing.finishedAt ?? nowIso;
    }

    const { error } = await admin.from("orders").update(patch).eq("id", id);
    if (error) throw error;

    return this.getOrderById(id);
  }
}
