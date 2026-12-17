import type {
  CategoryDTO,
  MenuCatalogDTO,
  OptionGroupDTO,
  OptionItemDTO,
  ProductDTO,
  SelectionType,
} from "@/lib/domain/types";

export interface OfficialCategorySeed {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  sortOrder: number;
}

export interface OfficialOptionItemSeed {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  sortOrder: number;
}

export interface OfficialOptionGroupSeed {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  selectionType: SelectionType;
  minSelections: number;
  maxSelections: number;
  items: OfficialOptionItemSeed[];
}

export interface OfficialProductSeed {
  id: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  sortOrder: number;
  optionGroupIds: string[];
}

export interface OfficialMenuSeed {
  categories: OfficialCategorySeed[];
  optionGroups: OfficialOptionGroupSeed[];
  products: OfficialProductSeed[];
}

const PASTEL_FILLINGS: readonly { slug: string; name: string }[] = [
  { slug: "carne", name: "Carne" },
  { slug: "frango", name: "Frango" },
  { slug: "calabresa", name: "Calabresa" },
  { slug: "pizza", name: "Pizza" },
  { slug: "presunto", name: "Presunto" },
  { slug: "bacon", name: "Bacon" },
  { slug: "milho", name: "Milho" },
  { slug: "azeitona", name: "Azeitona" },
  { slug: "tomate", name: "Tomate" },
  { slug: "ovo", name: "Ovo" },
  { slug: "brocolis", name: "Brócolis" },
  { slug: "carne-seca", name: "Carne seca" },
  { slug: "queijo", name: "Queijo" },
  { slug: "palmito", name: "Palmito" },
  { slug: "cheddar", name: "Cheddar" },
];

function buildPastelFillingItems(groupSlug: string): OfficialOptionItemSeed[] {
  return PASTEL_FILLINGS.map((filling, index) => ({
    id: `opt-${groupSlug}-${filling.slug}`,
    slug: `${groupSlug}-${filling.slug}`,
    name: filling.name,
    priceCents: 0,
    sortOrder: index + 1,
  }));
}

const ACAI_COMPLEMENTS: readonly { slug: string; name: string }[] = [
  { slug: "leite-condensado", name: "Leite condensado" },
  { slug: "leite-em-po", name: "Leite em pó" },
  { slug: "granola", name: "Granola" },
  { slug: "farinha-lactea", name: "Farinha láctea" },
  { slug: "chocolate-granulado", name: "Chocolate granulado" },
  { slug: "mms", name: "M&M's" },
  { slug: "confeti", name: "Confeti" },
  { slug: "coco-ralado", name: "Coco ralado" },
  { slug: "pacoca", name: "Paçoca" },
  { slug: "banana", name: "Banana" },
  { slug: "morango", name: "Morango" },
  { slug: "kiwi", name: "Kiwi" },
];

const COMBO_BURGERS: readonly { slug: string; name: string }[] = [
  { slug: "tradicional", name: "Tradicional" },
  { slug: "egg-burger", name: "Egg Burger" },
  { slug: "egg-bacon", name: "Egg Bacon" },
  { slug: "bacon-burger", name: "Bacon Burger" },
  { slug: "calabrese-egg", name: "Calabrese Egg" },
  { slug: "calabresa-burger", name: "Calabresa Burger" },
  { slug: "frango", name: "Frango" },
  { slug: "x-tudo", name: "X Tudo" },
];

function buildComboBurgerItems(groupSlug: string): OfficialOptionItemSeed[] {
  return COMBO_BURGERS.map((burger, index) => ({
    id: `opt-${groupSlug}-${burger.slug}`,
    slug: `${groupSlug}-${burger.slug}`,
    name: burger.name,
    priceCents: 0,
    sortOrder: index + 1,
  }));
}

