"use client";

import Link from "next/link";
import { Plus, Minus, ShoppingCart, ArrowLeft } from "lucide-react";
import SmartImage, { FallbackIcons } from "@/components/SmartImage";
import { useCart } from "@/components/CartContext";
import { formatIDR } from "@/lib/utils";
import type { Merchant, Product } from "@/lib/types";

export default function MenuClient({
  merchant,
  products,
}: {
  merchant: Merchant;
  products: Product[];
}) {
  const { items, add, setQty, count, subtotal } = useCart();

  const qtyOf = (id: string) => items.find((i) => i.product_id === id)?.qty || 0;

  return (
    <div>
      <div className="px-4 mt-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">Menu Pilihan</h2>
          <Link href="/customer/food" className="flex items-center gap-1 text-[11px] font-semibold text-orange-600">
            <ArrowLeft size={12} /> Semua Toko
          </Link>
        </div>
        {products.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center text-sm text-slate-500">
            Menu belum tersedia.
          </div>
        )}
        {products.map((p) => {
          const price = p.is_promo_active && p.promo_price ? p.promo_price : p.price;
          const qty = qtyOf(p.id);
          return (
            <div key={p.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-3 flex gap-3">
              <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0">
                <SmartImage src={p.image_url} alt={p.name} className="w-full h-full" fallbackIcon={FallbackIcons.UtensilsCrossed}>
                  {p.is_promo_active && p.promo_price && (
                    <span className="absolute top-1.5 left-1.5 bg-red-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                      PROMO
                    </span>
                  )}
                </SmartImage>
              </div>
              <div className="flex-1 min-w-0 flex flex-col">
                <p className="text-sm font-extrabold text-slate-900 leading-tight">{p.name}</p>
                {p.description && (
                  <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{p.description}</p>
                )}
                <div className="mt-auto pt-2 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-orange-600">{formatIDR(price)}</p>
                    {p.is_promo_active && p.promo_price && (
                      <p className="text-[10px] text-slate-400 line-through">{formatIDR(p.price)}</p>
                    )}
                  </div>
                  {qty === 0 ? (
                    <button onClick={() => add(p, { id: merchant.id, shop_name: merchant.shop_name })} className="bg-orange-500 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1">
                      <Plus size={14} /> Tambah
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button onClick={() => setQty(p.id, qty - 1)} className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                        <Minus size={14} />
                      </button>
                      <span className="text-sm font-extrabold w-4 text-center">{qty}</span>
                      <button onClick={() => setQty(p.id, qty + 1)} className="w-8 h-8 rounded-xl bg-orange-500 text-white flex items-center justify-center">
                        <Plus size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {count > 0 && (
        <div className="fixed bottom-[84px] left-1/2 -translate-x-1/2 w-full max-w-[480px] px-4 z-30">
          <Link
            href="/customer/cart"
            className="w-full bg-cta-gradient text-white rounded-2xl px-4 py-3.5 shadow-lg flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <div className="bg-white/25 rounded-xl px-2.5 py-1 text-xs font-extrabold">{count}</div>
              <span className="font-bold text-sm flex items-center gap-1.5"><ShoppingCart size={16} /> Lihat Keranjang</span>
            </div>
            <span className="font-extrabold text-sm">{formatIDR(subtotal)}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
