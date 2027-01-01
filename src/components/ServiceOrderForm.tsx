"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Navigation, ArrowUpDown, Clock, Wallet, Banknote, QrCode, Package, User, Phone, StickyNote } from "lucide-react";
import RideMap from "./RideMapPicker";
import LocationPicker from "./LocationPicker";
import { useActiveLocation } from "./LocationContext";
import { createServiceOrder } from "@/lib/gaskuy";
import { fetchRoute, reverseGeocode, type GeoPoint, type RouteQuote } from "@/lib/routing";
import { formatIDR } from "@/lib/utils";

export default function ServiceOrderForm({ service }: { service: "ride" | "send" }) {
  const router = useRouter();
  const { location } = useActiveLocation();
  const isRide = service === "ride";

  const [pickup, setPickup] = useState<GeoPoint | null>({ lat: location.lat, lng: location.lng, name: location.name, address: location.name });
  const [dest, setDest] = useState<GeoPoint | null>(null);
  const [active, setActive] = useState<"pickup" | "dest">("dest");
  const [route, setRoute] = useState<RouteQuote | null>(null);
  const [routing, setRouting] = useState(false);
  const [note, setNote] = useState("");
  const [payment, setPayment] = useState<"cash" | "qris">("cash");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [packageDesc, setPackageDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!pickup || !dest) { setRoute(null); return; }
    const ctrl = new AbortController();
    setRouting(true);
    fetchRoute(pickup, dest, ctrl.signal).then((r) => { setRoute(r); setRouting(false); });
    return () => ctrl.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup?.lat, pickup?.lng, dest?.lat, dest?.lng]);

  const onMapSelect = async (field: "pickup" | "dest", point: { lat: number; lng: number }) => {
    const name = await reverseGeocode(point.lat, point.lng);
    const p = { ...point, name, address: name };
    if (field === "pickup") setPickup(p); else setDest(p);
    setActive(field === "pickup" ? "dest" : "pickup");
  };

  const swap = () => { const a = pickup; setPickup(dest); setDest(a); };

  const submit = async () => {
    if (submittingRef.current || loading) return;
    setError(null);
    if (!pickup || !dest) { setError("Tentukan titik jemput dan titik tujuan."); return; }
    if (!isRide && (!recipientName || !recipientPhone || !packageDesc)) { setError("Lengkapi nama penerima, nomor WA, dan deskripsi paket."); return; }
    submittingRef.current = true;
    setLoading(true);
    try {
      const permission = await Notification.requestPermission().catch(() => "denied");
      void permission;
    } catch {}
    const supabase = (await import("@/lib/supabase/client")).createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }
    const res = await createServiceOrder({
      service,
      customerId: user.id,
      pickup: { ...pickup, address: pickup.name },
      dest: { ...dest, address: dest.name },
      notes: note || undefined,
      paymentMethod: payment,
      recipientName: isRide ? undefined : recipientName,
      recipientPhone: isRide ? undefined : recipientPhone,
      packageDesc: isRide ? undefined : packageDesc,
      distanceKm: route?.distanceKm,
      deliveryFee: route?.fee,
    });
    if (res.error || !res.id) { setError(res.error || "Gagal membuat pesanan. Coba lagi."); setLoading(false); submittingRef.current = false; return; }
    router.replace(`/customer/orders/${res.id}`);
  };

  const title = isRide ? "GasRide" : "GasSend";
  const cta = isRide ? "Pesan GasRide Sekarang" : "Pesan GasSend Sekarang";

  return (
    <div className="pb-8">
      <header className="relative bg-brand-gradient rounded-b-[30px] px-4 pt-4 pb-5">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => router.back()} className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center"><ArrowLeft size={19} /></button>
          <div>
            <h1 className="text-base font-extrabold text-white">{title}</h1>
            <p className="text-[11px] text-orange-100">{isRide ? "Ojek penumpang sekota" : "Kurir paket express sekota"}</p>
          </div>
        </div>
        <div className="rounded-2xl overflow-hidden border-2 border-white/70 shadow-md bg-white">
          <RideMap pickup={pickup} dest={dest} active={active} routeGeometry={route?.geometry} onSelect={onMapSelect} height={250} />
        </div>
        <p className="text-[10px] text-white/90 text-center mt-2">Ketuk peta untuk menempatkan titik {active === "pickup" ? "jemput" : "tujuan"} • Pin bisa digeser</p>
      </header>

      <div className="px-4 -mt-2 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3 relative">
          <div className={`rounded-2xl p-3 ${active === "pickup" ? "bg-emerald-50/70 ring-2 ring-emerald-400" : "bg-slate-50"}`}>
            <LocationPicker label="Titik Jemput" color="green" value={pickup} onChange={(p) => { setPickup(p); setActive("dest"); }} onPickFromMap={() => setActive("pickup")} placeholder="Cari titik jemput..." />
          </div>
          <button type="button" onClick={swap} className="absolute right-6 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-500" aria-label="Tukar titik">
            <ArrowUpDown size={15} />
          </button>
          <div className={`rounded-2xl p-3 ${active === "dest" ? "bg-orange-50/70 ring-2 ring-orange-400" : "bg-slate-50"}`}>
            <LocationPicker label="Titik Tujuan" color="orange" value={dest} onChange={(p) => { setDest(p); setActive("pickup"); }} onPickFromMap={() => setActive("dest")} placeholder="Cari tujuan..." />
          </div>
        </div>

        {!isRide && (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3">
            <p className="text-sm font-extrabold text-slate-900">Detail Paket & Penerima</p>
            <div className="flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-100 px-3"><User size={16} className="text-slate-400" /><input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Nama penerima" className="w-full bg-transparent py-3 text-xs focus:outline-none" /></div>
            <div className="flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-100 px-3"><Phone size={16} className="text-slate-400" /><input value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} placeholder="Nomor WA penerima" className="w-full bg-transparent py-3 text-xs focus:outline-none" /></div>
            <div className="flex items-start gap-2 rounded-2xl bg-slate-50 border border-slate-100 px-3"><Package size={16} className="text-slate-400 mt-3" /><textarea value={packageDesc} onChange={(e) => setPackageDesc(e.target.value)} rows={2} placeholder="Deskripsi paket (contoh: dokumen, kue, ukuran kecil)" className="w-full bg-transparent py-3 text-xs resize-none focus:outline-none" /></div>
          </div>
        )}

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3">
          <div className="flex items-start gap-2"><StickyNote size={16} className="text-orange-500 mt-3" /><input value={note} onChange={(e) => setNote(e.target.value)} placeholder='Catatan driver (misal: "Pakai jaket merah")' className="flex-1 rounded-2xl bg-slate-50 border border-slate-100 px-3 py-3 text-xs focus:outline-none focus:border-orange-400" /></div>
          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs font-bold text-slate-900 mb-2">Estimasi Rute & Tarif {route?.source === "fallback" ? <span className="text-[10px] font-normal text-slate-400">(perkiraan)</span> : route ? <span className="text-[10px] font-normal text-emerald-600">(rute jalan)</span> : null}</p>
            <div className="flex items-center gap-4 text-[11px] text-slate-500 mb-2">
              <span className="flex items-center gap-1"><Navigation size={12} className="text-orange-500" /> {routing ? "Menghitung..." : route ? `${route.distanceKm} km` : "- km"}</span>
              <span className="flex items-center gap-1"><Clock size={12} className="text-emerald-600" /> {route ? `${route.durationMin} menit` : "-"}</span>
            </div>
            <div className="rounded-2xl bg-orange-50/70 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between"><span className="text-slate-600">2 km pertama</span><span className="font-semibold text-slate-800">{formatIDR(5000)}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Km berikutnya (Rp2.500/km)</span><span className="font-semibold text-slate-800">{route ? formatIDR(Math.max(0, route.fee - 5000)) : "-"}</span></div>
              <div className="border-t border-orange-200/70 pt-1.5 flex justify-between font-extrabold text-slate-900"><span>Total Tarif</span><span className="text-orange-600">{route ? formatIDR(route.fee) : "Pilih rute"}</span></div>
            </div>
          </div>
          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs font-bold text-slate-900 mb-2 flex items-center gap-1"><Wallet size={13} className="text-emerald-600" /> Metode Pembayaran</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setPayment("cash")} className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-3 text-xs font-bold ${payment === "cash" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 bg-slate-50 text-slate-500"}`}><Banknote size={16} /> Cash (COD)</button>
              <button type="button" onClick={() => setPayment("qris")} className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-3 text-xs font-bold ${payment === "qris" ? "border-orange-500 bg-orange-50 text-orange-600" : "border-slate-100 bg-slate-50 text-slate-500"}`}><QrCode size={16} /> QRIS</button>
            </div>
          </div>
        </div>

        {error && <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">{error}</div>}
        <button onClick={submit} disabled={loading || !route || routing} className="w-full bg-cta-gradient text-white font-extrabold rounded-2xl py-4 text-sm shadow-md disabled:opacity-50">
          {loading ? "Memproses pesanan..." : `${cta} • ${route ? formatIDR(route.fee) : ""}`}
        </button>
      </div>
    </div>
  );
}
