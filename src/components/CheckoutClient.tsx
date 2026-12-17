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
          className="bg-surface-card border border-border-default rounded-2xl overflow-hidden animate-sheet-in"
        >
          {/* Cabeçalho da confirmação (sem eyebrow acima do H1 e sem cartões aninhados) */}
          <div className="p-6 sm:p-7 text-center border-b border-border-default">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-ink-primary mt-3.5 tabular-nums">
              Pedido {formatOrderNumber(confirmedOrder.orderNumber)} confirmado
            </h1>
            <p className="text-sm text-ink-secondary mt-1.5 leading-relaxed">
              A equipe da cozinha já recebeu o seu pedido.
            </p>
          </div>

          {/* Dados do pedido divididos por linhas sutis */}
          <div className="px-6 py-4 bg-surface-subtle border-b border-border-default space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-ink-secondary">Tipo</span>
              <span className="font-bold text-ink-primary">
                {ORDER_TYPE_LABELS[confirmedOrder.orderType]}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-ink-secondary">Cliente</span>
              <span className="font-semibold text-ink-primary">
                {confirmedOrder.customerName}
              </span>
            </div>
            {confirmedOrder.tableNumber && (
              <div className="flex justify-between gap-3">
                <span className="text-ink-secondary">Mesa</span>
                <span className="font-bold text-ink-primary tabular-nums">
                  {confirmedOrder.tableNumber}
                </span>
              </div>
            )}
            {confirmedOrder.paymentMethod && (
              <div className="flex justify-between gap-3">
                <span className="text-ink-secondary">Pagamento registrado</span>
                <span className="font-semibold text-ink-primary text-right">
                  {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
                </span>
              </div>
            )}
          </div>

          {/* Itens do pedido */}
          <div className="p-6 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Resumo dos itens
            </h2>

            <ul className="divide-y divide-border-subtle text-sm">
              {confirmedOrder.items.map((item) => (
                <li key={item.id} className="py-2.5 flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink-primary">
                      {item.quantity}x {item.productNameSnapshot}
                    </p>
                    {item.options.length > 0 && (
                      <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                        {item.options
                          .map((o) => o.optionItemNameSnapshot)
                          .join(", ")}
                      </p>
                    )}
                  </div>
                  <span className="font-bold tabular-nums shrink-0 text-ink-primary">
                    {formatBRL(item.lineTotalCents)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-3 border-t border-border-default flex items-center justify-between">
              <span className="font-bold text-base text-ink-primary">Total</span>
              <span className="font-display text-2xl font-bold text-brand-crimson tabular-nums">
                {formatBRL(confirmedOrder.totalCents)}
              </span>
            </div>

            <Link
              href="/"
              className="mt-2 w-full h-12 px-5 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark text-white font-bold text-base inline-flex items-center justify-center transition-colors"
            >
              Fazer novo pedido
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!hydrated) {
    return (
      <main className="max-w-xl mx-auto px-4 py-10">
        <div className="h-48 rounded-2xl bg-surface-card border border-border-default animate-pulse" />
      </main>
    );
  }

  if (lines.length === 0) {
    return (
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-surface-card border border-border-default rounded-2xl p-8 text-center space-y-4">
          <ShoppingBag
            className="w-10 h-10 text-ink-muted mx-auto"
            aria-hidden="true"
          />
          <h1 className="font-display text-2xl font-bold text-ink-primary">
            Seu carrinho está vazio
          </h1>
          <p className="text-sm text-ink-secondary max-w-sm mx-auto leading-relaxed">
            Volte ao cardápio para adicionar seus lanches antes de finalizar.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark text-white font-bold text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Voltar ao cardápio
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-brand-crimson transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Voltar ao cardápio
        </Link>
        <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] text-ink-primary mt-3">
          Finalizar pedido
        </h1>
      </div>

      {/* Seleção obrigatória do tipo de pedido */}
      <section className="bg-surface-card border border-border-default rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Como você quer receber seu pedido?
          </h2>
          <p className="text-sm text-ink-secondary mt-1">
            Selecione uma opção para preencher somente os dados necessários.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleSelectOrderType("DINE_IN")}
            data-testid="select-order-type-dine-in"
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
              orderType === "DINE_IN"
                ? "border-brand-crimson bg-brand-crimson-soft"
                : "border-border-default bg-surface-card hover:border-border-strong"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                orderType === "DINE_IN"
                  ? "bg-brand-crimson text-white"
                  : "bg-surface-subtle text-ink-secondary"
              }`}
            >
              <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-bold text-sm sm:text-[15px] text-ink-primary block">
                Pedido no local
              </span>
              <span className="text-xs text-ink-secondary mt-0.5 block">
                Consumo na mesa
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectOrderType("DELIVERY")}
            data-testid="select-order-type-delivery"
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
              orderType === "DELIVERY"
                ? "border-brand-crimson bg-brand-crimson-soft"
                : "border-border-default bg-surface-card hover:border-border-strong"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                orderType === "DELIVERY"
                  ? "bg-brand-crimson text-white"
                  : "bg-surface-subtle text-ink-secondary"
              }`}
            >
              <Truck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-bold text-sm sm:text-[15px] text-ink-primary block">
                Pedido delivery
              </span>
              <span className="text-xs text-ink-secondary mt-0.5 block">
                Entrega no endereço
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Campos exclusivos do tipo escolhido */}
      {orderType === "DINE_IN" && (
        <section
          data-testid="dine-in-fields"
          className="bg-surface-card border border-border-default rounded-2xl p-5 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Dados para pedido no local
          </h2>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="customer-name"
                className="block text-sm font-semibold text-ink-primary mb-1.5"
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
                className="w-full h-12 rounded-xl border border-border-default bg-surface-subtle px-3.5 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson focus:bg-surface-card transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="table-number"
                className="block text-sm font-semibold text-ink-primary mb-1.5"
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
                className="w-full h-12 rounded-xl border border-border-default bg-surface-subtle px-3.5 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson focus:bg-surface-card transition-colors"
              />
            </div>
          </div>
        </section>
      )}

      {orderType === "DELIVERY" && (
        <section
          data-testid="delivery-fields"
          className="bg-surface-card border border-border-default rounded-2xl p-5 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Dados para entrega
          </h2>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="customer-name"
                className="block text-sm font-semibold text-ink-primary mb-1.5"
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
                className="w-full h-12 rounded-xl border border-border-default bg-surface-subtle px-3.5 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson focus:bg-surface-card transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="customer-phone"
                className="block text-sm font-semibold text-ink-primary mb-1.5"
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
                className="w-full h-12 rounded-xl border border-border-default bg-surface-subtle px-3.5 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson focus:bg-surface-card transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="delivery-address"
                className="block text-sm font-semibold text-ink-primary mb-1.5"
              >
                Endereço de entrega *
              </label>
              <div className="relative">
                <MapPin
                  className="w-4 h-4 text-ink-muted absolute left-3.5 top-4 pointer-events-none"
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
                  className="w-full rounded-xl border border-border-default bg-surface-subtle pl-10 pr-3.5 py-3 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson focus:bg-surface-card transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <span className="block text-sm font-semibold text-ink-primary">
                Forma de pagamento *
              </span>
              <div
                className="rounded-xl border border-border-default overflow-hidden divide-y divide-border-subtle"
                role="radiogroup"
                aria-label="Forma de pagamento"
              >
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
                      className={`w-full min-h-[50px] px-4 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                        active
                          ? "bg-brand-crimson-soft text-ink-primary"
                          : "bg-surface-card hover:bg-surface-subtle text-ink-primary"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-brand-crimson" : "text-ink-secondary"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-sm sm:text-[15px] font-medium flex-1">
                        {opt.label}
                      </span>
                      <span
                        className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                          active
                            ? "border-brand-crimson bg-brand-crimson"
                            : "border-border-strong bg-surface-card"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-ink-muted pt-1 leading-relaxed">
                Apenas registramos a forma de pagamento para a equipe. Não há
                cobrança online nem taxa de entrega calculada nesta etapa.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Resumo completo do pedido */}
      <section className="bg-surface-card border border-border-default rounded-2xl p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink-primary">
            Resumo do pedido
          </h2>
          <Link
            href="/"
            className="text-xs font-semibold text-brand-crimson hover:underline"
          >
            Editar itens
          </Link>
        </div>

        <ul className="divide-y divide-border-subtle text-sm">
          {lines.map((line) => (
            <li key={line.lineId} className="py-3 flex justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-ink-primary">
                  {line.quantity}x {line.productName}
                </p>
                {line.options.length > 0 && (
                  <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                    {line.options
                      .map((o) => `${o.groupName}: ${o.itemName}`)
                      .join(" • ")}
                  </p>
                )}
              </div>
              <span className="font-bold tabular-nums shrink-0 text-ink-primary">
                {formatBRL(getLineTotalCents(line))}
              </span>
            </li>
          ))}
        </ul>

        <div className="pt-3 border-t border-border-default flex items-center justify-between">
          <span className="font-bold text-base text-ink-primary">Total</span>
          <span
            className="font-display text-2xl font-bold text-ink-primary tabular-nums"
            data-testid="checkout-total"
          >
            {formatBRL(totalCents)}
          </span>
        </div>
      </section>

      {fieldError && (
        <div
          role="alert"
          className="rounded-xl bg-brand-crimson-soft border border-brand-crimson/40 px-4 py-3 text-sm font-medium text-brand-crimson flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{fieldError}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-xl bg-brand-crimson-soft border border-brand-crimson/40 p-4 text-sm text-brand-crimson space-y-2.5"
        >
          <div className="flex items-start gap-2.5 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
          <button
            type="button"
            onClick={submitOrder}
            disabled={isSubmitting}
            className="h-9 px-4 rounded-lg bg-brand-crimson text-white font-bold text-xs cursor-pointer"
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
        className="w-full h-13 px-5 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark disabled:bg-ink-muted/40 disabled:cursor-not-allowed text-white font-bold text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
