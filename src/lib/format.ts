import type { OrderStatus, OrderType, PaymentMethod } from "@/lib/domain/types";

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(cents: number): string {
  return brlFormatter.format(cents / 100);
}

export function formatOrderNumber(orderNumber: number): string {
  return `#${String(orderNumber).padStart(4, "0")}`;
}

export function formatTimeSP(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--:--";
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

export function formatRelativeMinutes(iso: string, now: Date = new Date()): string {
  const created = new Date(iso);
  if (Number.isNaN(created.getTime())) return "";
  const diffMs = Math.max(0, now.getTime() - created.getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "agora";
  if (mins === 1) return "há 1 min";
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours === 1) return "há 1 h";
  return `há ${hours} h`;
}

export function normalizeBrPhone(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function formatBrPhone(raw: string): string {
  const digits = normalizeBrPhone(raw);
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return raw;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: "Pix",
  CASH: "Dinheiro em espécie",
  CARD_ON_DELIVERY: "Cartão na maquininha com o entregador",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Novo pedido",
  PREPARING: "Em preparação",
  FINISHED: "Finalizado",
};

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  DINE_IN: "No local",
  DELIVERY: "Delivery",
};
