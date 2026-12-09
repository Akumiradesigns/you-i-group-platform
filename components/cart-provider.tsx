"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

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
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  hydrated: boolean;
  addItem: (item: Omit<CartItem, "key" | "quantity"> & { quantity?: number }) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "you-i-group-cart-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) setItems(JSON.parse(stored) as CartItem[]);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = useCallback((item: Omit<CartItem, "key" | "quantity"> & { quantity?: number }) => {
    const key = `${item.businessSlug}:${item.itemType}:${item.itemId}:${item.variantId ?? "base"}`;
    const requestedQuantity = Math.max(1, Math.floor(item.quantity ?? 1));
    setItems((current) => {
      const existing = current.find((entry) => entry.key === key);
      if (existing) return current.map((entry) => entry.key === key
        ? { ...entry, quantity: Math.min(existing.quantity + requestedQuantity, item.maxQuantity) }
        : entry);
      const { quantity: _quantity, ...cartItem } = item;
      return [...current, { ...cartItem, key, quantity: Math.min(requestedQuantity, item.maxQuantity) }];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((current) => current.filter((item) => item.key !== key));
      return;
    }
    setItems((current) => current.map((item) => item.key === key
      ? { ...item, quantity: Math.min(Math.floor(quantity), item.maxQuantity) }
      : item));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const count = useMemo(() => items.reduce((total, item) => total + item.quantity, 0), [items]);
  const value = useMemo(() => ({ items, count, hydrated, addItem, setQuantity, removeItem, clearCart }), [items, count, hydrated, addItem, setQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
