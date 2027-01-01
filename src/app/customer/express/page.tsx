"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import MapPicker from "@/components/MapPicker";
import { createClient } from "@/lib/supabase/client";
import { calculateDeliveryFee, formatIDR } from "@/lib/utils";
import { MapPin, Package, Phone, User, FileText } from "lucide-react";

export default function ExpressPage() {
  const router = useRouter();
  const [pickup, setPickup] = useState<{ lat: number; lng: number } | null>(null);
  const [dest, setDest] = useState<{ lat: number; lng: number } | null>(null);
  const [pickupAddress, setPickupAddress] = useState("");
  const [destAddress, setDestAddress] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [packageDesc, setPackageDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quote = useMemo(() => {
    if (!pickup || !dest) return null;
    return calculateDeliveryFee(pickup.lat, pickup.lng, dest.lat, dest.lng);
  }, [pickup, dest]);

  const submit = async () => {
    if (!pickup || !dest) { setError("Pilih titik jemput dan titik antar."); return; }
    if (!recipientName || !recipientPhone) { setError("Isi nama dan nomor WA penerima."); return; }
    if (!packageDesc) { setError("Isi deskripsi paket."); return; }
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }

    const { data: order, error: err } = await supabase
      .from("orders")
      .insert({
        order_type: "express",
        customer_id: user.id,
        status: "pending",
        payment_method: "cod",
        payment_status: "unpaid",
        pickup_address: pickupAddress || null,
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        dest_address: destAddress || null,
        dest_lat: dest.lat,
        dest_lng: dest.lng,
        distance_km: quote?.distanceKm ?? null,
        delivery_fee: quote?.fee ?? 0,
        subtotal: 0,
        total: quote?.fee ?? 0,
        recipient_name: recipientName,
        recipient_phone: recipientPhone,
        package_desc: packageDesc,
      })
      .select("id")
      .single();

    if (err || !order) {
      setError(err?.message || "Gagal membuat order.");
      setLoading(false);
      return;
    }
    router.push(`/customer/orders/${order.id}`);
  };

  return (
    <div className="pb-28">
      <Header title="Kirim Paket" subtitle="Express sekota, tinggal gas!" back />
      <div className="p-4 space-y-4">
        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <div className="flex items-center gap-2">
            <MapPin size={18} className="text-emerald-500" />
            <h2 className="font-semibold text-sm text-slate-900">Titik Jemput</h2>
          </div>
          <MapPicker value={pickup} onChange={setPickup} height={200} label="Pilih lokasi jemput paket" />
          <input
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50"
            placeholder="Alamat jemput (patokan)"
          />
        </section>

        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <div className="flex items-center gap-2">
            <MapPin size={18} className="text-orange-500" />
            <h2 className="font-semibold text-sm text-slate-900">Titik Antar</h2>
          </div>
          <MapPicker value={dest} onChange={setDest} height={200} label="Pilih lokasi tujuan antar" />
          <input
            value={destAddress}
            onChange={(e) => setDestAddress(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50"
            placeholder="Alamat tujuan (patokan)"
          />
        </section>

        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Package size={18} className="text-orange-500" />
            <h2 className="font-semibold text-sm text-slate-900">Detail Paket & Penerima</h2>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Nama penerima</label>
            <div className="relative">
              <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50"
                placeholder="Nama penerima"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Nomor WA penerima</label>
            <div className="relative">
              <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50"
                placeholder="08xxxxxxxxxx"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Deskripsi paket</label>
            <div className="relative">
              <FileText size={16} className="absolute left-3 top-3 text-slate-400" />
              <textarea
                value={packageDesc}
                onChange={(e) => setPackageDesc(e.target.value)}
                rows={2}
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50"
                placeholder="Contoh: Dokumen, ukuran kecil"
              />
            </div>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
          <h2 className="font-semibold text-sm text-slate-900 mb-3">Ringkasan Biaya</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Jarak (estimasi)</span>
              <span>{quote ? `${quote.distanceKm} km` : "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Ongkir</span>
              <span className="font-semibold text-slate-900">{quote ? formatIDR(quote.fee) : "Pilih titik jemput & antar"}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-400">
              <span>Metode bayar</span>
              <span className="font-medium text-slate-600">Cash (COD)</span>
            </div>
            <p className="text-[10px] text-slate-400 pt-1">Tarif: Rp5.000 (2 km pertama) + Rp2.500/km berikutnya.</p>
          </div>
        </section>

        {error && <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</div>}
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] px-4 py-3 bg-white border-t border-slate-200 z-30">
        <button
          onClick={submit}
          disabled={loading || !pickup || !dest}
          className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl py-3 text-sm disabled:opacity-50"
        >
          {loading ? "Memproses..." : `Gas Kirim • ${quote ? formatIDR(quote.fee) : "..."}`}
        </button>
      </div>
    </div>
  );
}
