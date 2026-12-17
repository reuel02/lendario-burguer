"use client";

import {
  Check,
  ChevronRight,
  Clock,
  Flame,
  Loader2,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import type { OrderDTO, OrderStatus } from "@/lib/domain/types";
import {
  formatBRL,
  formatOrderNumber,
  formatRelativeMinutes,
  formatTimeSP,
} from "@/lib/format";

interface KanbanCardProps {
  order: OrderDTO;
  now: Date | null;
  isPending: boolean;
  onOpenDetails: (order: OrderDTO) => void;
  onAdvanceStatus: (orderId: string, nextStatus: OrderStatus) => void;
}

export function KanbanCard({
  order,
  now,
  isPending,
  onOpenDetails,
  onAdvanceStatus,
}: KanbanCardProps) {
  const isDelivery = order.orderType === "DELIVERY";
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <article
      data-testid={`kanban-card-${order.orderNumber}`}
      onClick={() => onOpenDetails(order)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenDetails(order);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Abrir pedido ${formatOrderNumber(order.orderNumber)} de ${order.customerName}`}
      className={`group rounded-2xl bg-surface-card border border-border-subtle border-l-4 p-3.5 shadow-[0_1px_3px_rgba(18,13,12,0.06)] hover:shadow-[0_6px_18px_rgba(18,13,12,0.1)] transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-crimson/50 ${
        isDelivery ? "border-l-brand-crimson" : "border-l-brand-gold"
      }`}
    >
      {/* Linha superior: Número do pedido + Horário */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-lg font-bold tracking-wide text-ink-primary tabular-nums">
          {formatOrderNumber(order.orderNumber)}
        </span>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary tabular-nums">
          <Clock className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
          {formatTimeSP(order.createdAt)}
          {now && (
            <span className="text-ink-muted">
              • {formatRelativeMinutes(order.createdAt, now)}
            </span>
          )}
        </span>
      </div>

      {/* Badge diferenciando Delivery vs No local */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {isDelivery ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-crimson-soft text-brand-crimson border border-brand-crimson/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide">
            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
            Delivery
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-brand-amber-text border border-brand-gold/50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide">
            <UtensilsCrossed className="w-3.5 h-3.5" aria-hidden="true" />
            No local • Mesa {order.tableNumber}
          </span>
        )}

        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
          {order.source}
        </span>
      </div>

      {/* Nome do cliente + resumo compacto */}
      <div className="mt-2.5">
        <p className="font-bold text-sm sm:text-[15px] text-ink-primary truncate">
          {order.customerName}
        </p>
        <div className="mt-1 flex items-center justify-between text-xs text-ink-secondary">
          <span className="tabular-nums">
            {itemCount} {itemCount === 1 ? "item" : "itens"}
          </span>
          <span className="font-bold text-sm text-ink-primary tabular-nums">
            {formatBRL(order.totalCents)}
          </span>
        </div>
      </div>

      {/* Prévia rápida dos primeiros itens */}
      <ul className="mt-2 pt-2 border-t border-border-subtle/70 space-y-0.5 text-xs text-ink-secondary">
        {order.items.slice(0, 2).map((item) => (
          <li key={item.id} className="truncate">
            <span className="font-semibold text-ink-primary">
              {item.quantity}x
            </span>{" "}
            {item.productNameSnapshot}
          </li>
        ))}
        {order.items.length > 2 && (
          <li className="text-[11px] font-medium text-brand-crimson">
            + {order.items.length - 2} item(ns) — toque para ver completo
          </li>
        )}
      </ul>

      {/* Botões de avanço de etapa */}
      <div className="mt-3 pt-2.5 border-t border-border-subtle/70 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-ink-muted group-hover:text-ink-primary">
          Ver detalhes
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </span>

        {order.status === "NEW" && (
          <button
            type="button"
            disabled={isPending}
            data-testid={`advance-to-preparing-${order.orderNumber}`}
            onClick={(e) => {
              e.stopPropagation();
              onAdvanceStatus(order.id, "PREPARING");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark disabled:opacity-50 text-white px-3 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Iniciar preparo
          </button>
        )}

        {order.status === "PREPARING" && (
          <button
            type="button"
            disabled={isPending}
            data-testid={`advance-to-finished-${order.orderNumber}`}
            onClick={(e) => {
              e.stopPropagation();
              onAdvanceStatus(order.id, "FINISHED");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Finalizar
          </button>
        )}

        {order.status === "FINISHED" && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            Concluído
          </span>
        )}
      </div>
    </article>
  );
}
