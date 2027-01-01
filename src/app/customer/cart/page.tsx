"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Minus, Trash2, ShoppingCart, Tag, Banknote, QrCode, MapPin, Store, Clock, Navigation } from "lucide-react";
import SmartImage, { FallbackIcons } from "@/components/SmartImage";
import { useCart } from "@/components/CartContext";
import { useActiveLocation } from "@/components/LocationContext";
import { createClient } from "@/lib/supabase/client";
import { createServiceOrder, PROMO_CODES } from "@/lib/gaskuy";
import { fetchRoute, type GeoPoint, type RouteQuote } from "@/lib/routing";
import { formatIDR } from "@/lib/utils";
import LocationPicker from "@/components/LocationPicker";
import type { Merchant } from "@/lib/types";

export default function CartPage() {
  const router = useRouter();
  const { items, setQty, clear, subtotal, merchantId, merchantName, hydrated } = useCart();
  const { location, setLocation } = useActiveLocation();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [dest, setDest] = useState<GeoPoint>({ lat: location.lat, lng: location.lng, name: location.name, address: location.name });
  const [route, setRoute] = useState<RouteQuote | null>(null);
  const [routing, setRouting] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discount: number } | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [payment, setPayment] = useState<"cash" | "qris">("cash");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!merchantId) { setMerchant(null); return; }
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("merchants").select("*").eq("id", merchantId).maybeSingle();
      setMerchant((data as Merchant) || null);
    })();
  }, [merchantId]);

  useEffect(() => { setDest({ lat: location.lat, lng: location.lng, name: location.name, address: location.name }); }, [location.lat, location.lng, location.name]);

  useEffect(() => {
    const pickup = merchant?.lat && merchant?.lng ? { lat: merchant.lat, lng: merchant.lng, name: merchant.shop_name } : null;
    if (!pickup || !dest) return;
    const ctrl = new AbortController();
    setRouting(true);
    fetchRoute(pickup, dest, ctrl.signal).then((r) => { setRoute(r); setRouting(false); });
    return () => ctrl.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merchant?.lat, merchant?.lng, merchant?.shop_name, dest.lat, dest.lng]);

  const deliveryFee = route?.fee ?? 5000;
  const discount = promo?.discount || 0;
  const total = Math.max(0, subtotal - discount) + deliveryFee;

  const applyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const found = PROMO_CODES[code];
    if (!found) { setPromo(null); setPromoMsg("Kode promo tidak ditemukan."); return; }
    if (subtotal < found.min) { setPromo(null); setPromoMsg(`Minimal belanja ${formatIDR(found.min)} untuk kode ini.`); return; }
    const amount = Math.round((subtotal * found.percent) / 100 / 500) * 500;
    setPromo({ code, discount: amount });
    setPromoMsg(`${found.label} berhasil dipakai!`);
  };

  const checkout = async () => {
    if (submittingRef.current || loading) return; // prevent double submit
    if (items.length === 0) { setError("Keranjang kosong. Pilih menu dulu ya."); return; }
    submittingRef.current = true;
    setLoading(true);
    setError(null);
    try { await Notification.requestPermission().catch(() => "denied"); } catch {}
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }
    const snapshot = [...items];
    const pickup = { lat: merchant?.lat ?? dest.lat, lng: merchant?.lng ?? dest.lng, name: merchant?.shop_name || merchantName || "Toko", address: merchant?.address || merchantName || "Toko" };
    const res = await createServiceOrder({
      service: "food",
      customerId: user.id,
      merchantId: merchantId,
      pickup,
      dest: { lat: dest.lat, lng: dest.lng, name: dest.name, address: dest.address || dest.name },
      paymentMethod: payment,
      subtotal,
      promoCode: promo?.code,
      discount,
      items: snapshot.map((i) => ({ product_id: i.product_id, name: i.name, price: i.price, quantity: i.qty })),
      distanceKm: route?.distanceKm,
      deliveryFee: route?.fee,
    });
    if (res.error || !res.id) { setError(res.error || "Gagal membuat pesanan."); setLoading(false); submittingRef.current = false; return; }
    clear();
    router.replace(`/customer/orders/${res.id}`);
  };

  return (
    <div className="pb-6">
      <header className="bg-brand-gradient rounded-b-[30px] px-4 pt-4 pb-6 flex items-center gap-3">
        <Link href="/customer/food" className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center"><ArrowLeft size={19} /></Link>
        <div>
          <h1 className="text-base font-extrabold text-white">Keranjang Saya</h1>
          <p className="text-[11px] text-orange-100">{items.length} produk • {merchantName || "GasFood"}</p>
        </div>
      </header>

      <div className="px-4 -mt-2 space-y-4">
        {!hydrated ? (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 text-center text-sm text-slate-500">Memuat keranjang...</div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 text-orange-400 flex items-center justify-center mx-auto"><ShoppingCart size={30} /></div>
            <p className="text-sm font-bold text-slate-900">Keranjang masih kosong</p>
            <p className="text-xs text-slate-500">Yuk pilih menu favorit di GasFood & GasCake!</p>
            <Link href="/customer/food" className="inline-block bg-orange-500 text-white font-bold rounded-2xl px-5 py-3 text-xs">Jelajahi Toko</Link>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900"><Store size={15} className="text-orange-500" /> {merchantName || "Toko"}</div>
              {items.map((it) => (
                <div key={it.product_id} className="flex gap-3 border-t border-slate-100 pt-3 first:border-0 first:pt-0">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0">
                    <SmartImage src={it.image_url} alt={it.name} className="w-full h-full" fallbackIcon={FallbackIcons.UtensilsCrossed} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{it.name}</p>
                    <p className="text-[11px] font-bold text-orange-600 mt-0.5">{formatIDR(it.price)}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2">
                        <button onClick={() => setQty(it.product_id, it.qty - 1)} className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">{it.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}</button>
                        <span className="text-xs font-extrabold w-4 text-center">{it.qty}</span>
                        <button onClick={() => setQty(it.product_id, it.qty + 1)} className="w-7 h-7 rounded-lg bg-orange-500 text-white flex items-center justify-center"><Plus size={13} /></button>
                      </div>
                      <span className="text-xs font-extrabold text-slate-900">{formatIDR(it.price * it.qty)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5"><MapPin size={14} className="text-emerald-600" /> Lokasi Pengantaran</p>
              <LocationPicker
                label="Antar ke"
                color="green"
                value={dest}
                onChange={(p) => { setDest(p); setLocation({ name: p.name || p.address || "Lokasi terpilih", lat: p.lat, lng: p.lng }); }}
                placeholder="Cari alamat tujuan..."
              />
              <div className="flex items-center gap-4 text-[11px] text-slate-500">
                <span className="flex items-center gap-1"><Navigation size={12} className="text-orange-500" /> {routing ? "Hitung rute..." : route ? `${route.distanceKm} km` : "-"}</span>
                <span className="flex items-center gap-1"><Clock size={12} className="text-emerald-600" /> {route ? `${route.durationMin} menit` : "-"}</span>
                {route?.source === "osrm" && <span className="text-[10px] text-emerald-600 font-semibold">Rute jalan</span>}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5"><Tag size={14} className="text-orange-500" /> Kode Promo</p>
              <div className="flex gap-2">
                <input value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="Masukkan kode (GASKUY10)" className="flex-1 rounded-2xl bg-slate-50 border border-slate-100 px-3 py-2.5 text-xs uppercase focus:outline-none focus:border-orange-400" />
                <button onClick={applyPromo} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 rounded-2xl">PAKAI</button>
              </div>
              {promoMsg && <p className={`text-[10px] ${promo ? "text-emerald-600" : "text-red-500"}`}>{promoMsg}</p>}
            </div>

            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3">
              <p className="text-xs font-extrabold text-slate-900">Rincian Pembayaran</p>
              <Row label="Subtotal" value={formatIDR(subtotal)} />
              {discount > 0 && <Row label={`Diskon ${promo?.code}`} value={`-${formatIDR(discount)}`} accent="green" />}
              <Row label={`Ongkir (${route ? `${route.distanceKm} km` : "..."})`} value={formatIDR(deliveryFee)} />
              <div className="border-t border-slate-100 pt-2 flex justify-between text-sm font-extrabold"><span>Total</span><span className="text-orange-600">{formatIDR(total)}</span></div>
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-extrabold text-slate-900 mb-2">Metode Pembayaran</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setPayment("cash")} className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-2.5 text-xs font-bold ${payment === "cash" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-100 bg-slate-50 text-slate-500"}`}><Banknote size={15} /> Cash</button>
                  <button type="button" onClick={() => setPayment("qris")} className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-2.5 text-xs font-bold ${payment === "qris" ? "border-orange-500 bg-orange-50 text-orange-600" : "border-slate-100 bg-slate-50 text-slate-500"}`}><QrCode size={15} /> QRIS</button>
                </div>
              </div>
            </div>

            {error && <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">{error}</div>}
            <button onClick={checkout} disabled={loading || routing} className="w-full bg-cta-gradient text-white font-extrabold rounded-2xl py-4 text-sm shadow-md disabled:opacity-60">
              {loading ? "Memproses..." : `Pesan Sekarang • ${formatIDR(total)}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: "green" }) {
  return <div className="flex justify-between text-xs"><span className="text-slate-500">{label}</span><span className={`font-semibold ${accent === "green" ? "text-emerald-600" : "text-slate-800"}`}>{value}</span></div>;
}
