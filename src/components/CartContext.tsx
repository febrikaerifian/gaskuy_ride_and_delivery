"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { CartEntry, Product } from "@/lib/types";

type CartCtx = {
  items: CartEntry[];
  count: number;
  subtotal: number;
  add: (product: Product, merchant: { id: string; shop_name: string }) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  merchantId: string | null;
  merchantName: string | null;
  hydrated: boolean;
};

const Context = createContext<CartCtx | null>(null);
const KEY = "gaskuy_cart_v2";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      setItems([]);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
    window.dispatchEvent(new Event("gaskuy-cart-change"));
  }, [items, hydrated]);

  const add = useCallback((product: Product, merchant: { id: string; shop_name: string }) => {
    const price = product.is_promo_active && product.promo_price ? product.promo_price : product.price;
    setItems((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) => (i.product_id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          product_id: product.id,
          merchant_id: merchant.id,
          merchant_name: merchant.shop_name,
          name: product.name,
          price,
          original_price: product.price,
          qty: 1,
          image_url: product.image_url,
        },
      ];
    });
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.product_id !== productId)
        : prev.map((i) => (i.product_id === productId ? { ...i, qty } : i))
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <Context.Provider
      value={{
        items,
        count,
        subtotal,
        add,
        setQty,
        clear,
        hydrated,
        merchantId: items[0]?.merchant_id || null,
        merchantName: items[0]?.merchant_name || null,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useCart() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
