"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Check, Minus, Plus, X } from "lucide-react";
import type { OptionGroupDTO, ProductDTO } from "@/lib/domain/types";
import { formatBRL } from "@/lib/format";
import type {
  AddToCartInput,
  CartLine,
  CartOptionSelection,
} from "@/components/CartContext";
import { ProductPlaceholder } from "@/components/ProductPlaceholder";

interface ProductModalProps {
  product: ProductDTO;
  editingLine?: CartLine | null;
  onClose: () => void;
  onConfirm: (input: AddToCartInput, editingLineId?: string) => void;
}

function buildInitialSelections(
  product: ProductDTO,
  editingLine?: CartLine | null,
): Record<string, string[]> {
  const initial: Record<string, string[]> = {};
  const existingIds = new Set(
    editingLine ? editingLine.options.map((o) => o.optionItemId) : [],
  );

  for (const group of product.optionGroups) {
    if (editingLine) {
      initial[group.id] = group.items
        .filter((item) => existingIds.has(item.id))
        .map((item) => item.id);
    } else {
      initial[group.id] = [];
    }
  }
  return initial;
}

export function ProductModal({
  product,
  editingLine = null,
  onClose,
  onConfirm,
}: ProductModalProps) {
  const [selections, setSelections] = useState<Record<string, string[]>>(() =>
    buildInitialSelections(product, editingLine),
  );
  const [quantity, setQuantity] = useState<number>(() =>
    editingLine ? editingLine.quantity : 1,
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const toggleOption = (group: OptionGroupDTO, optionId: string) => {
    setSelections((prev) => {
      const current = prev[group.id] ?? [];
      const exists = current.includes(optionId);

      if (group.maxSelections === 1) {
        if (exists && group.minSelections === 0) {
          return { ...prev, [group.id]: [] };
        }
        return { ...prev, [group.id]: [optionId] };
      }

      if (exists) {
        return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      }

      if (current.length >= group.maxSelections) {
        return prev;
      }

      return { ...prev, [group.id]: [...current, optionId] };
    });
  };

  const validation = useMemo(() => {
    const missingGroups: string[] = [];
    for (const group of product.optionGroups) {
      const count = (selections[group.id] ?? []).length;
      if (count < group.minSelections) {
        missingGroups.push(group.name);
      }
    }
    return {
      isValid: missingGroups.length === 0,
      missingGroups,
    };
  }, [product.optionGroups, selections]);

  const selectedOptionsList: CartOptionSelection[] = useMemo(() => {
    const list: CartOptionSelection[] = [];
    for (const group of product.optionGroups) {
      const picked = new Set(selections[group.id] ?? []);
      for (const item of group.items) {
        if (picked.has(item.id)) {
          list.push({
            optionItemId: item.id,
            groupName: group.name,
            itemName: item.name,
            priceCents: item.priceCents,
          });
        }
      }
    }
    return list;
  }, [product.optionGroups, selections]);

  const unitWithOptionsCents = useMemo(() => {
    const extra = selectedOptionsList.reduce((sum, o) => sum + o.priceCents, 0);
    return product.priceCents + extra;
  }, [product.priceCents, selectedOptionsList]);

  const totalCents = unitWithOptionsCents * quantity;

  const handleConfirm = () => {
    if (!validation.isValid) return;
    onConfirm(
      {
        productId: product.id,
        productName: product.name,
        unitPriceCents: product.priceCents,
        options: selectedOptionsList,
        quantity,
      },
      editingLine?.lineId,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-surface-card rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden border border-border-subtle">
        {/* Cabeçalho do produto */}
        <div className="flex items-start gap-3.5 p-4 sm:p-5 border-b border-border-subtle bg-surface-card">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              width={64}
              height={64}
              className="w-16 h-16 rounded-xl object-cover border border-border-subtle shrink-0"
            />
          ) : (
            <ProductPlaceholder categorySlug={product.categorySlug} compact />
          )}

          <div className="flex-1 min-w-0">
            <h2
              id="product-modal-title"
              className="text-lg font-bold text-ink-primary leading-tight"
            >
              {product.name}
            </h2>
            {product.description && (
              <p className="mt-1 text-xs sm:text-sm text-ink-secondary leading-relaxed">
                {product.description}
              </p>
            )}
            <p className="mt-1.5 text-base font-bold text-brand-crimson tabular-nums">
              {formatBRL(product.priceCents)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do produto"
            className="p-2 rounded-full text-ink-secondary hover:text-ink-primary hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lista condicional de grupos de complementos / acompanhamentos */}
        {product.optionGroups.length > 0 && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            {product.optionGroups.map((group) => {
              const picked = selections[group.id] ?? [];
              const isRequired = group.minSelections > 0;
              const isSatisfied = picked.length >= group.minSelections;
              const limitReached =
                group.maxSelections > 1 && picked.length >= group.maxSelections;

              return (
                <section
                  key={group.id}
                  data-testid={`option-group-${group.slug}`}
                  className="border border-border-subtle rounded-2xl overflow-hidden bg-surface-card"
                >
                  <div className="px-3.5 py-3 bg-surface-muted/80 border-b border-border-subtle flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-ink-primary">
                        {group.name}
                      </h3>
                      {group.description && (
                        <p className="text-xs text-ink-secondary mt-0.5">
                          {group.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-semibold text-ink-secondary tabular-nums">
                        {picked.length}/{group.maxSelections}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isRequired
                            ? isSatisfied
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-brand-crimson text-white"
                            : "bg-white text-ink-secondary border border-border-subtle"
                        }`}
                      >
                        {isRequired
                          ? isSatisfied
                            ? "Concluído"
                            : "Obrigatório"
                          : "Opcional"}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-border-subtle/70">
                    {group.items.map((opt) => {
                      const isSelected = picked.includes(opt.id);
                      const isDisabled = !isSelected && limitReached;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => toggleOption(group, opt.id)}
                          role={group.maxSelections === 1 ? "radio" : "checkbox"}
                          aria-checked={isSelected}
                          data-testid={`option-item-${opt.slug}`}
                          className={`w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                            isSelected
                              ? "bg-brand-crimson-soft/70"
                              : isDisabled
                                ? "opacity-45 cursor-not-allowed"
                                : "hover:bg-surface-muted/50 cursor-pointer"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-5 h-5 flex items-center justify-center border shrink-0 transition-colors ${
                                group.maxSelections === 1
                                  ? "rounded-full"
                                  : "rounded-md"
                              } ${
                                isSelected
                                  ? "bg-brand-crimson border-brand-crimson text-white"
                                  : "border-ink-muted/50 bg-white"
                              }`}
                            >
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              )}
                            </span>
                            <span className="text-sm font-medium text-ink-primary">
                              {opt.name}
                            </span>
                          </div>

                          {opt.priceCents > 0 && (
                            <span className="text-xs font-semibold text-ink-secondary tabular-nums shrink-0">
                              + {formatBRL(opt.priceCents)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Rodapé com quantidade e confirmação */}
        <div className="p-4 sm:p-5 border-t border-border-subtle bg-surface-card space-y-2.5">
          {!validation.isValid && (
            <p className="text-xs font-medium text-brand-crimson text-center">
              Complete os campos obrigatórios: {validation.missingGroups.join(", ")}
            </p>
          )}

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center border border-border-subtle rounded-xl bg-surface-muted/60">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Diminuir quantidade"
                className="p-3 text-ink-primary disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span
                className="w-8 text-center text-sm font-bold tabular-nums"
                data-testid="modal-quantity"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                disabled={quantity >= 50}
                aria-label="Aumentar quantidade"
                className="p-3 text-ink-primary disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!validation.isValid}
              onClick={handleConfirm}
              data-testid="modal-confirm-button"
              className="flex-1 py-3.5 px-4 rounded-xl font-bold text-sm sm:text-base text-white bg-brand-crimson hover:bg-brand-crimson-dark disabled:bg-ink-muted/40 disabled:cursor-not-allowed transition-colors flex items-center justify-between gap-2 shadow-sm cursor-pointer"
            >
              <span>{editingLine ? "Salvar alterações" : "Adicionar"}</span>
              <span className="tabular-nums">{formatBRL(totalCents)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
