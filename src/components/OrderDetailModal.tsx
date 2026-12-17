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
      <div className="w-full sm:max-w-xl bg-surface-card rounded-t-3xl sm:rounded-2xl shadow-2xl border border-border-subtle max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Cabeçalho */}
        <div className="px-5 py-4 bg-brand-obsidian text-white flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2
                id="order-detail-title"
                className="font-display text-2xl font-bold tracking-wide text-brand-gold tabular-nums"
              >
                Pedido {formatOrderNumber(order.orderNumber)}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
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

            <p className="text-xs text-white/75 mt-1 flex items-center gap-2">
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
            className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo completo */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Dados do cliente conforme tipo */}
          <section className="rounded-2xl bg-surface-canvas border border-border-subtle p-4 space-y-2.5 text-sm">
            <div className="flex items-center gap-2.5">
              <User className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
              <div>
                <span className="text-xs text-ink-muted block">Cliente</span>
                <span className="font-bold text-ink-primary">
                  {order.customerName}
                </span>
              </div>
            </div>

            {!isDelivery && (
              <div className="flex items-center gap-2.5">
                <UtensilsCrossed
                  className="w-4 h-4 text-brand-amber-text shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <span className="text-xs text-ink-muted block">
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
                <div className="flex items-center gap-2.5">
                  <Phone
                    className="w-4 h-4 text-brand-crimson shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="text-xs text-ink-muted block">
                      Telefone
                    </span>
                    <a
                      href={`tel:${order.customerPhone ?? ""}`}
                      className="font-semibold text-ink-primary hover:text-brand-crimson underline underline-offset-2 tabular-nums"
                    >
                      {formatBrPhone(order.customerPhone ?? "")}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="w-4 h-4 text-brand-crimson shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="text-xs text-ink-muted block">
                      Endereço de entrega
                    </span>
                    <span className="font-medium text-ink-primary">
                      {order.deliveryAddress}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <CreditCard
                    className="w-4 h-4 text-brand-crimson shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="text-xs text-ink-muted block">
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
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Itens do pedido
            </h3>
            <div className="border border-border-subtle rounded-2xl divide-y divide-border-subtle/70 bg-surface-card">
              {order.items.map((item) => (
                <div key={item.id} className="p-3.5 flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-ink-primary">
                      {item.quantity}x {item.productNameSnapshot}
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      Unitário: {formatBRL(item.unitPriceCentsSnapshot)}
                    </p>
                    {item.options.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5 text-xs text-ink-secondary bg-surface-muted/60 rounded-lg px-2.5 py-1.5">
                        {item.options.map((opt) => (
                          <li key={opt.id}>
                            <span className="font-semibold">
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

                  <span className="font-bold text-sm text-ink-primary tabular-nums shrink-0">
                    {formatBRL(item.lineTotalCents)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <div className="rounded-2xl bg-surface-muted px-4 py-3 flex items-center justify-between">
            <span className="font-bold text-ink-primary">Total do pedido</span>
            <span className="text-xl font-extrabold text-brand-crimson tabular-nums">
              {formatBRL(order.totalCents)}
            </span>
          </div>
        </div>

        {/* Ações do pedido */}
        <div className="p-4 border-t border-border-subtle bg-surface-card flex flex-wrap items-center justify-between gap-2.5">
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
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-border-subtle text-xs font-semibold text-ink-secondary hover:bg-surface-muted cursor-pointer"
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
                className="inline-flex items-center gap-2 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark text-white px-5 py-3 text-sm font-bold shadow-sm cursor-pointer"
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
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 text-sm font-bold shadow-sm cursor-pointer"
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
              className="px-4 py-3 rounded-xl border border-border-subtle text-sm font-semibold text-ink-primary hover:bg-surface-muted cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
