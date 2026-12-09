"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type CartAvailability = "CHECKING" | "AVAILABLE" | "OUT_OF_STOCK" | "INSUFFICIENT_STOCK" | "UNAVAILABLE" | "CHECK_FAILED";

export type CartItem = {
  key: string;
  businessSlug: string;
  businessName: string;
  itemType: "product" | "vehicle";
  itemId: string;
  name: string;
  priceKobo: string;
  quantity: number;
  maxQuantity: number;
  imageUrl: string | null;
  variantId?: string | null;
  sizeLabel?: string | null;
  colorLabel?: string | null;
  availabilityStatus?: CartAvailability;
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  hydrated: boolean;
  addItem: (item: Omit<CartItem, "key" | "quantity" | "availabilityStatus"> & { quantity?: number }) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  refreshAvailability: (force?: boolean) => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "you-i-group-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const lastCheckedSignature = useRef("");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(parsed.map((item) => item.itemType === "product"
            ? { ...item, availabilityStatus: "CHECKING" }
            : item));
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const availabilitySignature = useMemo(() => JSON.stringify(
    items.filter((item) => item.itemType === "product").map((item) => ({
      key: item.key,
      businessSlug: item.businessSlug,
      itemId: item.itemId,
      variantId: item.variantId || null,
      quantity: item.quantity
    }))
  ), [items]);

  const refreshAvailability = useCallback(async (force = false) => {
    if (!hydrated) return;
    const productItems = items.filter((item) => item.itemType === "product");
    if (!productItems.length) {
      lastCheckedSignature.current = "";
      return;
    }
    if (!force && lastCheckedSignature.current === availabilitySignature) return;
    lastCheckedSignature.current = availabilitySignature;

    setItems((current) => current.map((item) => item.itemType === "product"
      ? { ...item, availabilityStatus: "CHECKING" }
      : item));

    try {
      const response = await fetch("/api/cart/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          items: productItems.map((item) => ({
            key: item.key,
            businessSlug: item.businessSlug,
            itemId: item.itemId,
            variantId: item.variantId || null,
            quantity: item.quantity
          }))
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to check stock.");
      const byKey = new Map<string, { status: CartAvailability; availableStock: number }>(
        (data.availability || []).map((entry: { key: string; status: CartAvailability; availableStock: number }) => [
          entry.key,
          { status: entry.status, availableStock: Number(entry.availableStock) || 0 }
        ])
      );
      setItems((current) => current.map((item) => {
        if (item.itemType !== "product") return item;
        const result = byKey.get(item.key);
        const availabilityStatus = result?.status || "UNAVAILABLE";
        const maxQuantity = result?.availableStock ?? 0;
        if (item.availabilityStatus === availabilityStatus && item.maxQuantity === maxQuantity) return item;
        return { ...item, availabilityStatus, maxQuantity };
      }));
    } catch {
      setItems((current) => current.map((item) => item.itemType === "product"
        ? { ...item, availabilityStatus: "CHECK_FAILED" }
        : item));
    }
  }, [hydrated, items, availabilitySignature]);

  useEffect(() => {
    void refreshAvailability();
  }, [refreshAvailability]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void refreshAvailability(true);
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refreshAvailability]);

  const addItem = useCallback((item: Omit<CartItem, "key" | "quantity" | "availabilityStatus"> & { quantity?: number }) => {
    const key = `${item.businessSlug}:${item.itemType}:${item.itemId}:${item.variantId ?? "base"}`;
    const requestedQuantity = Math.max(1, Math.floor(item.quantity ?? 1));
    setItems((current) => {
      const existing = current.find((entry) => entry.key === key);
      if (existing) return current.map((entry) => entry.key === key
        ? { ...entry, quantity: Math.min(existing.quantity + requestedQuantity, item.maxQuantity), availabilityStatus: item.itemType === "product" ? "CHECKING" : entry.availabilityStatus }
        : entry);
      const { quantity: _quantity, ...cartItem } = item;
      return [...current, {
        ...cartItem,
        key,
        quantity: Math.min(requestedQuantity, item.maxQuantity),
        ...(item.itemType === "product" ? { availabilityStatus: "CHECKING" as const } : {})
      }];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) => {
      const selected = current.find((item) => item.key === key);
      if (!selected) return current;
      const nextQuantity = Math.min(Math.floor(quantity), selected.maxQuantity);
      if (nextQuantity <= 0) return current.filter((item) => item.key !== key);
      return current.map((item) => item.key === key
        ? { ...item, quantity: nextQuantity, availabilityStatus: item.itemType === "product" ? "CHECKING" : item.availabilityStatus }
        : item);
    });
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const count = useMemo(() => items.reduce((total, item) => total + item.quantity, 0), [items]);
  const value = useMemo(() => ({
    items, count, hydrated, addItem, setQuantity, removeItem, clearCart, refreshAvailability
  }), [items, count, hydrated, addItem, setQuantity, removeItem, clearCart, refreshAvailability]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
