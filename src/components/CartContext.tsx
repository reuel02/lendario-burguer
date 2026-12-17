"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

export interface CartOptionSelection {
  optionItemId: string;
  groupName: string;
  itemName: string;
  priceCents: number;
}

export interface CartLine {
  lineId: string;
  signature: string;
  productId: string;
  productName: string;
  unitPriceCents: number;
  options: CartOptionSelection[];
  quantity: number;
}

export interface AddToCartInput {
  productId: string;
  productName: string;
  unitPriceCents: number;
  options: CartOptionSelection[];
  quantity: number;
}

interface CartContextValue {
  lines: CartLine[];
  hydrated: boolean;
  totalItems: number;
  totalCents: number;
  addItem: (input: AddToCartInput) => void;
  updateItem: (lineId: string, input: AddToCartInput) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  clearCart: () => void;
  getCheckoutIdempotencyKey: (fingerprint: string) => string;
  resetCheckoutIdempotencyKey: () => void;
}

const CART_STORAGE_KEY = "lendario_burger_cart_v1";
const IDEMPOTENCY_STORAGE_KEY = "lendario_burger_checkout_idem_v1";

const EMPTY_LINES: CartLine[] = [];
let cachedClientLines: CartLine[] | null = null;
const storeListeners = new Set<() => void>();

function readLinesFromStorage(): CartLine[] {
  if (typeof window === "undefined") return EMPTY_LINES;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_LINES;
    const parsed = JSON.parse(raw) as CartLine[];
    return Array.isArray(parsed) ? parsed : EMPTY_LINES;
  } catch {
    return EMPTY_LINES;
  }
}

function getClientSnapshot(): CartLine[] {
  if (cachedClientLines === null) {
    cachedClientLines = readLinesFromStorage();
  }
  return cachedClientLines;
}

function getServerSnapshot(): CartLine[] {
  return EMPTY_LINES;
}

function writeCartLines(updater: (prev: CartLine[]) => CartLine[]): void {
  const prev = getClientSnapshot();
  const next = updater(prev);
  cachedClientLines = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignora erro de quota do navegador
    }
  }
  for (const listener of storeListeners) {
    listener();
  }
}

function subscribeCartStore(listener: () => void): () => void {
  storeListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === CART_STORAGE_KEY) {
      cachedClientLines = readLinesFromStorage();
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    storeListeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function subscribeNoop(): () => void {
  return () => {};
}

const CartContext = createContext<CartContextValue | null>(null);

export function buildCartSignature(
  productId: string,
  options: Pick<CartOptionSelection, "optionItemId">[],
): string {
  const sortedIds = [...options.map((o) => o.optionItemId)].sort();
  return `${productId}::${sortedIds.join(",")}`;
}

function generateClientUuid(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getLineUnitCents(
  line: Pick<CartLine, "unitPriceCents" | "options">,
): number {
  const optionsSum = line.options.reduce((acc, o) => acc + o.priceCents, 0);
  return line.unitPriceCents + optionsSum;
}

export function getLineTotalCents(
  line: Pick<CartLine, "unitPriceCents" | "options" | "quantity">,
): number {
  return getLineUnitCents(line) * line.quantity;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const lines = useSyncExternalStore(
    subscribeCartStore,
    getClientSnapshot,
    getServerSnapshot,
  );
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const addItem = useCallback((input: AddToCartInput) => {
    const signature = buildCartSignature(input.productId, input.options);
    writeCartLines((prev) => {
      const existingIndex = prev.findIndex((l) => l.signature === signature);
      if (existingIndex >= 0) {
        return prev.map((line, idx) =>
          idx === existingIndex
            ? { ...line, quantity: Math.min(50, line.quantity + input.quantity) }
            : line,
        );
      }
      return [
        ...prev,
        {
          lineId: generateClientUuid(),
          signature,
          productId: input.productId,
          productName: input.productName,
          unitPriceCents: input.unitPriceCents,
          options: input.options,
          quantity: Math.max(1, Math.min(50, input.quantity)),
        },
      ];
    });
  }, []);

  const updateItem = useCallback((lineId: string, input: AddToCartInput) => {
    const newSignature = buildCartSignature(input.productId, input.options);
    writeCartLines((prev) => {
      const targetIndex = prev.findIndex((l) => l.lineId === lineId);
      if (targetIndex === -1) return prev;

      const collidingIndex = prev.findIndex(
        (l) => l.lineId !== lineId && l.signature === newSignature,
      );

      if (collidingIndex >= 0) {
        return prev
          .map((line, idx) =>
            idx === collidingIndex
              ? {
                  ...line,
                  quantity: Math.min(50, line.quantity + input.quantity),
                }
              : line,
          )
          .filter((l) => l.lineId !== lineId);
      }

      return prev.map((line) =>
        line.lineId === lineId
          ? {
              ...line,
              signature: newSignature,
              productName: input.productName,
              unitPriceCents: input.unitPriceCents,
              options: input.options,
              quantity: Math.max(1, Math.min(50, input.quantity)),
            }
          : line,
      );
    });
  }, []);

  const setQuantity = useCallback((lineId: string, quantity: number) => {
    writeCartLines((prev) => {
      if (quantity <= 0) {
        return prev.filter((l) => l.lineId !== lineId);
      }
      return prev.map((l) =>
        l.lineId === lineId
          ? { ...l, quantity: Math.min(50, quantity) }
          : l,
      );
    });
  }, []);

  const removeItem = useCallback((lineId: string) => {
    writeCartLines((prev) => prev.filter((l) => l.lineId !== lineId));
  }, []);

  const clearCart = useCallback(() => {
    writeCartLines(() => EMPTY_LINES);
  }, []);

  const getCheckoutIdempotencyKey = useCallback((fingerprint: string) => {
    try {
      const raw = window.sessionStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          fingerprint: string;
          key: string;
        };
        if (parsed.fingerprint === fingerprint && parsed.key) {
          return parsed.key;
        }
      }
    } catch {
      // Fallback para nova chave
    }

    const newKey = generateClientUuid();
    try {
      window.sessionStorage.setItem(
        IDEMPOTENCY_STORAGE_KEY,
        JSON.stringify({ fingerprint, key: newKey }),
      );
    } catch {
      // Ignora erro de storage
    }
    return newKey;
  }, []);

  const resetCheckoutIdempotencyKey = useCallback(() => {
    try {
      window.sessionStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
    } catch {
      // Ignora erro de storage
    }
  }, []);

  const totalItems = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity, 0),
    [lines],
  );

  const totalCents = useMemo(
    () => lines.reduce((sum, l) => sum + getLineTotalCents(l), 0),
    [lines],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      hydrated,
      totalItems,
      totalCents,
      addItem,
      updateItem,
      setQuantity,
      removeItem,
      clearCart,
      getCheckoutIdempotencyKey,
      resetCheckoutIdempotencyKey,
    }),
    [
      lines,
      hydrated,
      totalItems,
      totalCents,
      addItem,
      updateItem,
      setQuantity,
      removeItem,
      clearCart,
      getCheckoutIdempotencyKey,
      resetCheckoutIdempotencyKey,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart deve ser usado dentro de CartProvider.");
  }
  return ctx;
}
