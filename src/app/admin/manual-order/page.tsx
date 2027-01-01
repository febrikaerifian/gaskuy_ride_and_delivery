"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import RideMap from "@/components/RideMapPicker";
import { createClient } from "@/lib/supabase/client";
import { createServiceOrder, distanceBetween, POPULAR_POINTS } from "@/lib/gaskuy";
import { formatIDR } from "@/lib/utils";
import type { Merchant } from "@/lib/types";

export default function AdminManualOrderPage() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [service, setService] = useState<"ride" | "food" | "send">("ride");
  const [merchantId, setMerchantId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [pickup, setPickup] = useState<{ lat: number; lng: number; name?: string } | null>({
    lat: POPULAR_POINTS[0].lat, lng: POPULAR_POINTS[0].lng, name: POPULAR_POINTS[0].name,
  });
  const [dest, setDest] = useState<{ lat: number; lng: number; name?: string } | null>(null);
  const [active, setActive] = useState<"pickup" | "dest">("dest");
  const [itemDesc, setItemDesc] = useState("");
  const [subtotal, setSubtotal] = useState("");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState<"cash" | "qris">("cash");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("merchants").select("*").order("shop_name");
      setMerchants((data as Merchant[]) || []);
    })();
  }, []);

  const selectedMerchant = merchants.find((m) => m.id === merchantId);
  useEffect(() => {
    if (service === "food" && selectedMerchant?.lat && selectedMerchant?.lng) {
      setPickup({ lat: selectedMerchant.lat, lng: selectedMerchant.lng, name: selectedMerchant.shop_name });
    }
  }, [service, selectedMerchant]);

  const quote = pickup && dest ? distanceBetween(pickup, dest) : null;
  const total = (Number(subtotal) || 0) + (quote?.fee || 0);

  const submit = async () => {
    setErr(null); setMsg(null);
    if (!pickup || !dest) { setErr("Pilih titik jemput dan tujuan."); return; }
    if (service === "food" && !merchantId) { setErr("Pilih merchant untuk order makanan."); return; }
    setSaving(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setErr("Sesi habis."); setSaving(false); return; }

    const res = await createServiceOrder({
      service,
      customerId: user.id,
      merchantId: service === "food" ? merchantId : null,
      pickup: { ...pickup, address: pickup.name },
      dest: { ...dest, address: dest.name },
      notes: `[Manual Admin] ${customerName ? "Customer: " + customerName : ""} ${customerPhone ? "(" + customerPhone + ")" : ""} ${itemDesc ? "Item: " + itemDesc : ""} ${notes}`.trim(),
      paymentMethod: payment,
      subtotal: service === "food" ? Number(subtotal) || 0 : undefined,
      recipientName: service === "send" ? customerName || undefined : undefined,
      recipientPhone: service === "send" ? customerPhone || undefined : undefined,
      packageDesc: service === "send" ? itemDesc || undefined : undefined,
    });

    if (res.error) setErr(res.error);
    else { setMsg("Order manual berhasil dibuat!"); setItemDesc(""); setSubtotal(""); setNotes(""); }
    setSaving(false);
  };

  return (
    <div>
      <Header title="Order Manual" subtitle="Input order dari WhatsApp" back />
      <div className="p-4 space-y-4 pb-8">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <p className="text-sm font-semibold text-slate-900">Jenis Layanan</p>
          <div className="grid grid-cols-3 gap-2">
            {(["ride", "food", "send"] as const).map((t) => (
              <button key={t} onClick={() => setService(t)} className={`py-2.5 rounded-xl text-xs font-bold border-2 ${service === t ? "bg-orange-500 text-white border-orange-500" : "bg-white text-slate-600 border-slate-100"}`}>
                {t === "ride" ? "GasRide" : t === "food" ? "GasFood" : "GasSend"}
              </button>
            ))}
          </div>
          {service === "food" && (
            <select value={merchantId} onChange={(e) => setMerchantId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white">
              <option value="">Pilih merchant...</option>
              {merchants.map((m) => <option key={m.id} value={m.id}>{m.shop_name}</option>)}
            </select>
          )}
          <div className="grid grid-cols-2 gap-3">
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="Nama customer" />
            <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="No. WA" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-1">
          <div className="flex gap-2 mb-2">
            <button onClick={() => setActive("pickup")} className={`flex-1 rounded-xl py-2 text-xs font-bold ${active === "pickup" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"}`}>Titik Jemput</button>
            <button onClick={() => setActive("dest")} className={`flex-1 rounded-xl py-2 text-xs font-bold ${active === "dest" ? "bg-orange-500 text-white" : "bg-slate-100 text-slate-500"}`}>Titik Tujuan</button>
          </div>
          <RideMap pickup={pickup} dest={dest} active={active} onSelect={(f, p) => {
            const name = "Titik dari peta";
            if (f === "pickup") setPickup({ ...p, name });
            else setDest({ ...p, name });
            setActive(f === "pickup" ? "dest" : "pickup");
          }} height={200} />
          <p className="text-[10px] text-slate-400">Ketuk peta untuk menempatkan titik {active === "pickup" ? "jemput" : "tujuan"}.</p>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1">
            {POPULAR_POINTS.map((p) => (
              <button key={p.name} onClick={() => {
                const v = { lat: p.lat, lng: p.lng, name: p.name };
                if (active === "pickup") { setPickup(v); setActive("dest"); }
                else { setDest(v); setActive("pickup"); }
              }} className="shrink-0 rounded-full border border-slate-200 px-3 py-1.5 text-[10px] font-semibold text-slate-600">
                + {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <input value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder={service === "food" ? "Nama menu / item" : "Deskripsi paket / tujuan"} />
          {service === "food" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Subtotal (Rp)</label>
                <input type="number" value={subtotal} onChange={(e) => setSubtotal(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tarif (auto)</label>
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">{quote ? formatIDR(quote.fee) : "-"}</div>
              </div>
            </div>
          )}
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" rows={2} placeholder="Catatan tambahan" />
          <div className="flex gap-2">
            {(["cash", "qris"] as const).map((p) => (
              <button key={p} onClick={() => setPayment(p)} className={`flex-1 rounded-xl border-2 py-2 text-xs font-bold ${payment === p ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-500"}`}>
                {p === "cash" ? "Cash" : "QRIS"}
              </button>
            ))}
          </div>
          <div className="flex justify-between text-sm font-semibold border-t border-slate-100 pt-2">
            <span>Total</span><span className="text-orange-500">{formatIDR(total)}</span>
          </div>
        </div>

        {err && <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{err}</div>}
        {msg && <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">{msg}</div>}

        <button onClick={submit} disabled={saving} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl py-3 text-sm disabled:opacity-60">
          {saving ? "Menyimpan..." : "Buat Order Manual"}
        </button>
      </div>
    </div>
  );
}
