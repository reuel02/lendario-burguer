"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  LogOut,
  RefreshCw,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import type {
  OrderDTO,
  OrderStatus,
  OrderType,
  StaffSession,
} from "@/lib/domain/types";
import { ORDER_STATUS_LABELS, formatTimeSP } from "@/lib/format";
import { useOrdersRealtime } from "@/components/useOrdersRealtime";
import { KanbanCard } from "@/components/KanbanCard";
import { OrderDetailModal } from "@/components/OrderDetailModal";

interface KanbanBoardProps {
  initialOrders: OrderDTO[];
  realtimeMode: "supabase" | "sse";
  staff: StaffSession;
}

const COLUMNS: readonly {
  status: OrderStatus;
  title: string;
  dotClass: string;
  badgeClass: string;
  icon: typeof Sparkles;
}[] = [
  {
    status: "NEW",
    title: ORDER_STATUS_LABELS.NEW,
    dotClass: "bg-brand-crimson",
    badgeClass: "bg-brand-crimson text-white",
    icon: Sparkles,
  },
  {
    status: "PREPARING",
    title: ORDER_STATUS_LABELS.PREPARING,
    dotClass: "bg-brand-gold",
    badgeClass: "bg-brand-gold text-brand-obsidian",
    icon: Flame,
  },
  {
    status: "FINISHED",
    title: ORDER_STATUS_LABELS.FINISHED,
    dotClass: "bg-emerald-600",
    badgeClass: "bg-emerald-700 text-white",
    icon: CheckCircle2,
  },
];

