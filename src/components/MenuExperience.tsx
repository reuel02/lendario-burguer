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
    <div className="min-h-screen flex flex-col bg-surface-ground pb-28">
      {/* Cabeçalho da marca com paleta oficial smoked obsidian, crimson e gold */}
      <header className="bg-brand-obsidian text-white border-b border-brand-crimson">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <Image
              src="/images/logo-lendario.png"
              alt="Logo oficial Lendário Burger"
              width={56}
              height={56}
              priority
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border border-brand-gold/60 bg-black shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-[28px] font-extrabold tracking-[-0.025em] text-brand-gold leading-tight">
                Lendário Burger
              </h1>
              <p className="text-sm text-stone-300 mt-0.5 truncate">
                Hambúrguer artesanal e sabor lendário
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Abrir carrinho"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark h-10 px-4 text-xs font-bold text-white transition-colors cursor-pointer"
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-brand-charcoal hover:border-brand-gold/60 h-10 px-3.5 text-xs font-semibold text-stone-200 hover:text-white transition-colors"
            >
              <ShieldCheck
                className="w-4 h-4 text-brand-gold"
                aria-hidden="true"
              />
              <span>Equipe</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Navegação fixa de categorias e busca rápida */}
      <div className="sticky top-0 z-30 bg-surface-card/95 backdrop-blur-sm border-b border-border-default">
        <div className="max-w-5xl mx-auto px-4 pt-3 pb-3 space-y-3">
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
              className="w-full h-11 rounded-xl bg-surface-subtle border border-border-default pl-10 pr-10 text-base sm:text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson focus:bg-surface-card transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <nav
            aria-label="Categorias do cardápio"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              data-testid="category-filter-all"
              className={`shrink-0 min-h-[38px] px-4 py-1.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-brand-crimson text-white"
                  : "bg-surface-subtle text-ink-secondary border border-border-default hover:border-border-strong hover:text-ink-primary"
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
                  className={`shrink-0 min-h-[38px] px-4 py-1.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-brand-crimson text-white"
                      : "bg-surface-subtle text-ink-secondary border border-border-default hover:border-border-strong hover:text-ink-primary"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Lista de categorias e produtos com ritmo espaçado e leitura clara */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-8 space-y-12">
        {sections.length === 0 ? (
          <div className="bg-surface-card border border-border-default rounded-2xl p-8 text-center">
            <p className="font-semibold text-base text-ink-primary">
              Nenhum item encontrado para &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="mt-4 inline-flex items-center h-11 px-5 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark text-white text-sm font-semibold cursor-pointer transition-colors"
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
            >
              <div className="border-b border-border-default pb-2.5 mb-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-ink-primary">
                    {category.name}
                  </h2>
                  <span className="text-xs font-medium text-ink-muted tabular-nums shrink-0">
                    {items.length} {items.length === 1 ? "item" : "itens"}
                  </span>
                </div>
                {category.subtitle && (
                  <p className="text-sm text-ink-secondary mt-1">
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

        <footer className="pt-6 pb-8 border-t border-border-default text-center text-xs text-ink-muted space-y-1.5">
          <p className="font-semibold text-ink-secondary">
            Lendário Burger • Cardápio Oficial
          </p>
          <p className="max-w-lg mx-auto leading-relaxed">
            Valores conforme cardápio oficial. Taxa de entrega e disponibilidade
            de sabores de suco são confirmadas diretamente com a loja.
          </p>
        </footer>
      </main>

      {/* Barra flutuante fixa do carrinho no rodapé */}
      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4 bg-gradient-to-t from-surface-ground via-surface-ground/95 to-transparent pointer-events-none">
          <div className="max-w-xl mx-auto pointer-events-auto">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              data-testid="floating-cart-button"
              className="w-full rounded-2xl bg-brand-obsidian hover:bg-brand-charcoal text-white px-4 py-3.5 shadow-[0_12px_32px_rgba(13,12,12,0.22)] animate-bar-in flex items-center justify-between gap-3 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="min-w-7 h-7 px-2 rounded-lg bg-brand-crimson text-white flex items-center justify-center text-xs font-extrabold tabular-nums">
                  {totalItems}
                </span>
                <span className="font-bold text-sm sm:text-base">
                  Ver carrinho
                </span>
              </div>

              <span className="font-display font-bold text-lg tabular-nums text-brand-gold">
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
