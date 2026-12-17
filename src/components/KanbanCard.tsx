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
      className="group rounded-xl bg-surface-card border border-border-default hover:border-border-strong p-4 transition-colors duration-150 cursor-pointer"
    >
      {/* Linha superior: Número do pedido + Horário */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-xl font-bold tracking-[-0.02em] text-ink-primary tabular-nums leading-none">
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

      {/* Distinção visual forte sem faixas laterais: pílulas sólidas de tipo + origem */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {isDelivery ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-crimson text-white px-2.5 py-1 text-xs font-bold leading-none">
            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
            Delivery
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-obsidian text-brand-gold px-2.5 py-1 text-xs font-bold leading-none">
            <UtensilsCrossed className="w-3.5 h-3.5" aria-hidden="true" />
            No local • Mesa {order.tableNumber}
          </span>
        )}

        <span className="rounded-full bg-surface-subtle border border-border-default px-2.5 py-1 text-xs font-medium text-ink-secondary leading-none">
          {order.source}
        </span>
      </div>

      {/* Nome do cliente + contagem e total */}
      <div className="mt-3">
        <p className="font-bold text-[15px] text-ink-primary truncate">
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

      {/* Prévia compacta dos itens */}
      <ul className="mt-3 pt-2.5 border-t border-border-subtle space-y-1 text-xs sm:text-[13px] text-ink-secondary">
        {order.items.slice(0, 2).map((item) => (
          <li key={item.id} className="truncate">
            <span className="font-semibold text-ink-primary">
              {item.quantity}x
            </span>{" "}
            {item.productNameSnapshot}
          </li>
        ))}
        {order.items.length > 2 && (
          <li className="text-xs font-semibold text-brand-crimson">
            + {order.items.length - 2} item(ns) • ver completo
          </li>
        )}
      </ul>

      {/* Ações diretas */}
      <div className="mt-3 pt-2.5 border-t border-border-subtle flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink-muted group-hover:text-ink-primary transition-colors">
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-crimson hover:bg-brand-crimson-dark disabled:opacity-50 text-white min-h-[38px] px-3.5 text-xs font-bold transition-colors cursor-pointer"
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white min-h-[38px] px-3.5 text-xs font-bold transition-colors cursor-pointer"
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
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            Concluído
          </span>
        )}
      </div>
    </article>
  );
}