export function KanbanBoard({
  initialOrders,
  realtimeMode,
  staff,
}: KanbanBoardProps) {
  const router = useRouter();
  const {
    orders,
    connectionState,
    lastSyncedAt,
    pendingIds,
    actionError,
    setActionError,
    syncOrders,
    updateOrderStatus,
  } = useOrdersRealtime({ initialOrders, realtimeMode });

  const [typeFilter, setTypeFilter] = useState<"ALL" | OrderType>("ALL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [mobileColumn, setMobileColumn] = useState<OrderStatus>("NEW");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const initialTimer = setTimeout(() => setNow(new Date()), 0);
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, []);

  const filteredOrders = useMemo(() => {
    if (typeFilter === "ALL") return orders;
    return orders.filter((o) => o.orderType === typeFilter);
  }, [orders, typeFilter]);

  const ordersByStatus = useMemo(() => {
    const grouped: Record<OrderStatus, OrderDTO[]> = {
      NEW: [],
      PREPARING: [],
      FINISHED: [],
    };
    for (const order of filteredOrders) {
      grouped[order.status].push(order);
    }
    return grouped;
  }, [filteredOrders]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );

  const handleManualSync = async () => {
    setIsRefreshing(true);
    await syncOrders();
    setIsRefreshing(false);
  };

  const handleLogout = async () => {
    await fetch("/api/staff/logout", { method: "POST" });
    router.push("/painel/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-ground">
      {/* Topbar da equipe (Modo Operate) */}
      <header className="bg-brand-obsidian text-white border-b border-brand-crimson">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Image
              src="/images/logo-lendario.png"
              alt="Lendário Burger"
              width={40}
              height={40}
              className="w-10 h-10 rounded-full object-cover border border-brand-gold/60 bg-black shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-xl font-bold tracking-[-0.02em] text-brand-gold leading-none">
                  Kanban de Pedidos
                </h1>
                <span
                  data-testid="realtime-connection-badge"
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold leading-none ${
                    connectionState === "connected"
                      ? "bg-emerald-950 text-emerald-300 border border-emerald-700"
                      : "bg-amber-950 text-amber-200 border border-amber-700"
                  }`}
                >
                  {connectionState === "connected" ? (
                    <>
                      <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                      Ao vivo
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                      Desconectado
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-stone-300 mt-1">
                {staff.fullName} •{" "}
                {lastSyncedAt ? (
                  <>
                    Última sincronização:{" "}
                    <span className="tabular-nums">
                      {formatTimeSP(lastSyncedAt)}
                    </span>
                  </>
                ) : (
                  "Sincronizado"
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filtro rápido Delivery / No local */}
            <div className="inline-flex rounded-xl bg-brand-charcoal p-1 border border-white/10">
              {(
                [
                  { id: "ALL" as const, label: "Todos" },
                  { id: "DELIVERY" as const, label: "Delivery" },
                  { id: "DINE_IN" as const, label: "No local" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    typeFilter === tab.id
                      ? "bg-brand-crimson text-white"
                      : "text-stone-300 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleManualSync}
              disabled={isRefreshing}
              aria-label="Sincronizar pedidos"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-charcoal hover:bg-white/10 border border-white/15 h-10 px-3.5 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Sincronizar
            </button>

            <Link
              href="/"
              className="inline-flex items-center rounded-xl border border-white/15 h-10 px-3.5 text-xs font-semibold text-stone-200 hover:text-white hover:bg-white/10 transition-colors"
            >
              Cardápio
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 h-10 px-3.5 text-xs font-semibold text-stone-200 hover:bg-brand-crimson hover:border-brand-crimson hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Aviso explícito quando a conexão cair */}
      {connectionState !== "connected" && (
        <div
          role="alert"
          data-testid="connection-lost-banner"
          className="bg-amber-50 border-b border-amber-300 px-4 py-2.5 text-amber-950"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-medium">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="w-4 h-4 text-amber-800 shrink-0"
                aria-hidden="true"
              />
              <span>
                Conexão em tempo real perdida — os dados exibidos podem estar
                desatualizados. Sincronizando automaticamente ao reconectar.
              </span>
            </div>
            <button
              type="button"
              onClick={handleManualSync}
              className="h-8 px-3 rounded-lg bg-amber-900 text-white text-xs font-bold cursor-pointer"
            >
              Tentar sincronizar agora
            </button>
          </div>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="bg-brand-crimson-soft border-b border-brand-crimson/30 px-4 py-2.5 text-brand-crimson text-sm"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-xs font-bold underline cursor-pointer"
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      {/* Abas de coluna apenas em telas estreitas (< md) */}
      <div className="md:hidden px-4 pt-3">
        <div className="grid grid-cols-3 gap-1.5 bg-surface-lane p-1 rounded-xl border border-border-default">
          {COLUMNS.map((col) => {
            const count = ordersByStatus[col.status].length;
            const active = mobileColumn === col.status;
            return (
              <button
                key={col.status}
                type="button"
                onClick={() => setMobileColumn(col.status)}
                className={`min-h-[40px] px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? "bg-surface-card text-ink-primary"
                    : "text-ink-secondary"
                }`}
              >
                <span className="truncate">{col.title}</span>
                <span className="tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Exatamente 3 colunas limpas: Novo pedido > Em preparação > Finalizado (sem border-t-4) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {COLUMNS.map((col) => {
            const Icon = col.icon;
            const columnOrders = ordersByStatus[col.status];
            const hiddenOnMobile = mobileColumn !== col.status;

            return (
              <section
                key={col.status}
                data-testid={`kanban-column-${col.status}`}
                className={`${
                  hiddenOnMobile ? "hidden md:flex" : "flex"
                } flex-col rounded-2xl bg-surface-lane border border-border-default min-h-[480px] max-h-[calc(100dvh-156px)] overflow-hidden`}
              >
                <div className="px-4 py-3.5 bg-surface-card border-b border-border-default flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${col.dotClass}`}
                      aria-hidden="true"
                    />
                    <Icon className="w-4 h-4 text-ink-secondary" aria-hidden="true" />
                    <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-ink-primary">
                      {col.title}
                    </h2>
                  </div>

                  <span
                    data-testid={`column-count-${col.status}`}
                    className={`min-w-7 h-7 px-2.5 rounded-full text-xs font-extrabold flex items-center justify-center tabular-nums ${col.badgeClass}`}
                  >
                    {columnOrders.length}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {columnOrders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border-strong p-6 text-center text-xs text-ink-muted">
                      Nenhum pedido nesta coluna.
                    </div>
                  ) : (
                    columnOrders.map((order) => (
                      <KanbanCard
                        key={order.id}
                        order={order}
                        now={now}
                        isPending={Boolean(pendingIds[order.id])}
                        onOpenDetails={(o) => setSelectedOrderId(o.id)}
                        onAdvanceStatus={(id, next) =>
                          void updateOrderStatus(id, next)
                        }
                      />
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          isPending={Boolean(pendingIds[selectedOrder.id])}
          onClose={() => setSelectedOrderId(null)}
          onUpdateStatus={(id, next) => void updateOrderStatus(id, next)}
        />
      )}
    </div>
  );
}
