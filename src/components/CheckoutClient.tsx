"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  QrCode,
  ShoppingBag,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import type {
  OrderType,
  PaymentMethod,
  PublicOrderConfirmationDTO,
} from "@/lib/domain/types";
import {
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  formatBRL,
  formatOrderNumber,
  normalizeBrPhone,
} from "@/lib/format";
import { getLineTotalCents, useCart } from "@/components/CartContext";

function formatPhoneMask(raw: string): string {
  const digits = normalizeBrPhone(raw).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function CheckoutClient() {
  const {
    lines,
    hydrated,
    totalCents,
    clearCart,
    getCheckoutIdempotencyKey,
    resetCheckoutIdempotencyKey,
  } = useCart();

  const [orderType, setOrderType] = useState<OrderType | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);

  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] =
    useState<PublicOrderConfirmationDTO | null>(null);

  const submittingLockRef = useRef(false);

  const fingerprint = useMemo(() => {
    return JSON.stringify({
      orderType,
      customerName: customerName.trim(),
      tableNumber: orderType === "DINE_IN" ? tableNumber.trim() : null,
      customerPhone:
        orderType === "DELIVERY" ? normalizeBrPhone(customerPhone) : null,
      deliveryAddress:
        orderType === "DELIVERY" ? deliveryAddress.trim() : null,
      paymentMethod: orderType === "DELIVERY" ? paymentMethod : null,
      items: lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        options: l.options.map((o) => o.optionItemId).sort(),
      })),
    });
  }, [
    orderType,
    customerName,
    tableNumber,
    customerPhone,
    deliveryAddress,
    paymentMethod,
    lines,
  ]);

  const validateClientForm = (): string | null => {
    if (!orderType) {
      return "Selecione o tipo de pedido: No local ou Delivery.";
    }
    if (customerName.trim().length < 2) {
      return "Informe seu nome (mínimo 2 caracteres).";
    }
    if (orderType === "DINE_IN") {
      if (tableNumber.trim().length < 1) {
        return "Informe o número da mesa.";
      }
      return null;
    }

    const phoneDigits = normalizeBrPhone(customerPhone);
    if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
      return "Informe um número de telefone válido com DDD (10 ou 11 dígitos).";
    }
    if (deliveryAddress.trim().length < 5) {
      return "Informe o endereço completo de entrega.";
    }
    if (!paymentMethod) {
      return "Selecione a forma de pagamento.";
    }
    return null;
  };

  const handleSelectOrderType = (nextType: OrderType) => {
    setOrderType(nextType);
    setFieldError(null);
    setSubmitError(null);
  };

  const submitOrder = async () => {
    if (submittingLockRef.current) return;

    const validationMsg = validateClientForm();
    if (validationMsg) {
      setFieldError(validationMsg);
      return;
    }

    if (!orderType || lines.length === 0) return;

    setFieldError(null);
    setSubmitError(null);
    submittingLockRef.current = true;
    setIsSubmitting(true);

    try {
      const idempotencyKey = getCheckoutIdempotencyKey(fingerprint);

      const itemsPayload = lines.map((line) => ({
        productId: line.productId,
        quantity: line.quantity,
        selectedOptionIds: line.options.map((o) => o.optionItemId),
      }));

      const payload =
        orderType === "DINE_IN"
          ? {
              idempotencyKey,
              orderType: "DINE_IN" as const,
              customerName: customerName.trim(),
              tableNumber: tableNumber.trim(),
              items: itemsPayload,
            }
          : {
              idempotencyKey,
              orderType: "DELIVERY" as const,
              customerName: customerName.trim(),
              customerPhone: normalizeBrPhone(customerPhone),
              deliveryAddress: deliveryAddress.trim(),
              paymentMethod: paymentMethod!,
              items: itemsPayload,
            };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as
        | { order?: PublicOrderConfirmationDTO; error?: string }
        | null;

      if (!response.ok || !data?.order) {
        setSubmitError(
          data?.error ||
            "Não foi possível enviar o pedido. Seu carrinho foi mantido.",
        );
        return;
      }

      clearCart();
      resetCheckoutIdempotencyKey();
      setConfirmedOrder(data.order);
    } catch {
      setSubmitError(
        "Falha de conexão ao enviar o pedido. Seu carrinho foi preservado — tente novamente.",
      );
    } finally {
      submittingLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="max-w-xl mx-auto px-4 py-8">
        <div
          data-testid="order-confirmation"
          className="bg-surface-card border border-border-subtle rounded-3xl p-6 sm:p-8 shadow-sm text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Pedido enviado com sucesso
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink-primary mt-1 tabular-nums">
              Pedido {formatOrderNumber(confirmedOrder.orderNumber)}
            </h1>
            <p className="text-sm text-ink-secondary mt-2">
              A equipe da cozinha já recebeu o seu pedido.
            </p>
          </div>

          <div className="text-left bg-surface-canvas border border-border-subtle rounded-2xl p-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-ink-secondary">Tipo</span>
              <span className="font-bold text-ink-primary">
                {ORDER_TYPE_LABELS[confirmedOrder.orderType]}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-secondary">Cliente</span>
              <span className="font-semibold text-ink-primary">
                {confirmedOrder.customerName}
              </span>
            </div>
            {confirmedOrder.tableNumber && (
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">Mesa</span>
                <span className="font-bold text-ink-primary tabular-nums">
                  {confirmedOrder.tableNumber}
                </span>
              </div>
            )}
            {confirmedOrder.paymentMethod && (
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">Pagamento registrado</span>
                <span className="font-semibold text-ink-primary text-right">
                  {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
                </span>
              </div>
            )}
          </div>

          <div className="text-left border border-border-subtle rounded-2xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Resumo dos itens
            </h2>
            <ul className="divide-y divide-border-subtle/70 text-sm">
              {confirmedOrder.items.map((item) => (
                <li key={item.id} className="py-2 flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink-primary">
                      {item.quantity}x {item.productNameSnapshot}
                    </p>
                    {item.options.length > 0 && (
                      <p className="text-xs text-ink-secondary mt-0.5">
                        {item.options
                          .map((o) => o.optionItemNameSnapshot)
                          .join(", ")}
                      </p>
                    )}
                  </div>
                  <span className="font-bold tabular-nums shrink-0">
                    {formatBRL(item.lineTotalCents)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
              <span className="font-bold text-ink-primary">Total</span>
              <span className="text-lg font-extrabold text-brand-crimson tabular-nums">
                {formatBRL(confirmedOrder.totalCents)}
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="w-full py-3.5 px-5 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark text-white font-bold text-sm sm:text-base inline-flex items-center justify-center transition-colors"
          >
            Fazer novo pedido
          </Link>
        </div>
      </main>
    );
  }

  if (!hydrated) {
    return (
      <main className="max-w-xl mx-auto px-4 py-10">
        <div className="h-48 rounded-2xl bg-surface-card border border-border-subtle animate-pulse" />
      </main>
    );
  }

  if (lines.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-surface-card border border-border-subtle rounded-3xl p-8 text-center space-y-4">
          <ShoppingBag
            className="w-10 h-10 text-ink-muted mx-auto"
            aria-hidden="true"
          />
          <h1 className="text-xl font-bold text-ink-primary">
            Seu carrinho está vazio
          </h1>
          <p className="text-sm text-ink-secondary">
            Volte ao cardápio para adicionar seus lanches antes de finalizar.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark text-white font-bold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Voltar ao cardápio
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-5 sm:py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-brand-crimson transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Voltar ao cardápio
        </Link>
        <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
          Finalização
        </span>
      </div>

      {/* Passo 1: Seleção obrigatória do tipo de pedido */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_1px_2px_rgba(18,13,12,0.03)]">
        <div>
          <h1 className="text-lg font-bold text-ink-primary">
            1. Como você quer receber seu pedido?
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
            Selecione uma opção para exibir somente os campos necessários.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleSelectOrderType("DINE_IN")}
            data-testid="select-order-type-dine-in"
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
              orderType === "DINE_IN"
                ? "border-brand-crimson bg-brand-crimson-soft/60"
                : "border-border-subtle bg-surface-card hover:border-brand-crimson/40"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                orderType === "DINE_IN"
                  ? "bg-brand-crimson text-white"
                  : "bg-surface-muted text-ink-secondary"
              }`}
            >
              <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-bold text-sm sm:text-base text-ink-primary block">
                Pedido no local
              </span>
              <span className="text-xs text-ink-secondary">
                Consumo na mesa • Nome e número da mesa
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOrderType("DELIVERY")}
            data-testid="select-order-type-delivery"
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
              orderType === "DELIVERY"
                ? "border-brand-crimson bg-brand-crimson-soft/60"
                : "border-border-subtle bg-surface-card hover:border-brand-crimson/40"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                orderType === "DELIVERY"
                  ? "bg-brand-crimson text-white"
                  : "bg-surface-muted text-ink-secondary"
              }`}
            >
              <Truck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-bold text-sm sm:text-base text-ink-primary block">
                Pedido delivery
              </span>
              <span className="text-xs text-ink-secondary">
                Entrega no endereço • Telefone e pagamento
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Passo 2: Campos exclusivos do tipo escolhido */}
      {orderType === "DINE_IN" && (
        <section
          data-testid="dine-in-fields"
          className="bg-surface-card border border-border-subtle rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(18,13,12,0.03)]"
        >
          <h2 className="text-base font-bold text-ink-primary">
            2. Dados para pedido no local
          </h2>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="customer-name"
                className="block text-sm font-semibold text-ink-primary mb-1"
              >
                Nome *
              </label>
              <input
                id="customer-name"
                name="customerName"
                type="text"
                autoComplete="name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Seu nome"
                className="w-full rounded-xl border border-border-subtle bg-surface-canvas px-3.5 py-3 text-sm text-ink-primary focus:outline-none focus:border-brand-crimson"
              />
            </div>

            <div>
              <label
                htmlFor="table-number"
                className="block text-sm font-semibold text-ink-primary mb-1"
              >
                Número da mesa *
              </label>
              <input
                id="table-number"
                name="tableNumber"
                type="text"
                inputMode="numeric"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="Ex.: 04"
                className="w-full rounded-xl border border-border-subtle bg-surface-canvas px-3.5 py-3 text-sm text-ink-primary focus:outline-none focus:border-brand-crimson"
              />
            </div>
          </div>
        </section>
      )}

      {orderType === "DELIVERY" && (
        <section
          data-testid="delivery-fields"
          className="bg-surface-card border border-border-subtle rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(18,13,12,0.03)]"
        >
          <h2 className="text-base font-bold text-ink-primary">
            2. Dados para entrega (Delivery)
          </h2>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="customer-name"
                className="block text-sm font-semibold text-ink-primary mb-1"
              >
                Nome *
              </label>
              <input
                id="customer-name"
                name="customerName"
                type="text"
                autoComplete="name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Seu nome"
                className="w-full rounded-xl border border-border-subtle bg-surface-canvas px-3.5 py-3 text-sm text-ink-primary focus:outline-none focus:border-brand-crimson"
              />
            </div>

            <div>
              <label
                htmlFor="customer-phone"
                className="block text-sm font-semibold text-ink-primary mb-1"
              >
                Número de telefone (com DDD) *
              </label>
              <input
                id="customer-phone"
                name="customerPhone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                value={customerPhone}
                onChange={(e) =>
                  setCustomerPhone(formatPhoneMask(e.target.value))
                }
                placeholder="(13) 99999-9999"
                className="w-full rounded-xl border border-border-subtle bg-surface-canvas px-3.5 py-3 text-sm text-ink-primary focus:outline-none focus:border-brand-crimson"
              />
            </div>

            <div>
              <label
                htmlFor="delivery-address"
                className="block text-sm font-semibold text-ink-primary mb-1"
              >
                Endereço de entrega *
              </label>
              <div className="relative">
                <MapPin
                  className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <textarea
                  id="delivery-address"
                  name="deliveryAddress"
                  rows={2}
                  autoComplete="street-address"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Rua, número, bairro e ponto de referência"
                  className="w-full rounded-xl border border-border-subtle bg-surface-canvas pl-10 pr-3.5 py-2.5 text-sm text-ink-primary focus:outline-none focus:border-brand-crimson"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <span className="block text-sm font-semibold text-ink-primary">
                Forma de pagamento *
              </span>
              <div className="space-y-2" role="radiogroup" aria-label="Forma de pagamento">
                {(
                  [
                    {
                      value: "PIX" as const,
                      label: PAYMENT_METHOD_LABELS.PIX,
                      icon: QrCode,
                    },
                    {
                      value: "CASH" as const,
                      label: PAYMENT_METHOD_LABELS.CASH,
                      icon: Banknote,
                    },
                    {
                      value: "CARD_ON_DELIVERY" as const,
                      label: PAYMENT_METHOD_LABELS.CARD_ON_DELIVERY,
                      icon: CreditCard,
                    },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPaymentMethod(opt.value)}
                      data-testid={`payment-option-${opt.value}`}
                      className={`w-full px-3.5 py-3 rounded-xl border flex items-center gap-3 text-left transition-colors cursor-pointer ${
                        active
                          ? "border-brand-crimson bg-brand-crimson-soft/70 text-ink-primary"
                          : "border-border-subtle bg-surface-canvas hover:border-brand-crimson/40 text-ink-primary"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-brand-crimson" : "text-ink-secondary"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium flex-1">
                        {opt.label}
                      </span>
                      <span
                        className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                          active
                            ? "border-brand-crimson bg-brand-crimson"
                            : "border-ink-muted/50 bg-white"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-ink-muted pt-1">
                Apenas registramos a forma de pagamento para a equipe. Não há
                cobrança online nem taxa de entrega calculada nesta etapa.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Passo 3: Resumo completo do pedido */}
      <section className="bg-surface-card border border-border-subtle rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_1px_2px_rgba(18,13,12,0.03)]">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink-primary">
            Resumo do pedido
          </h2>
          <Link
            href="/"
            className="text-xs font-semibold text-brand-crimson hover:underline"
          >
            Editar itens
          </Link>
        </div>

        <ul className="divide-y divide-border-subtle/70 text-sm">
          {lines.map((line) => (
            <li key={line.lineId} className="py-2.5 flex justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-ink-primary">
                  {line.quantity}x {line.productName}
                </p>
                {line.options.length > 0 && (
                  <p className="text-xs text-ink-secondary mt-0.5">
                    {line.options
                      .map((o) => `${o.groupName}: ${o.itemName}`)
                      .join(" • ")}
                  </p>
                )}
              </div>
              <span className="font-bold tabular-nums shrink-0">
                {formatBRL(getLineTotalCents(line))}
              </span>
            </li>
          ))}
        </ul>

        <div className="pt-3 border-t border-border-subtle flex items-center justify-between">
          <span className="font-bold text-ink-primary">Total</span>
          <span
            className="text-xl font-extrabold text-ink-primary tabular-nums"
            data-testid="checkout-total"
          >
            {formatBRL(totalCents)}
          </span>
        </div>
      </section>

      {fieldError && (
        <div
          role="alert"
          className="rounded-2xl bg-brand-crimson-soft border border-brand-crimson/40 px-4 py-3 text-sm font-medium text-brand-crimson flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{fieldError}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-2xl bg-brand-crimson-soft border border-brand-crimson/40 p-4 text-sm text-brand-crimson space-y-2.5"
        >
          <div className="flex items-start gap-2.5 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
          <button
            type="button"
            onClick={submitOrder}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-brand-crimson text-white font-bold text-xs cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      )}

      <button
        type="button"
        disabled={!orderType || isSubmitting}
        onClick={submitOrder}
        data-testid="submit-order-button"
        className="w-full py-4 px-5 rounded-2xl bg-brand-crimson hover:bg-brand-crimson-dark disabled:bg-ink-muted/40 disabled:cursor-not-allowed text-white font-bold text-base shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            <span>Enviando pedido...</span>
          </>
        ) : (
          <span>Confirmar e enviar pedido</span>
        )}
      </button>
    </main>
  );
}
