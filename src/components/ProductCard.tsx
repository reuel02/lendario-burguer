"use client";

import Image from "next/image";
import { Plus, SlidersHorizontal } from "lucide-react";
import type { ProductDTO } from "@/lib/domain/types";
import { formatBRL } from "@/lib/format";
import { ProductPlaceholder } from "@/components/ProductPlaceholder";

interface ProductCardProps {
  product: ProductDTO;
  onSelect: (product: ProductDTO) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const hasOptions = product.optionGroups.length > 0;
  const hasRequiredOptions = product.optionGroups.some(
    (g) => g.minSelections > 0,
  );

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      data-testid={`product-card-${product.slug}`}
      className="group w-full text-left bg-surface-card border border-border-default hover:border-border-strong hover:bg-[#fcfcfd] rounded-xl p-4 flex items-stretch justify-between gap-4 transition-colors duration-150 cursor-pointer"
    >
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <h3 className="font-semibold text-base text-ink-primary leading-snug group-hover:text-brand-crimson transition-colors duration-150">
            {product.name}
          </h3>

          {product.description && (
            <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed max-w-[65ch] line-clamp-2">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <span className="text-lg font-bold text-ink-primary tabular-nums leading-none">
            {formatBRL(product.priceCents)}
          </span>

          {hasOptions && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-brand-amber-text border border-amber-200 leading-none">
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              {hasRequiredOptions ? "Escolha opções" : "Complementos"}
            </span>
          )}
        </div>
      </div>

      <div className="relative shrink-0 self-center">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            width={112}
            height={112}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-border-default"
          />
        ) : (
          <ProductPlaceholder categorySlug={product.categorySlug} />
        )}

        <span
          className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-brand-crimson group-hover:bg-brand-crimson-dark text-white flex items-center justify-center shadow-[0_2px_8px_rgba(13,12,12,0.22)] transition-transform duration-150 ease-out group-hover:scale-105"
          aria-hidden="true"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </span>
      </div>
    </button>
  );
}