export const OFFICIAL_MENU: OfficialMenuSeed = {
  categories: [
    {
      id: "cat-hamburgueres",
      slug: "hamburgueres",
      name: "Hambúrgueres",
      subtitle: "Hambúrgueres artesanais • Carne 100% bovina • Pão de qualidade",
      sortOrder: 1,
    },
    {
      id: "cat-hot-dog",
      slug: "hot-dog",
      name: "Hot Dog",
      subtitle: null,
      sortOrder: 2,
    },
    {
      id: "cat-porcoes",
      slug: "porcoes",
      name: "Porções",
      subtitle: null,
      sortOrder: 3,
    },
    {
      id: "cat-pasteis",
      slug: "pasteis",
      name: "Pastéis",
      subtitle: "Escolha os recheios conforme o tamanho do seu pastel",
      sortOrder: 4,
    },
    {
      id: "cat-acai",
      slug: "acai",
      name: "Açaí",
      subtitle: "Complementos do açaí disponíveis sem custo adicional listado",
      sortOrder: 5,
    },
    {
      id: "cat-bebidas",
      slug: "bebidas",
      name: "Bebidas",
      subtitle: null,
      sortOrder: 6,
    },
    {
      id: "cat-combos",
      slug: "combos",
      name: "Combos",
      subtitle: null,
      sortOrder: 7,
    },
  ],
  optionGroups: [
    {
      id: "grp-pastel-recheios-1",
      slug: "pastel-recheios-1",
      name: "Escolha 1 recheio",
      description: "Selecione exatamente 1 sabor de recheio do cardápio oficial.",
      selectionType: "SINGLE",
      minSelections: 1,
      maxSelections: 1,
      items: buildPastelFillingItems("pastel-recheios-1"),
    },
    {
      id: "grp-pastel-recheios-2",
      slug: "pastel-recheios-2",
      name: "Escolha 2 recheios",
      description: "Selecione exatamente 2 sabores de recheio do cardápio oficial.",
      selectionType: "MULTIPLE",
      minSelections: 2,
      maxSelections: 2,
      items: buildPastelFillingItems("pastel-recheios-2"),
    },
    {
      id: "grp-pastel-recheios-3",
      slug: "pastel-recheios-3",
      name: "Escolha 3 recheios",
      description: "Selecione exatamente 3 sabores de recheio do cardápio oficial.",
      selectionType: "MULTIPLE",
      minSelections: 3,
      maxSelections: 3,
      items: buildPastelFillingItems("pastel-recheios-3"),
    },
    {
      id: "grp-acai-complementos",
      slug: "acai-complementos",
      name: "Complementos do Açaí",
      description: "Opcional. Selecione os complementos que desejar.",
      selectionType: "MULTIPLE",
      minSelections: 0,
      maxSelections: ACAI_COMPLEMENTS.length,
      items: ACAI_COMPLEMENTS.map((comp, index) => ({
        id: `opt-acai-${comp.slug}`,
        slug: `acai-${comp.slug}`,
        name: comp.name,
        priceCents: 0,
        sortOrder: index + 1,
      })),
    },
    {
      id: "grp-combo-lanche-1",
      slug: "combo-lanche-1",
      name: "1º Lanche do Combo",
      description: "Escolha o primeiro lanche artesanal.",
      selectionType: "SINGLE",
      minSelections: 1,
      maxSelections: 1,
      items: buildComboBurgerItems("combo-lanche-1"),
    },
    {
      id: "grp-combo-lanche-2",
      slug: "combo-lanche-2",
      name: "2º Lanche do Combo",
      description: "Escolha o segundo lanche artesanal.",
      selectionType: "SINGLE",
      minSelections: 1,
      maxSelections: 1,
      items: buildComboBurgerItems("combo-lanche-2"),
    },
    {
      id: "grp-combo-refri",
      slug: "combo-refri",
      name: "Refrigerante do Combo",
      description: "Escolha entre Coca Cola 600ml ou Coca Cola 1 Litro.",
      selectionType: "SINGLE",
      minSelections: 1,
      maxSelections: 1,
      items: [
        {
          id: "opt-combo-refri-coca-600ml",
          slug: "combo-refri-coca-600ml",
          name: "Coca Cola 600ml",
          priceCents: 0,
          sortOrder: 1,
        },
        {
          id: "opt-combo-refri-coca-1l",
          slug: "combo-refri-coca-1l",
          name: "Coca Cola 1 Litro",
          priceCents: 0,
          sortOrder: 2,
        },
      ],
    },
  ],
  products: [
    // Hambúrgueres (8)
    {
      id: "prod-tradicional",
      slug: "tradicional",
      categoryId: "cat-hamburgueres",
      categorySlug: "hamburgueres",
      name: "Tradicional",
      description: "Pão, hambúrguer artesanal, queijo, alface, tomate e molho especial.",
      priceCents: 2000,
      imageUrl: null,
      sortOrder: 1,
      optionGroupIds: [],
    },
    {
      id: "prod-egg-burger",
      slug: "egg-burger",
      categoryId: "cat-hamburgueres",
      categorySlug: "hamburgueres",
      name: "Egg Burger",
      description: "Tradicional + ovo.",
      priceCents: 2200,
      imageUrl: null,
      sortOrder: 2,
      optionGroupIds: [],
    },
    {
      id: "prod-egg-bacon",
      slug: "egg-bacon",
      categoryId: "cat-hamburgueres",
      categorySlug: "hamburgueres",
      name: "Egg Bacon",
      description:
        "Hambúrguer artesanal (160g a 180g), queijo, bacon, ovo, alface, tomate e molho especial.",
      priceCents: 2400,
      imageUrl: null,
      sortOrder: 3,
      optionGroupIds: [],
    },
    {
      id: "prod-bacon-burger",
      slug: "bacon-burger",
      categoryId: "cat-hamburgueres",
      categorySlug: "hamburgueres",
      name: "Bacon Burger",
      description: "Hambúrguer artesanal, queijo, bacon, alface, tomate e molho especial.",
      priceCents: 2990,
      imageUrl: null,
      sortOrder: 4,
      optionGroupIds: [],
    },
    {
      id: "prod-calabrese-egg",
      slug: "calabrese-egg",
      categoryId: "cat-hamburgueres",
      categorySlug: "hamburgueres",
      name: "Calabrese Egg",
      description:
        "Hambúrguer artesanal, calabresa, ovo, queijo, alface, tomate e molho especial.",
      priceCents: 2890,
      imageUrl: null,
      sortOrder: 5,
      optionGroupIds: [],
    },
    {
      id: "prod-calabresa-burger",
      slug: "calabresa-burger",
      categoryId: "cat-hamburgueres",
      categorySlug: "hamburgueres",
      name: "Calabresa Burger",
      description: "Hambúrguer artesanal, calabresa, queijo, alface, tomate e molho especial.",
      priceCents: 2690,
      imageUrl: null,
      sortOrder: 6,
      optionGroupIds: [],
    },
    {
      id: "prod-frango",
      slug: "frango",
      categoryId: "cat-hamburgueres",
      categorySlug: "hamburgueres",
      name: "Frango",
      description: "Filé de frango empanado, queijo, alface, tomate e molho especial.",
      priceCents: 2590,
      imageUrl: null,
      sortOrder: 7,
      optionGroupIds: [],
    },
    {
      id: "prod-x-tudo",
      slug: "x-tudo",
      categoryId: "cat-hamburgueres",
      categorySlug: "hamburgueres",
      name: "X Tudo",
      description:
        "Hambúrguer artesanal, queijo, presunto, bacon, ovo, alface, tomate e molho especial.",
      priceCents: 4000,
      imageUrl: null,
      sortOrder: 8,
      optionGroupIds: [],
    },

    // Hot Dog (3)
    {
      id: "prod-hot-dog-simples",
      slug: "hot-dog-simples",
      categoryId: "cat-hot-dog",
      categorySlug: "hot-dog",
      name: "Hot dog simples",
      description: "Pão, salsicha, milho, ervilha, vinagrete, molho especial e batata palha.",
      priceCents: 1600,
      imageUrl: null,
      sortOrder: 1,
      optionGroupIds: [],
    },
    {
      id: "prod-hot-dog-gourmet-bacon",
      slug: "hot-dog-gourmet-bacon",
      categoryId: "cat-hot-dog",
      categorySlug: "hot-dog",
      name: "Hot dog gourmet (Bacon)",
      description: "Pão, salsicha, milho, ervilha, bacon, cheddar e batata palha.",
      priceCents: 2200,
      imageUrl: null,
      sortOrder: 2,
      optionGroupIds: [],
    },
    {
      id: "prod-hot-dog-gourmet-calabresa",
      slug: "hot-dog-gourmet-calabresa",
      categoryId: "cat-hot-dog",
      categorySlug: "hot-dog",
      name: "Hot dog gourmet (Calabresa)",
      description: "Pão, salsicha, milho, ervilha, calabresa, cheddar e batata palha.",
      priceCents: 2200,
      imageUrl: null,
      sortOrder: 3,
      optionGroupIds: [],
    },

    // Porções (3)
    {
      id: "prod-batata-frita-400g",
      slug: "batata-frita-400g",
      categoryId: "cat-porcoes",
      categorySlug: "porcoes",
      name: "Batata Frita 400g",
      description: null,
      priceCents: 1900,
      imageUrl: null,
      sortOrder: 1,
      optionGroupIds: [],
    },
    {
      id: "prod-calabresa-com-fritas",
      slug: "calabresa-com-fritas",
      categoryId: "cat-porcoes",
      categorySlug: "porcoes",
      name: "Calabresa com Fritas",
      description: null,
      priceCents: 2900,
      imageUrl: null,
      sortOrder: 2,
      optionGroupIds: [],
    },
    {
      id: "prod-fritas-cheddar-bacon",
      slug: "fritas-cheddar-bacon",
      categoryId: "cat-porcoes",
      categorySlug: "porcoes",
      name: "Fritas c/ Cheddar e Bacon",
      description: null,
      priceCents: 3600,
      imageUrl: null,
      sortOrder: 3,
      optionGroupIds: [],
    },

    // Pastéis (3)
    {
      id: "prod-pastel-1-recheio",
      slug: "pastel-1-recheio",
      categoryId: "cat-pasteis",
      categorySlug: "pasteis",
      name: "Pastel 1 Recheio",
      description: "Escolha 1 recheio.",
      priceCents: 1300,
      imageUrl: null,
      sortOrder: 1,
      optionGroupIds: ["grp-pastel-recheios-1"],
    },
    {
      id: "prod-pastel-2-recheios",
      slug: "pastel-2-recheios",
      categoryId: "cat-pasteis",
      categorySlug: "pasteis",
      name: "Pastel 2 Recheios",
      description: "Escolha 2 recheios.",
      priceCents: 1400,
      imageUrl: null,
      sortOrder: 2,
      optionGroupIds: ["grp-pastel-recheios-2"],
    },
    {
      id: "prod-pastel-3-recheios",
      slug: "pastel-3-recheios",
      categoryId: "cat-pasteis",
      categorySlug: "pasteis",
      name: "Pastel 3 Recheios",
      description: "Escolha 3 recheios.",
      priceCents: 1600,
      imageUrl: null,
      sortOrder: 3,
      optionGroupIds: ["grp-pastel-recheios-3"],
    },

    // Açaí (4)
    {
      id: "prod-acai-300ml",
      slug: "acai-300ml",
      categoryId: "cat-acai",
      categorySlug: "acai",
      name: "Açaí 300ml",
      description: "Açaí no copo 300ml.",
      priceCents: 2290,
      imageUrl: null,
      sortOrder: 1,
      optionGroupIds: ["grp-acai-complementos"],
    },
    {
      id: "prod-acai-500ml",
      slug: "acai-500ml",
      categoryId: "cat-acai",
      categorySlug: "acai",
      name: "Açaí 500ml",
      description: "Açaí no copo 500ml.",
      priceCents: 3200,
      imageUrl: null,
      sortOrder: 2,
      optionGroupIds: ["grp-acai-complementos"],
    },
    {
      id: "prod-acai-700ml",
      slug: "acai-700ml",
      categoryId: "cat-acai",
      categorySlug: "acai",
      name: "Açaí 700ml",
      description: "Açaí no copo 700ml.",
      priceCents: 3900,
      imageUrl: null,
      sortOrder: 3,
      optionGroupIds: ["grp-acai-complementos"],
    },
    {
      id: "prod-acai-1-litro",
      slug: "acai-1-litro",
      categoryId: "cat-acai",
      categorySlug: "acai",
      name: "Açaí 1 Litro",
      description: "Açaí 1 Litro.",
      priceCents: 5400,
      imageUrl: null,
      sortOrder: 4,
      optionGroupIds: ["grp-acai-complementos"],
    },

    // Bebidas (9)
    {
      id: "prod-coca-cola-350ml",
      slug: "coca-cola-350ml",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Coca Cola 350ml",
      description: null,
      priceCents: 700,
      imageUrl: null,
      sortOrder: 1,
      optionGroupIds: [],
    },
    {
      id: "prod-fanta-laranja-350ml",
      slug: "fanta-laranja-350ml",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Fanta Laranja 350ml",
      description: null,
      priceCents: 700,
      imageUrl: null,
      sortOrder: 2,
      optionGroupIds: [],
    },
    {
      id: "prod-fanta-limao-350ml",
      slug: "fanta-limao-350ml",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Fanta Limão 350ml",
      description: null,
      priceCents: 700,
      imageUrl: null,
      sortOrder: 3,
      optionGroupIds: [],
    },
    {
      id: "prod-kuat-uva-350ml",
      slug: "kuat-uva-350ml",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Kuat Uva 350ml",
      description: null,
      priceCents: 700,
      imageUrl: null,
      sortOrder: 4,
      optionGroupIds: [],
    },
    {
      id: "prod-guarana-antarctica-350ml",
      slug: "guarana-antarctica-350ml",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Guaraná Antártica 350ml",
      description: null,
      priceCents: 700,
      imageUrl: null,
      sortOrder: 5,
      optionGroupIds: [],
    },
    {
      id: "prod-agua-mineral-500ml",
      slug: "agua-mineral-500ml",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Água Mineral 500ml",
      description: null,
      priceCents: 300,
      imageUrl: null,
      sortOrder: 6,
      optionGroupIds: [],
    },
    {
      id: "prod-suco-de-copo-300ml",
      slug: "suco-de-copo-300ml",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Suco de Copo (300ml)",
      description: null,
      priceCents: 900,
      imageUrl: null,
      sortOrder: 7,
      optionGroupIds: [],
    },
    {
      id: "prod-coca-cola-600ml",
      slug: "coca-cola-600ml",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Coca Cola 600ml",
      description: null,
      priceCents: 900,
      imageUrl: null,
      sortOrder: 8,
      optionGroupIds: [],
    },
    {
      id: "prod-coca-cola-1-litro",
      slug: "coca-cola-1-litro",
      categoryId: "cat-bebidas",
      categorySlug: "bebidas",
      name: "Coca Cola 1 Litro",
      description: null,
      priceCents: 1300,
      imageUrl: null,
      sortOrder: 9,
      optionGroupIds: [],
    },

    // Combos (1)
    {
      id: "prod-combo-2-lanches",
      slug: "combo-2-lanches",
      categoryId: "cat-combos",
      categorySlug: "combos",
      name: "Combo 2 Lanches + Batata 400g + Refri",
      description: "2 lanches + Batata 400g + Refri 600ml ou 1 Litro.",
      priceCents: 7990,
      imageUrl: null,
      sortOrder: 1,
      optionGroupIds: [
        "grp-combo-lanche-1",
        "grp-combo-lanche-2",
        "grp-combo-refri",
      ],
    },
  ],
};

