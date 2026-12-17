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
      className="group w-full text-left bg-surface-card border border-border-subtle hover:border-brand-crimson/50 rounded-2xl p-3.5 sm:p-4 flex items-stretch justify-between gap-3.5 transition-all duration-150 shadow-[0_1px_2px_rgba(18,13,12,0.04)] hover:shadow-[0_6px_20px_rgba(18,13,12,0.08)] active:scale-[0.995] cursor-pointer"
    >
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-[15px] sm:text-base text-ink-primary leading-snug group-hover:text-brand-crimson transition-colors">
              {product.name}
            </h3>
          </div>

          {product.description && (
            <p className="mt-1 text-xs sm:text-[13px] text-ink-secondary leading-relaxed line-clamp-2">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-base sm:text-[17px] font-bold text-ink-primary tabular-nums">
            {formatBRL(product.priceCents)}
          </span>

          {hasOptions && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-secondary border border-border-subtle">
              <SlidersHorizontal className="w-3 h-3 text-brand-amber-text" aria-hidden="true" />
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
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-border-subtle"
          />
        ) : (
          <ProductPlaceholder categorySlug={product.categorySlug} />
        )}

        <span
          className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-brand-crimson text-white flex items-center justify-center shadow-md group-hover:bg-brand-crimson-dark transition-colors"
          aria-hidden="true"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </span>
      </div>
    </button>
  );
}
