import { describe, expect, it } from "vitest";
import { buildCatalogFromOfficialMenu } from "@/data/official-menu";

describe("Cardápio Oficial — Lendário Burger", () => {
  const catalog = buildCatalogFromOfficialMenu();

  it("contém exatamente as 7 categorias oficiais na ordem correta", () => {
    expect(catalog.categories.map((c) => c.slug)).toEqual([
      "hamburgueres",
      "hot-dog",
      "porcoes",
      "pasteis",
      "acai",
      "bebidas",
      "combos",
    ]);
  });

  it("contém exatamente os 31 produtos oficiais com preços fiéis em centavos", () => {
    expect(catalog.products).toHaveLength(31);

    const priceBySlug = new Map(
      catalog.products.map((p) => [p.slug, p.priceCents]),
    );

    // Hambúrgueres
    expect(priceBySlug.get("tradicional")).toBe(2000);
    expect(priceBySlug.get("egg-burger")).toBe(2200);
    expect(priceBySlug.get("egg-bacon")).toBe(2400);
    expect(priceBySlug.get("bacon-burger")).toBe(2990);
    expect(priceBySlug.get("calabrese-egg")).toBe(2890);
    expect(priceBySlug.get("calabresa-burger")).toBe(2690);
    expect(priceBySlug.get("frango")).toBe(2590);
    expect(priceBySlug.get("x-tudo")).toBe(4000);

    // Hot Dog
    expect(priceBySlug.get("hot-dog-simples")).toBe(1600);
    expect(priceBySlug.get("hot-dog-gourmet-bacon")).toBe(2200);
    expect(priceBySlug.get("hot-dog-gourmet-calabresa")).toBe(2200);

    // Porções
    expect(priceBySlug.get("batata-frita-400g")).toBe(1900);
    expect(priceBySlug.get("calabresa-com-fritas")).toBe(2900);
    expect(priceBySlug.get("fritas-cheddar-bacon")).toBe(3600);

    // Pastéis
    expect(priceBySlug.get("pastel-1-recheio")).toBe(1300);
    expect(priceBySlug.get("pastel-2-recheios")).toBe(1400);
    expect(priceBySlug.get("pastel-3-recheios")).toBe(1600);

    // Açaí
    expect(priceBySlug.get("acai-300ml")).toBe(2290);
    expect(priceBySlug.get("acai-500ml")).toBe(3200);
    expect(priceBySlug.get("acai-700ml")).toBe(3900);
    expect(priceBySlug.get("acai-1-litro")).toBe(5400);

    // Bebidas
    expect(priceBySlug.get("coca-cola-350ml")).toBe(700);
    expect(priceBySlug.get("fanta-laranja-350ml")).toBe(700);
    expect(priceBySlug.get("fanta-limao-350ml")).toBe(700);
    expect(priceBySlug.get("kuat-uva-350ml")).toBe(700);
    expect(priceBySlug.get("guarana-antarctica-350ml")).toBe(700);
    expect(priceBySlug.get("agua-mineral-500ml")).toBe(300);
    expect(priceBySlug.get("suco-de-copo-300ml")).toBe(900);
    expect(priceBySlug.get("coca-cola-600ml")).toBe(900);
    expect(priceBySlug.get("coca-cola-1-litro")).toBe(1300);

    // Combos
    expect(priceBySlug.get("combo-2-lanches")).toBe(7990);
  });

  it("anexa acompanhamentos e complementos somente aos produtos aplicáveis", () => {
    const bySlug = new Map(catalog.products.map((p) => [p.slug, p]));

    for (const p of catalog.products) {
      if (["hamburgueres", "hot-dog", "porcoes", "bebidas"].includes(p.categorySlug)) {
        expect(p.optionGroups).toEqual([]);
      }
    }

    const p1 = bySlug.get("pastel-1-recheio")!;
    expect(p1.optionGroups).toHaveLength(1);
    expect(p1.optionGroups[0].minSelections).toBe(1);
    expect(p1.optionGroups[0].maxSelections).toBe(1);
    expect(p1.optionGroups[0].items).toHaveLength(15);

    const p2 = bySlug.get("pastel-2-recheios")!;
    expect(p2.optionGroups[0].minSelections).toBe(2);
    expect(p2.optionGroups[0].maxSelections).toBe(2);
    expect(p2.optionGroups[0].items).toHaveLength(15);

    const p3 = bySlug.get("pastel-3-recheios")!;
    expect(p3.optionGroups[0].minSelections).toBe(3);
    expect(p3.optionGroups[0].maxSelections).toBe(3);
    expect(p3.optionGroups[0].items).toHaveLength(15);

    const acai = bySlug.get("acai-500ml")!;
    expect(acai.optionGroups).toHaveLength(1);
    expect(acai.optionGroups[0].minSelections).toBe(0);
    expect(acai.optionGroups[0].maxSelections).toBe(12);
    expect(acai.optionGroups[0].items).toHaveLength(12);

    const combo = bySlug.get("combo-2-lanches")!;
    expect(combo.optionGroups).toHaveLength(3);
    expect(combo.optionGroups[0].items).toHaveLength(8);
    expect(combo.optionGroups[1].items).toHaveLength(8);
    expect(combo.optionGroups[2].items).toHaveLength(2);
  });
});
