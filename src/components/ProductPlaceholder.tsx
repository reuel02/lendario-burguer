"use client";

import {
  Beef,
  CupSoda,
  Flame,
  IceCreamBowl,
  Package,
  Sandwich,
  Utensils,
} from "lucide-react";

interface ProductPlaceholderProps {
  categorySlug: string;
  compact?: boolean;
}

function CategoryGlyph({ categorySlug }: { categorySlug: string }) {
  const cls = "w-7 h-7 text-ink-muted/70 stroke-[1.6]";
  switch (categorySlug) {
    case "hamburgueres":
      return <Beef className={cls} aria-hidden="true" />;
    case "hot-dog":
      return <Sandwich className={cls} aria-hidden="true" />;
    case "porcoes":
      return <Flame className={cls} aria-hidden="true" />;
    case "pasteis":
      return <Utensils className={cls} aria-hidden="true" />;
    case "acai":
      return <IceCreamBowl className={cls} aria-hidden="true" />;
    case "bebidas":
      return <CupSoda className={cls} aria-hidden="true" />;
    case "combos":
      return <Package className={cls} aria-hidden="true" />;
    default:
      return <Utensils className={cls} aria-hidden="true" />;
  }
}

export function ProductPlaceholder({
  categorySlug,
  compact = false,
}: ProductPlaceholderProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl bg-surface-muted border border-border-subtle/80 select-none ${
        compact ? "w-16 h-16" : "w-24 h-24 sm:w-28 sm:h-28"
      }`}
      aria-label="Foto oficial indisponível"
    >
      <CategoryGlyph categorySlug={categorySlug} />
      {!compact && (
        <span className="mt-1 text-[10px] font-medium tracking-wide text-ink-muted">
          Sem foto
        </span>
      )}
    </div>
  );
}
