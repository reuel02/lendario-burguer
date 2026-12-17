"use client";

import Link from "next/link";
import { Minus, Pencil, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import {
  getLineTotalCents,
  useCart,
  type CartLine,
} from "@/components/CartContext";
import { formatBRL } from "@/lib/format";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onEditLine: (line: CartLine) => void;
}

export function CartDrawer({ open, onClose, onEditLine }: CartDrawerProps) {
  const { lines, totalItems, totalCents, setQuantity, removeItem, clearCart } =
    useCart();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho de compras"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-surface-card h-full flex flex-col shadow-2xl border-l border-border-subtle">
        <div className="px-4 sm:px-5 py-4 border-b border-border-subtle flex items-center justify-between bg-brand-obsidian text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-brand-gold" aria-hidden="true" />
            <div>
              <h2 className="font-bold text-base leading-none">Seu carrinho</h2>
              <p className="text-xs text-white/70 mt-1 tabular-nums">
                {totalItems} {totalItems === 1 ? "item" : "itens"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar carrinho"
            className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-surface-canvas">
          {lines.length === 0 ? (
            <div className="text-center py-14 px-4">
              <ShoppingBag
                className="w-10 h-10 text-ink-muted mx-auto mb-3"
                aria-hidden="true"
              />
              <p className="font-semibold text-ink-primary">
                Seu carrinho está vazio
              </p>
              <p className="text-sm text-ink-secondary mt-1">
                Escolha um item do cardápio para montar seu pedido.
              </p>
            </div>
          ) : (
            lines.map((line) => (
              <div
                key={line.lineId}
                data-testid={`cart-line-${line.productId}`}
                className="bg-surface-card border border-border-subtle rounded-2xl p-3.5 shadow-[0_1px_2px_rgba(18,13,12,0.03)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm sm:text-[15px] text-ink-primary">
                      {line.productName}
                    </h3>

                    {line.options.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5 text-xs text-ink-secondary">
                        {line.options.map((opt) => (
                          <li key={opt.optionItemId}>
                            <span className="font-medium text-ink-primary/80">
                              {opt.groupName}:
                            </span>{" "}
                            {opt.itemName}
                            {opt.priceCents > 0 && (
                              <span className="tabular-nums">
                                {" "}
                                (+{formatBRL(opt.priceCents)})
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <span className="text-sm font-bold text-ink-primary tabular-nums shrink-0">
                    {formatBRL(getLineTotalCents(line))}
                  </span>
                </div>

                <div className="mt-3 pt-2.5 border-t border-border-subtle/70 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center border border-border-subtle rounded-lg bg-surface-muted/60">
                    <button
                      type="button"
                      onClick={() => setQuantity(line.lineId, line.quantity - 1)}
                      aria-label={`Diminuir quantidade de ${line.productName}`}
                      className="p-2 text-ink-primary hover:bg-surface-muted rounded-l-lg cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center text-xs font-bold tabular-nums">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.lineId, line.quantity + 1)}
                      aria-label={`Aumentar quantidade de ${line.productName}`}
                      className="p-2 text-ink-primary hover:bg-surface-muted rounded-r-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditLine(line)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-ink-secondary hover:text-ink-primary hover:bg-surface-muted transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(line.lineId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-brand-crimson hover:bg-brand-crimson-soft transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remover
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {lines.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-border-subtle bg-surface-card space-y-3">
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-ink-muted hover:text-brand-crimson underline underline-offset-2 cursor-pointer"
              >
                Limpar carrinho
              </button>
              <div className="text-right">
                <span className="text-xs text-ink-secondary block">Total</span>
                <span
                  className="text-xl font-extrabold text-ink-primary tabular-nums"
                  data-testid="cart-total"
                >
                  {formatBRL(totalCents)}
                </span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={onClose}
              data-testid="go-to-checkout-button"
              className="w-full py-3.5 px-5 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark text-white font-bold text-sm sm:text-base flex items-center justify-center shadow-md transition-colors"
            >
              Ir para finalização
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
