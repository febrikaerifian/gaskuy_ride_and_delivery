"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, ChevronDown, Bike, UtensilsCrossed, Package, CakeSlice, Search, Star, SlidersHorizontal, ChevronRight, Clock, Tag } from "lucide-react";
import SmartImage, { FallbackIcons } from "@/components/SmartImage";
import HomeHeaderActions from "@/components/HomeHeaderActions";
import LocationPicker from "@/components/LocationPicker";
import { useActiveLocation } from "@/components/LocationContext";
import { formatIDR } from "@/lib/utils";
import { distanceBetween, estimateEtaMinutes } from "@/lib/gaskuy";
import type { Banner, Merchant, Product } from "@/lib/types";

const services = [
  { name: "GasRide", href: "/customer/ride", icon: Bike, color: "text-orange-600", bg: "bg-orange-50", sub: "Antar jemput cepat" },
  { name: "GasFood", href: "/customer/food", icon: UtensilsCrossed, color: "text-green-600", bg: "bg-green-50", sub: "Makanan favorit" },
  { name: "GasSend", href: "/customer/send", icon: Package, color: "text-amber-600", bg: "bg-amber-50", sub: "Kirim paket aman" },
  { name: "GasCake", href: "/customer/food?category=Toko+Kue", icon: CakeSlice, color: "text-rose-500", bg: "bg-rose-50", sub: "Kue & roti manis" },
] as const;

const STEPS = [
  { title: "Pilih Layanan", desc: "Tentukan Ride, Food, Send, atau Cake", icon: Search },
  { title: "Konfirmasi Pesanan", desc: "Cek rute, ongkir, dan bayar", icon: SlidersHorizontal },
  { title: "Driver Meluncur", desc: "Lacak driver real-time sampai tujuan", icon: Bike },
];

