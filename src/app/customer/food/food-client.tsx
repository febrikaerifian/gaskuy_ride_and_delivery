"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Star, Clock, MapPin, Tag } from "lucide-react";
import SmartImage, { FallbackIcons } from "@/components/SmartImage";
import { useActiveLocation } from "@/components/LocationContext";
import { distanceBetween, estimateEtaMinutes } from "@/lib/gaskuy";
import { formatIDR } from "@/lib/utils";
import type { Merchant, Product } from "@/lib/types";

const CATEGORIES = ["Semua", "Toko Kue", "Makanan Berat", "Minuman"];

export default function FoodListClient({
  merchants,
  products,
  initialCategory,
}: {
  merchants: Merchant[];
  products: Product[];
  initialCategory?: string;
}) {
  const { location } = useActiveLocation();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(
    initialCategory && CATEGORIES.includes(initialCategory) ? initialCategory : "Semua"
  );

  const filtered = useMemo(() => {
    return merchants.filter((m) => {
      const matchCat = category === "Semua" || m.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        m.shop_name.toLowerCase().includes(q) ||
        (m.category || "").toLowerCase().includes(q) ||
        (m.address || "").toLowerCase().includes(q) ||
        products.some((p) => p.merchant_id === m.id && p.name.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [merchants, products, category, search]);

  const promoProducts = useMemo(
    () => products.filter((p) => p.is_promo_active && p.promo_price != null).slice(0, 6),
    [products]
  );

  return (
    <div className="pb-6">
      <header className="bg-brand-gradient rounded-b-[30px] px-4 pt-4 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/customer" className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center">
            <ArrowLeft size={19} />
          </Link>
          <div>
            <h1 className="text-base font-extrabold text-white">GasFood & GasCake</h1>
            <p className="text-[11px] text-orange-100">Makanan, minuman & oleh-oleh Bondowoso</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-white px-3.5 shadow-sm">
          <Search size={17} className="text-slate-400 shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari toko, menu, atau kategori..."
            className="w-full bg-transparent py-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
      </header>

      <div className="px-4 -mt-2 space-y-5">
        {/* Category filter */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-bold transition-all ${
                category === c
                  ? "bg-orange-500 text-white shadow-sm"
                  : "bg-white text-slate-500 border border-slate-100"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Store list */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold text-slate-900">
              {category === "Semua" ? "Semua Toko" : category}
            </h2>
            <span className="text-[10px] text-slate-400">{filtered.length} toko</span>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-6 text-center text-xs text-slate-400">
              Toko tidak ditemukan. Coba kata kunci lain.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((m, i) => {
                const dist = m.lat && m.lng ? distanceBetween(location, { lat: m.lat, lng: m.lng }) : null;
                const eta = dist ? estimateEtaMinutes(dist.distanceKm) : 15;
                const rating = (4.7 + (i % 3) * 0.1).toFixed(1);
                const promoCount = products.filter(
                  (p) => p.merchant_id === m.id && p.is_promo_active && p.promo_price
                ).length;
                return (
                  <Link
                    key={m.id}
                    href={`/customer/food/${m.id}`}
                    className="flex gap-3 bg-white rounded-3xl border border-slate-100 shadow-sm p-3"
                  >
                    <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 relative">
                      <SmartImage
                        src={m.banner_url}
                        alt={m.shop_name}
                        className="w-full h-full"
                        fallbackIcon={FallbackIcons.Store}
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-extrabold text-slate-900 truncate">{m.shop_name}</p>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 shrink-0">
                          <Star size={10} fill="currentColor" /> {rating}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">{m.category || "Kuliner"}</p>
                      <p className="text-[10px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                        <MapPin size={10} className="shrink-0" /> {m.address || "Bondowoso"}
                      </p>
                      <div className="mt-auto pt-2 flex items-center justify-between">
                        <div className="flex items-center gap-2.5 text-[10px] text-slate-500">
                          <span className="flex items-center gap-1"><Clock size={11} className="text-orange-500" /> {eta} mnt</span>
                          <span>{dist ? `${dist.distanceKm} km` : "Sekota"}</span>
                        </div>
                        {promoCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-500 text-[9px] font-bold px-2 py-0.5">
                            <Tag size={9} /> {promoCount} Promo
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {promoProducts.length > 0 && category === "Semua" && (
          <section>
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">Menu Lagi Promo</h2>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {promoProducts.map((p) => {
                const shop = merchants.find((m) => m.id === p.merchant_id);
                return (
                  <Link
                    key={p.id}
                    href={`/customer/food/${p.merchant_id}`}
                    className="w-40 shrink-0 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
                  >
                    <div className="h-24 relative">
                      <SmartImage src={p.image_url} alt={p.name} className="w-full h-full" fallbackIcon={FallbackIcons.UtensilsCrossed}>
                        <span className="absolute top-2 left-2 rounded-full bg-red-500 text-white text-[9px] font-bold px-2 py-0.5">
                          PROMO
                        </span>
                      </SmartImage>
                    </div>
                    <div className="p-2.5">
                      <p className="text-[11px] font-bold text-slate-900 truncate">{p.name}</p>
                      <p className="text-[9px] text-slate-400 truncate">{shop?.shop_name || "Toko"}</p>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="text-xs font-extrabold text-orange-600">{formatIDR(p.promo_price!)}</span>
                        <span className="text-[9px] text-slate-400 line-through">{formatIDR(p.price)}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
