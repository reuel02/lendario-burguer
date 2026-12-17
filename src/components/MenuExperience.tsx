"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, ShoppingBag, ShieldCheck, X } from "lucide-react";
import type { MenuCatalogDTO, ProductDTO } from "@/lib/domain/types";
import { formatBRL } from "@/lib/format";
import {
  useCart,
  type AddToCartInput,
  type CartLine,
} from "@/components/CartContext";
import { ProductCard } from "@/components/ProductCard";
import { ProductModal } from "@/components/ProductModal";
import { CartDrawer } from "@/components/CartDrawer";

interface MenuExperienceProps {
  catalog: MenuCatalogDTO;
}

export function MenuExperience({ catalog }: MenuExperienceProps) {
  const { totalItems, totalCents, addItem, updateItem } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeProduct, setActiveProduct] = useState<ProductDTO | null>(null);
  const [editingLine, setEditingLine] = useState<CartLine | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const productsById = useMemo(
    () => new Map(catalog.products.map((p) => [p.id, p])),
    [catalog.products],
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const sections = useMemo(() => {
    const visibleCategories =
      selectedCategory === "all"
        ? catalog.categories
        : catalog.categories.filter((c) => c.slug === selectedCategory);

    return visibleCategories
      .map((category) => {
        const items = catalog.products.filter((p) => {
          if (p.categoryId !== category.id) return false;
          if (!normalizedSearch) return true;
          const haystack = `${p.name} ${p.description ?? ""}`.toLowerCase();
          return haystack.includes(normalizedSearch);
        });
        return { category, items };
      })
      .filter((section) => section.items.length > 0);
  }, [catalog.categories, catalog.products, selectedCategory, normalizedSearch]);

  const handleOpenProduct = (product: ProductDTO) => {
    setEditingLine(null);
    setActiveProduct(product);
  };

  const handleEditCartLine = (line: CartLine) => {
    const product = productsById.get(line.productId);
    if (!product) return;
    setCartOpen(false);
    setEditingLine(line);
    setActiveProduct(product);
  };

  const handleModalConfirm = (input: AddToCartInput, editingLineId?: string) => {
    if (editingLineId) {
      updateItem(editingLineId, input);
    } else {
      addItem(input);
    }
    setActiveProduct(null);
    setEditingLine(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas pb-24">
      {/* Cabeçalho da marca com paleta extraída do logo oficial */}
      <header className="bg-brand-obsidian text-white border-b-2 border-brand-crimson">
        <div className="max-w-5xl mx-auto px-4 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Image
              src="/images/logo-lendario.png"
              alt="Logo oficial Lendário Burger"
              width={56}
              height={56}
              priority
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-brand-gold/60 bg-black shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-wide uppercase text-brand-gold leading-none">
                Lendário Burger
              </h1>
              <p className="text-xs sm:text-sm text-white/80 mt-1 truncate">
                Hambúrguer artesanal • Sabor lendário
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Abrir carrinho"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark px-3.5 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span className="tabular-nums">
                {totalItems > 0
                  ? `${totalItems} • ${formatBRL(totalCents)}`
                  : "Carrinho"}
              </span>
            </button>

            <Link
              href="/painel"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-brand-charcoal hover:border-brand-gold/60 px-3 py-2 text-xs font-medium text-white/85 hover:text-white transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">Equipe</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Navegação fixa de categorias e busca rápida */}
      <div className="sticky top-0 z-30 bg-surface-canvas/95 backdrop-blur-md border-b border-border-subtle">
        <div className="max-w-5xl mx-auto px-4 pt-3 pb-2.5 space-y-2.5">
          <div className="relative">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar lanche, pastel, açaí ou bebida..."
              aria-label="Buscar no cardápio"
              className="w-full rounded-xl bg-surface-card border border-border-subtle pl-10 pr-9 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <nav
            aria-label="Categorias do cardápio"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              data-testid="category-filter-all"
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-brand-crimson text-white shadow-sm"
                  : "bg-surface-card text-ink-secondary border border-border-subtle hover:border-brand-crimson/40"
              }`}
            >
              Todos
            </button>

            {catalog.categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  data-testid={`category-filter-${cat.slug}`}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-brand-crimson text-white shadow-sm"
                      : "bg-surface-card text-ink-secondary border border-border-subtle hover:border-brand-crimson/40"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Lista de categorias e produtos */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-5 space-y-8">
        {sections.length === 0 ? (
          <div className="bg-surface-card border border-border-subtle rounded-2xl p-8 text-center">
            <p className="font-semibold text-ink-primary">
              Nenhum item encontrado para &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="mt-3 inline-flex items-center px-4 py-2 rounded-xl bg-brand-crimson text-white text-sm font-semibold cursor-pointer"
            >
              Mostrar todo o cardápio
            </button>
          </div>
        ) : (
          sections.map(({ category, items }) => (
            <section
              key={category.id}
              id={`cat-${category.slug}`}
              data-testid={`category-section-${category.slug}`}
              className="space-y-3"
            >
              <div className="border-b border-border-subtle pb-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-ink-primary">
                    {category.name}
                  </h2>
                  <span className="text-xs font-medium text-ink-muted tabular-nums">
                    {items.length} {items.length === 1 ? "item" : "itens"}
                  </span>
                </div>
                {category.subtitle && (
                  <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
                    {category.subtitle}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onSelect={handleOpenProduct}
                  />
                ))}
              </div>
            </section>
          ))
        )}

        <footer className="pt-4 pb-6 border-t border-border-subtle text-center text-xs text-ink-muted space-y-1">
          <p className="font-semibold text-ink-secondary">
            Lendário Burger • Cardápio Oficial
          </p>
          <p>
            Valores conforme cardápio oficial. Taxa de entrega e disponibilidade
            de sabores de suco são confirmadas diretamente com a loja.
          </p>
        </footer>
      </main>

      {/* Barra flutuante fixa do carrinho no rodapé */}
      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4 bg-gradient-to-t from-surface-canvas via-surface-canvas/95 to-transparent pointer-events-none">
          <div className="max-w-xl mx-auto pointer-events-auto">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              data-testid="floating-cart-button"
              className="w-full rounded-2xl bg-brand-crimson hover:bg-brand-crimson-dark text-white px-4 py-3.5 shadow-[0_10px_30px_rgba(209,14,10,0.35)] flex items-center justify-between gap-3 transition-transform active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-black/20 flex items-center justify-center text-xs font-extrabold tabular-nums">
                  {totalItems}
                </span>
                <span className="font-bold text-sm sm:text-base">
                  Ver carrinho
                </span>
              </div>

              <span className="font-extrabold text-base sm:text-lg tabular-nums">
                {formatBRL(totalCents)}
              </span>
            </button>
          </div>
        </div>
      )}

      {activeProduct && (
        <ProductModal
          key={`${activeProduct.id}:${editingLine?.lineId ?? "new"}`}
          product={activeProduct}
          editingLine={editingLine}
          onClose={() => {
            setActiveProduct(null);
            setEditingLine(null);
          }}
          onConfirm={handleModalConfirm}
        />
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onEditLine={handleEditCartLine}
      />
    </div>
  );
}