export function buildCatalogFromOfficialMenu(seed: OfficialMenuSeed = OFFICIAL_MENU): MenuCatalogDTO {
  const groupsById = new Map<string, OfficialOptionGroupSeed>();
  for (const group of seed.optionGroups) {
    groupsById.set(group.id, group);
  }

  const categories: CategoryDTO[] = [...seed.categories]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      subtitle: c.subtitle,
      sortOrder: c.sortOrder,
    }));

  const categoryOrderMap = new Map(categories.map((c) => [c.id, c.sortOrder]));

  const products: ProductDTO[] = [...seed.products]
    .sort((a, b) => {
      const catDiff = (categoryOrderMap.get(a.categoryId) ?? 99) - (categoryOrderMap.get(b.categoryId) ?? 99);
      if (catDiff !== 0) return catDiff;
      return a.sortOrder - b.sortOrder;
    })
    .map((p) => {
      const optionGroups: OptionGroupDTO[] = p.optionGroupIds.map((groupId, idx) => {
        const grp = groupsById.get(groupId);
        if (!grp) {
          throw new Error(`Grupo de opções ausente no cardápio oficial: ${groupId}`);
        }
        const items: OptionItemDTO[] = [...grp.items]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((item) => ({
            id: item.id,
            slug: item.slug,
            name: item.name,
            priceCents: item.priceCents,
            sortOrder: item.sortOrder,
          }));
        return {
          id: grp.id,
          slug: grp.slug,
          name: grp.name,
          description: grp.description,
          selectionType: grp.selectionType,
          minSelections: grp.minSelections,
          maxSelections: grp.maxSelections,
          sortOrder: idx + 1,
          items,
        };
      });

      return {
        id: p.id,
        slug: p.slug,
        categoryId: p.categoryId,
        categorySlug: p.categorySlug,
        name: p.name,
        description: p.description,
        priceCents: p.priceCents,
        imageUrl: p.imageUrl,
        sortOrder: p.sortOrder,
        optionGroups,
      };
    });

  return { categories, products };
}
