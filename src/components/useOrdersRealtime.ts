"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderDTO, OrderStatus } from "@/lib/domain/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export type ConnectionState = "connected" | "reconnecting" | "disconnected";

interface UseOrdersRealtimeOptions {
  initialOrders: OrderDTO[];
  realtimeMode: "supabase" | "sse";
}

function sortOrdersDesc(orders: OrderDTO[]): OrderDTO[] {
  return [...orders].sort((a, b) => {
    const timeDiff =
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (timeDiff !== 0) return timeDiff;
    return b.orderNumber - a.orderNumber;
  });
}

export function useOrdersRealtime({
  initialOrders,
  realtimeMode,
}: UseOrdersRealtimeOptions) {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderDTO[]>(() =>
    sortOrdersDesc(initialOrders),
  );
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("connected");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const hadDisconnectRef = useRef(false);

  const mergeOrder = useCallback((incoming: OrderDTO) => {
    setOrders((prev) => {
      const idx = prev.findIndex((o) => o.id === incoming.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = incoming;
        return sortOrdersDesc(next);
      }
      return sortOrdersDesc([incoming, ...prev]);
    });
    setLastSyncedAt(new Date().toISOString());
  }, []);

  const syncOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/staff/orders", {
        cache: "no-store",
      });
      if (res.status === 401) {
        router.push("/painel/login");
        return;
      }
      if (!res.ok) {
        throw new Error("Falha ao sincronizar pedidos");
      }
      const data = (await res.json()) as { orders: OrderDTO[] };
      setOrders(sortOrdersDesc(data.orders));
      setLastSyncedAt(new Date().toISOString());
      setConnectionState("connected");
      hadDisconnectRef.current = false;
    } catch {
      setConnectionState("disconnected");
      hadDisconnectRef.current = true;
    }
  }, [router]);

  useEffect(() => {
    const handleOffline = () => {
      hadDisconnectRef.current = true;
      setConnectionState("disconnected");
    };
    const handleOnline = () => {
      setConnectionState("reconnecting");
      void syncOrders();
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [syncOrders]);

  useEffect(() => {
    if (realtimeMode === "supabase") {
      const supabase = createSupabaseBrowserClient();
      const channel = supabase
        .channel("lendario-staff-orders")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "orders" },
          async (payload) => {
            const record = payload.new as { id?: string } | null;
            if (record?.id) {
              try {
                const res = await fetch(`/api/staff/orders/${record.id}`, {
                  cache: "no-store",
                });
                if (res.ok) {
                  const data = (await res.json()) as { order?: OrderDTO };
                  if (data.order) {
                    mergeOrder(data.order);
                    return;
                  }
                }
              } catch {
                // Fallback para ressincronização completa
              }
            }
            void syncOrders();
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            if (hadDisconnectRef.current) {
              void syncOrders();
            } else {
              setConnectionState("connected");
            }
          } else if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            hadDisconnectRef.current = true;
            setConnectionState("disconnected");
          }
        });

      return () => {
        void supabase.removeChannel(channel);
      };
    }

    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const connectSse = () => {
      if (cancelled) return;
      es = new EventSource("/api/staff/orders/stream");

      es.addEventListener("connected", () => {
        if (hadDisconnectRef.current) {
          void syncOrders();
        } else {
          setConnectionState("connected");
        }
      });

      es.addEventListener("order_created", (evt) => {
        try {
          const order = JSON.parse((evt as MessageEvent).data) as OrderDTO;
          mergeOrder(order);
        } catch {
          void syncOrders();
        }
      });

      es.addEventListener("order_updated", (evt) => {
        try {
          const order = JSON.parse((evt as MessageEvent).data) as OrderDTO;
          mergeOrder(order);
        } catch {
          void syncOrders();
        }
      });

      es.onopen = () => {
        if (hadDisconnectRef.current) {
          void syncOrders();
        } else {
          setConnectionState("connected");
        }
      };

      es.onerror = () => {
        hadDisconnectRef.current = true;
        setConnectionState("disconnected");
        if (es && es.readyState === EventSource.CLOSED && !cancelled) {
          es.close();
          reconnectTimer = setTimeout(connectSse, 3000);
        }
      };
    };

    connectSse();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      es?.close();
    };
  }, [realtimeMode, mergeOrder, syncOrders]);

  const updateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus) => {
      setActionError(null);
      setPendingIds((prev) => ({ ...prev, [orderId]: true }));

      try {
        const res = await fetch(`/api/staff/orders/${orderId}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });

        if (res.status === 401) {
          router.push("/painel/login");
          return null;
        }

        const data = (await res.json().catch(() => null)) as
          | { order?: OrderDTO; error?: string }
          | null;

        if (!res.ok || !data?.order) {
          setActionError(
            data?.error || "Não foi possível atualizar o status do pedido.",
          );
          return null;
        }

        mergeOrder(data.order);
        return data.order;
      } catch {
        setActionError("Erro de conexão ao atualizar pedido.");
        return null;
      } finally {
        setPendingIds((prev) => {
          const copy = { ...prev };
          delete copy[orderId];
          return copy;
        });
      }
    },
    [mergeOrder, router],
  );

  return {
    orders,
    connectionState,
    lastSyncedAt,
    pendingIds,
    actionError,
    setActionError,
    syncOrders,
    updateOrderStatus,
  };
}
