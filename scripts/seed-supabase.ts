import { readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { OFFICIAL_MENU } from "../src/data/official-menu";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  try {
    const content = readFileSync(envPath, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env.local opcional se variáveis já estiverem no ambiente
  }
}

async function main() {
  loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "Erro: defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local antes de executar o seed.",
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("Carregando cardápio oficial do Lendário Burger no Supabase...");

  const { error: catErr } = await supabase.from("categories").upsert(
    OFFICIAL_MENU.categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      subtitle: c.subtitle,
      sort_order: c.sortOrder,
      is_active: true,
    })),
    { onConflict: "id" },
  );
  if (catErr) throw catErr;

  const { error: grpErr } = await supabase.from("option_groups").upsert(
    OFFICIAL_MENU.optionGroups.map((g) => ({
      id: g.id,
      slug: g.slug,
      name: g.name,
      description: g.description,
      selection_type: g.selectionType,
      min_selections: g.minSelections,
      max_selections: g.maxSelections,
      is_active: true,
    })),
    { onConflict: "id" },
  );
  if (grpErr) throw grpErr;

  const optionItemsPayload = OFFICIAL_MENU.optionGroups.flatMap((g) =>
    g.items.map((item) => ({
      id: item.id,
      option_group_id: g.id,
      slug: item.slug,
      name: item.name,
      price_cents: item.priceCents,
      sort_order: item.sortOrder,
      is_active: true,
    })),
  );
  const { error: itemErr } = await supabase
    .from("option_items")
    .upsert(optionItemsPayload, { onConflict: "id" });
  if (itemErr) throw itemErr;

  const { error: prodErr } = await supabase.from("products").upsert(
    OFFICIAL_MENU.products.map((p) => ({
      id: p.id,
      slug: p.slug,
      category_id: p.categoryId,
      name: p.name,
      description: p.description,
      price_cents: p.priceCents,
      image_url: p.imageUrl,
      sort_order: p.sortOrder,
      is_active: true,
    })),
    { onConflict: "id" },
  );
  if (prodErr) throw prodErr;

  const productIds = OFFICIAL_MENU.products.map((p) => p.id);
  const { error: delLinksErr } = await supabase
    .from("product_option_groups")
    .delete()
    .in("product_id", productIds);
  if (delLinksErr) throw delLinksErr;

  const linkRows = OFFICIAL_MENU.products.flatMap((p) =>
    p.optionGroupIds.map((groupId, idx) => ({
      product_id: p.id,
      option_group_id: groupId,
      sort_order: idx + 1,
    })),
  );
  if (linkRows.length > 0) {
    const { error: linkErr } = await supabase
      .from("product_option_groups")
      .insert(linkRows);
    if (linkErr) throw linkErr;
  }

  console.log(
    `Seed concluído: ${OFFICIAL_MENU.categories.length} categorias, ${OFFICIAL_MENU.products.length} produtos, ${OFFICIAL_MENU.optionGroups.length} grupos de complementos.`,
  );
}

main().catch((err) => {
  console.error("Falha ao executar seed no Supabase:", err);
  process.exit(1);
});