export default function HomeClient({
  name, banners, merchants, promoProducts,
}: {
  name: string;
  banners: Banner[];
  merchants: Merchant[];
  promoProducts: (Product & { shop_name?: string | null })[];
  userId: string;
}) {
  const { location, setLocation } = useActiveLocation();
  const [showPicker, setShowPicker] = useState(false);
  const banner = banners[0];

  return (
    <div className="pb-4">
      <header className="relative overflow-hidden bg-brand-gradient rounded-b-[34px] px-5 pt-6 pb-20">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -left-8 top-16 h-28 w-28 rounded-full bg-emerald-300/15" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-white/25 border-2 border-white/50 flex items-center justify-center text-white font-extrabold text-lg shrink-0">
              {(name || "G").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-white font-extrabold text-lg leading-tight truncate">Halo, {name.split(" ")[0] || "Sobat"}!</p>
              <p className="text-orange-100 text-xs">Mau kemana hari ini?</p>
            </div>
          </div>
          <HomeHeaderActions />
        </div>
        <div className="mt-5 h-14" />
      </header>

      <div className="px-4 -mt-10 relative z-10">
        <div className="bg-white rounded-3xl shadow-lg border border-orange-100 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center shrink-0 mt-0.5"><MapPin size={16} /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-orange-500 uppercase tracking-wide">Lokasi Kamu Saat Ini</p>
                <button onClick={() => setShowPicker((v) => !v)} className="flex items-center gap-1 text-sm font-bold text-slate-900 truncate max-w-full">
                  <span className="truncate">{location.name}</span>
                  <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${showPicker ? "rotate-180" : ""}`} />
                </button>
                <p className="text-[10px] text-slate-400 truncate">Bondowoso, Jawa Timur</p>
              </div>
            </div>
            <button onClick={() => setShowPicker((v) => !v)} className="shrink-0 bg-orange-500 text-white text-[11px] font-bold px-4 py-2 rounded-full shadow-sm">Ubah</button>
          </div>
          {showPicker && (
            <div className="border-t border-slate-100 pt-3 space-y-2 animate-fade-in">
              <LocationPicker
                label="Cari / pilih lokasi aktif"
                color="orange"
                value={{ lat: location.lat, lng: location.lng, name: location.name, address: location.name }}
                onChange={(p) => { setLocation({ name: p.name || p.address || "Lokasi terpilih", lat: p.lat, lng: p.lng }); setShowPicker(false); }}
                placeholder="Cari jalan, kecamatan, patokan..."
              />
              <p className="text-[10px] text-slate-400">Lokasi ini dipakai sebagai acuan default jemput/tujuan.</p>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 mt-5 space-y-6">
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold text-slate-900">Mau pakai layanan apa?</h2>
            <Link href="/customer/food" className="text-[11px] font-semibold text-orange-600">Lihat semua</Link>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <Link key={s.name} href={s.href} className="bg-white rounded-2xl p-2.5 shadow-sm border border-slate-100 flex flex-col items-center text-center hover:shadow-md transition-shadow">
                  <div className={`w-12 h-12 rounded-2xl ${s.bg} ${s.color} flex items-center justify-center mb-2`}><Icon size={24} strokeWidth={2} /></div>
                  <p className="text-[11px] font-bold text-slate-900 leading-tight">{s.name}</p>
                  <p className="text-[8px] text-slate-400 leading-tight mt-0.5">{s.sub}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <div className="relative rounded-3xl overflow-hidden bg-promo-gradient p-5 shadow-sm text-white min-h-[140px] flex items-center justify-between gap-3">
            <div className="absolute -right-10 -bottom-12 h-40 w-40 rounded-full bg-white/10" />
            <div className="absolute right-16 -top-10 h-28 w-28 rounded-full bg-emerald-300/20" />
            {banner && <div className="absolute inset-0 opacity-20 pointer-events-none"><SmartImage src={banner.image_url} alt={banner.title || "Promo"} className="w-full h-full" tone="orange" /></div>}
            <div className="relative flex-1 min-w-0">
              <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider bg-white/25 rounded-full px-2.5 py-1 mb-2"><Tag size={10} /> Promo Spesial</span>
              <h2 className="text-base font-extrabold leading-snug drop-shadow-sm">{banner?.title || "Ongkir Mulai Rp5.000 Sekota, Tinggal Gas!"}</h2>
              <p className="text-[11px] text-white/90 mt-1.5">Order sekarang & nikmati promonya</p>
            </div>
            <div className="relative w-20 h-20 rounded-3xl bg-white/20 backdrop-blur-sm border border-white/40 flex flex-col items-center justify-center shrink-0 -rotate-6 shadow-md">
              <Tag size={22} /><span className="text-lg font-black leading-none mt-0.5">50%</span><span className="text-[8px] font-bold uppercase">OFF</span>
            </div>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Toko & Kuliner Populer</h2>
              <p className="text-[10px] text-slate-400">Pilihan terbaik di sekitar kamu</p>
            </div>
            <Link href="/customer/food" className="flex items-center gap-0.5 text-[11px] font-bold text-orange-600">Lihat Semua <ChevronRight size={14} /></Link>
          </div>
          {merchants.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-5 text-center text-xs text-slate-400">Belum ada toko terdaftar.</div>
          ) : (
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
              {merchants.map((m, i) => {
                const dist = m.lat && m.lng ? distanceBetween(location, { lat: m.lat, lng: m.lng }) : null;
                const eta = dist ? estimateEtaMinutes(dist.distanceKm) : 15;
                const rating = (4.7 + (i % 3) * 0.1).toFixed(1);
                const promo = promoProducts.find((p) => p.merchant_id === m.id && p.is_promo_active && p.promo_price);
                return (
                  <Link key={m.id} href={`/customer/food/${m.id}`} className="w-[210px] shrink-0 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="h-28 w-full relative">
                      <SmartImage src={m.banner_url} alt={m.shop_name} className="w-full h-full" fallbackIcon={FallbackIcons.Store}>
                        {promo && <span className="absolute top-2 right-2 rounded-full bg-red-500 text-white text-[9px] font-bold px-2 py-0.5 shadow-sm">PROMO</span>}
                      </SmartImage>
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-green-600 text-white text-[9px] font-bold px-2 py-0.5 shadow-sm"><Star size={10} fill="currentColor" /> {rating}</span>
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-bold text-slate-900 truncate">{m.shop_name}</p>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{m.category || "Kuliner"}</p>
                      <div className="flex items-center gap-2.5 mt-2 text-[10px] text-slate-500">
                        <span className="flex items-center gap-1"><Clock size={11} className="text-orange-500" /> {eta} mnt</span>
                        <span className="flex items-center gap-1"><MapPin size={11} className="text-emerald-600" /> {dist ? `${dist.distanceKm.toFixed(1)} km` : "Sekota"}</span>
                      </div>
                      {promo?.promo_price && <p className="mt-2 text-[10px] font-bold text-orange-600">Mulai {formatIDR(promo.promo_price)}</p>}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="pb-2">
          <h2 className="text-sm font-extrabold text-slate-900 mb-3">Cara Kerja GasKuy</h2>
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-4">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-brand-gradient text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm">{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900">{step.title}</p>
                    <p className="text-[10px] text-slate-500">{step.desc}</p>
                  </div>
                  <Icon size={16} className="text-orange-300 shrink-0" />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
