"use client";

import { useEffect } from "react";
import {
  Check,
  Clock,
  CreditCard,
  Flame,
  Loader2,
  MapPin,
  Phone,
  RotateCcw,
  Truck,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { OrderDTO, OrderStatus } from "@/lib/domain/types";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatBRL,
  formatBrPhone,
  formatOrderNumber,
  formatTimeSP,
} from "@/lib/format";

interface OrderDetailModalProps {
  order: OrderDTO;
  isPending: boolean;
  onClose: () => void;
  onUpdateStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

export function OrderDetailModal({
  order,
  isPending,
  onClose,
  onUpdateStatus,
}: OrderDetailModalProps) {
  const isDelivery = order.orderType === "DELIVERY";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-title"
      data-testid="order-detail-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl bg-surface-card rounded-t-2xl sm:rounded-2xl shadow-[0_24px_60px_rgba(13,12,12,0.34)] max-h-[92dvh] flex flex-col overflow-hidden animate-sheet-in">
        {/* Cabeçalho smoked obsidian */}
        <div className="px-5 py-4 bg-brand-obsidian text-white flex items-center justify-between gap-3 border-b border-brand-crimson">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="order-detail-title"
                className="font-display text-2xl font-bold tracking-[-0.02em] text-brand-gold tabular-nums"
              >
                Pedido {formatOrderNumber(order.orderNumber)}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold leading-none ${
                  isDelivery
                    ? "bg-brand-crimson text-white"
                    : "bg-brand-gold text-brand-obsidian"
                }`}
              >
                {isDelivery ? (
                  <>
                    <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                    Delivery
                  </>
                ) : (
                  <>
                    <UtensilsCrossed className="w-3.5 h-3.5" aria-hidden="true" />
                    No local
                  </>
                )}
              </span>
            </div>

            <p className="text-xs text-stone-300 mt-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {formatTimeSP(order.createdAt)}
              </span>
              <span>•</span>
              <span>{ORDER_STATUS_LABELS[order.status]}</span>
              <span>•</span>
              <span>{order.source}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do pedido"
            className="w-10 h-10 rounded-full flex items-center justify-center text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo achatado com divisores sutis (sem cartões aninhados) */}
        <div className="flex-1 overflow-y-auto divide-y divide-border-default">
          {/* Dados do cliente conforme tipo */}
          <section className="px-5 py-4 bg-surface-subtle space-y-3 text-sm">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
              <div>
                <span className="text-xs text-ink-secondary block">Cliente</span>
                <span className="font-bold text-ink-primary">
                  {order.customerName}
                </span>
              </div>
            </div>

            {!isDelivery && (
              <div className="flex items-center gap-3">
                <UtensilsCrossed
                  className="w-4 h-4 text-brand-amber-text shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <span className="text-xs text-ink-secondary block">
                    Número da mesa
                  </span>
                  <span className="font-bold text-base text-ink-primary tabular-nums">
                    Mesa {order.tableNumber}
                  </span>
                </div>
              </div>
            )}

            {isDelivery && (
              <>
                <div className="flex items-center gap-3">
                  <Phone
                    className="w-4 h-4 text-brand-crimson shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="text-xs text-ink-secondary block">
                      Telefone
                    </span>
                    <a
                      href={`tel:${order.customerPhone ?? ""}`}
                      className="font-semibold text-ink-primary hover:text-brand-crimson underline tabular-nums"
                    >
                      {formatBrPhone(order.customerPhone ?? "")}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin
                    className="w-4 h-4 text-brand-crimson shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="text-xs text-ink-secondary block">
                      Endereço de entrega
                    </span>
                    <span className="font-medium text-ink-primary leading-relaxed">
                      {order.deliveryAddress}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <CreditCard
                    className="w-4 h-4 text-brand-crimson shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="text-xs text-ink-secondary block">
                      Forma de pagamento
                    </span>
                    <span className="font-bold text-ink-primary">
                      {order.paymentMethod
                        ? PAYMENT_METHOD_LABELS[order.paymentMethod]
                        : "Não informada"}
                    </span>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* Itens completos com complementos */}
          <section className="px-5 py-4 space-y-2.5 bg-surface-card">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Itens do pedido
            </h3>
            <ul className="divide-y divide-border-subtle">
              {order.items.map((item) => (
                <li key={item.id} className="py-3 flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm sm:text-[15px] text-ink-primary">
                      {item.quantity}x {item.productNameSnapshot}
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                      Unitário: {formatBRL(item.unitPriceCentsSnapshot)}
                    </p>
                    {item.options.length > 0 && (
                      <ul className="mt-1.5 pl-3 border-l-2 border-border-default space-y-0.5 text-xs text-ink-secondary">
                        {item.options.map((opt) => (
                          <li key={opt.id}>
                            <span className="font-semibold text-ink-primary">
                              {opt.optionGroupNameSnapshot}:
                            </span>{" "}
                            {opt.optionItemNameSnapshot}
                            {opt.optionPriceCentsSnapshot > 0 && (
                              <span className="tabular-nums">
                                {" "}
                                (+{formatBRL(opt.optionPriceCentsSnapshot)})
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <span className="font-bold text-sm sm:text-[15px] text-ink-primary tabular-nums shrink-0">
                    {formatBRL(item.lineTotalCents)}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Total */}
          <div className="px-5 py-4 bg-surface-subtle flex items-center justify-between">
            <span className="font-bold text-base text-ink-primary">
              Total do pedido
            </span>
            <span className="font-display text-2xl font-bold text-brand-crimson tabular-nums">
              {formatBRL(order.totalCents)}
            </span>
          </div>
        </div>

        {/* Ações do pedido */}
        <div className="px-5 py-4 border-t border-border-default bg-surface-card flex flex-wrap items-center justify-between gap-2.5">
          {order.status !== "NEW" ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                onUpdateStatus(
                  order.id,
                  order.status === "FINISHED" ? "PREPARING" : "NEW",
                )
              }
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-border-default text-xs font-semibold text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Voltar etapa
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2 ml-auto">
            {order.status === "NEW" && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => onUpdateStatus(order.id, "PREPARING")}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark text-white h-11 px-5 text-sm font-bold transition-colors cursor-pointer"
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Flame className="w-4 h-4" aria-hidden="true" />
                )}
                Iniciar preparo
              </button>
            )}

            {order.status === "PREPARING" && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => onUpdateStatus(order.id, "FINISHED")}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white h-11 px-5 text-sm font-bold transition-colors cursor-pointer"
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="w-4 h-4" aria-hidden="true" />
                )}
                Finalizar pedido
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl border border-border-default text-sm font-semibold text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
