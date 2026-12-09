"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type SavedProduct = {
  key: string;
  businessSlug: string;
  businessName: string;
  productId: string;
  name: string;
  priceKobo: string;
  imageUrl: string | null;
};

type WishlistContextValue = {
  items: SavedProduct[];
  hydrated: boolean;
  addItem: (item: SavedProduct) => void;
  removeItem: (key: string) => void;
  hasItem: (key: string) => boolean;
};

const STORAGE_KEY = "you-i-group-wishlist-v1";
const WishlistContext = createContext<WishlistContextValue | null>(null);

function readStoredItems(): SavedProduct[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SavedProduct =>
      Boolean(item && typeof item === "object" &&
        typeof item.key === "string" &&
        typeof item.businessSlug === "string" &&
        typeof item.businessName === "string" &&
        typeof item.productId === "string" &&
        typeof item.name === "string" &&
        typeof item.priceKobo === "string" &&
        (item.imageUrl === null || typeof item.imageUrl === "string"))
    );
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<SavedProduct[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(readStoredItems());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Could not persist wishlist", error);
    }
  }, [items, hydrated]);

  useEffect(() => {
    function syncFromStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY) setItems(readStoredItems());
    }
    window.addEventListener("storage", syncFromStorage);
    return () => window.removeEventListener("storage", syncFromStorage);
  }, []);

  const addItem = useCallback((item: SavedProduct) => {
    setItems(current => current.some(saved => saved.key === item.key) ? current : [...current, item]);
  }, []);
  const removeItem = useCallback((key: string) => {
    setItems(current => current.filter(item => item.key !== key));
  }, []);
  const hasItem = useCallback((key: string) => items.some(item => item.key === key), [items]);
  const value = useMemo(() => ({ items, hydrated, addItem, removeItem, hasItem }), [items, hydrated, addItem, removeItem, hasItem]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used within WishlistProvider");
  return context;
}
