"use client";

import { useEffect, useState } from "react";
import { fetchRoute, haversineKm } from "@/lib/routing";
import Link from "next/link";
import {
  Bike,
  Check,
  Clock,
  MapPin,
  Navigation,
  Phone,
  Package,
  UtensilsCrossed,
  Banknote,
  QrCode,
  ChevronRight,
} from "lucide-react";
import MapTracker from "@/components/MapTracker";
import SmartImage, { FallbackIcons } from "@/components/SmartImage";
import { createClient } from "@/lib/supabase/client";
import { driverPlate, estimateEtaLabel, estimateEtaMinutes, serviceLabel } from "@/lib/gaskuy";
import { formatIDR, waLink } from "@/lib/utils";
import type { Order, OrderMeta } from "@/lib/types";

const STEPS: Record<string, string[]> = {
  ride: ["Mencari Driver", "Driver Menuju Jemput", "Dalam Perjalanan", "Sampai Tujuan"],
  food: ["Dikonfirmasi", "Disiapkan / Dijemput", "Diantar Driver", "Selesai"],
  send: ["Dikonfirmasi", "Disiapkan / Dijemput", "Diantar Driver", "Selesai"],
};

function stepIndex(status: string): number {
  switch (status) {
    case "pending": return 0;
    case "accepted": return 1;
    case "picking_up": return 1;
    case "delivering": return 2;
    case "completed": return 3;
    default: return -1;
  }
}

export default function OrderTracker({
  initialOrder,
  initialPickupAddress,
  initialMeta,
  initialDriver,
  merchantName,
  itemLines,
}: {
  initialOrder: Order;
  initialPickupAddress: string;
  initialMeta: OrderMeta;
  initialDriver: { id: string; full_name: string | null; phone: string | null } | null;
  merchantName: string | null;
  itemLines: { name: string; price: number; quantity: number; subtotal: number }[];
}) {
  const [order, setOrder] = useState(initialOrder);
  const [meta] = useState(initialMeta);
  const [driver, setDriver] = useState(initialDriver);
  const [pickupAddress] = useState(initialPickupAddress);
  const [routeGeometry, setRouteGeometry] = useState<[number, number][]>([]);
  const [routeMin, setRouteMin] = useState<number | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`track-${order.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "gaskuy", table: "orders", filter: `id=eq.${order.id}` },
        async (payload) => {
          const next = payload.new as Order;
          setOrder((prev) => ({ ...prev, ...next }));
          if (next.driver_id && next.driver_id !== driver?.id) {
            const { data } = await supabase
              .from("profiles")
              .select("id, full_name, phone")
              .eq("id", next.driver_id)
              .single();
            if (data) setDriver(data as { id: string; full_name: string | null; phone: string | null });
          }
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id]);

  const service = meta.service || "food";
  const steps = STEPS[service] || STEPS.food;
  const current = stepIndex(order.status);
  const distanceKm =
    meta.distanceKm ||
    (order.pickup_lat && order.pickup_lng && order.dest_lat && order.dest_lng
      ? (Math.hypot(order.dest_lat - order.pickup_lat, order.dest_lng - order.pickup_lng) * 111 * 1.3)
      : 2);
  const isDone = order.status === "completed";
  const isCancelled = order.status === "cancelled";

  const pickup = order.pickup_lat && order.pickup_lng ? { lat: order.pickup_lat, lng: order.pickup_lng, label: pickupAddress || "Jemput" } : null;
  const dest = order.dest_lat && order.dest_lng ? { lat: order.dest_lat, lng: order.dest_lng, label: meta.destAddress || "Tujuan" } : null;
  const driverPos = order.driver_lat && order.driver_lng ? { lat: order.driver_lat, lng: order.driver_lng, label: "Driver" } : null;
  const baseEta = routeMin ?? estimateEtaMinutes(distanceKm);
  const remainingKm = driverPos && dest ? haversineKm(driverPos, dest) * 1.3 : distanceKm;
  const ratio = remainingKm / Math.max(distanceKm, 0.2);
  const eta = order.status === "delivering" || order.status === "picking_up"
    ? Math.max(1, Math.round(baseEta * Math.min(1, ratio)))
    : baseEta;
  const etaText = isDone ? "Selesai" : isCancelled ? "Dibatalkan" : eta <= 5 ? `~${eta} menit` : estimateEtaLabel(eta);

  useEffect(() => {
    if (!pickup || !dest) return;
    const ctrl = new AbortController();
    fetchRoute(pickup, dest, ctrl.signal).then((r) => {
      setRouteGeometry(r.geometry);
      setRouteMin(r.durationMin);
    });
    return () => ctrl.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup?.lat, pickup?.lng, dest?.lat, dest?.lng]);

  const subtotal = meta.subtotal ?? itemLines.reduce((s, i) => s + i.subtotal, 0);
  const discount = meta.discount ?? 0;
  const total = meta.total ?? Math.max(0, subtotal - discount) + (order.delivery_fee || 0);
  const plate = driver ? driverPlate(driver.id) : "AB 0000 GK";

  return (
    <div>
      {/* Map top area */}
      <div className="relative bg-brand-gradient rounded-b-[32px] px-4 pt-2 pb-12">
        <div className="rounded-3xl overflow-hidden border-2 border-white/70 shadow-lg bg-white">
          <MapTracker pickup={pickup} dest={dest} driver={driverPos} routeGeometry={routeGeometry} height={250} />
        </div>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-3 bg-white/95 rounded-full px-4 py-1.5 shadow-sm text-[10px] font-semibold text-slate-600 whitespace-nowrap">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> Jemput</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" /> Tujuan</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-400 border border-white inline-block" /> Driver</span>
        </div>
      </div>

      {/* Bottom sheet */}
      <div className="relative -mt-6 bg-[#F8FAFC] rounded-t-[30px] px-4 pt-5 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] text-slate-400 font-medium">Nomor Order</p>
              <p className="text-base font-extrabold text-slate-900">#{order.id.slice(0, 8).toUpperCase()}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 text-orange-600 text-[10px] font-extrabold px-2.5 py-1">
                {service === "ride" ? <Bike size={12} /> : service === "food" ? <UtensilsCrossed size={12} /> : <Package size={12} />}
                {serviceLabel(service)}
              </span>
              <span className={`inline-flex items-center gap-1 rounded-full text-[10px] font-bold px-2.5 py-1 ${isDone ? "bg-emerald-50 text-emerald-700" : isCancelled ? "bg-red-50 text-red-600" : "bg-emerald-600 text-white"}`}>
                <Clock size={11} />
                {isDone ? "Selesai" : isCancelled ? "Dibatalkan" : `Estimasi ${etaText}`}
              </span>
            </div>
          </div>

          {!isCancelled && (
            <div className="mt-5">
              <div className="flex items-start justify-between">
                {steps.map((label, i) => {
                  const done = i < current;
                  const active = i === current;
                  return (
                    <div key={label} className="flex-1 relative flex flex-col items-center text-center">
                      {i < steps.length - 1 && (
                        <div className={`absolute top-3 left-1/2 w-full h-[3px] ${i < current ? "bg-emerald-500" : "bg-slate-200"}`} />
                      )}
                      <div className={`relative z-10 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${done ? "bg-emerald-600 text-white" : active ? "bg-orange-500 text-white ring-4 ring-orange-100" : "bg-slate-200 text-slate-400"}`}>
                        {done ? <Check size={13} strokeWidth={3} /> : i + 1}
                      </div>
                      <p className={`text-[9px] leading-tight mt-1.5 px-0.5 ${active ? "text-orange-600 font-bold" : done ? "text-emerald-700 font-semibold" : "text-slate-400"}`}>
                        {label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {isCancelled && (
            <div className="mt-4 text-xs text-red-600 bg-red-50 rounded-2xl px-3 py-2">Pesanan ini dibatalkan.</div>
          )}
        </div>

        {/* Driver card */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
          <p className="text-xs font-extrabold text-slate-900 mb-3">Info Driver</p>
          {driver ? (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0">
                <SmartImage src={null} alt={driver.full_name || "Driver"} className="w-full h-full" fallbackIcon={FallbackIcons.Bike} tone="green" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">{driver.full_name || "Driver GasKuy"}</p>
                <p className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Bike size={12} className="text-orange-500" /> Plat: <b className="text-slate-700">{plate}</b>
                </p>
              </div>
              {driver.phone ? (
                <a
                  href={waLink(driver.phone, `Halo kak ${driver.full_name || "Driver"}, saya pemesan ${serviceLabel(service)} #${order.id.slice(0, 8)}.`)}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-[11px] font-bold px-3 py-2.5 rounded-2xl shrink-0"
                >
                  <Phone size={14} /> WhatsApp
                </a>
              ) : (
                <span className="text-[10px] text-slate-400">No. WA tidak tersedia</span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0 animate-pulse">
                <Bike size={22} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Mencari driver terdekat...</p>
                <p className="text-[10px] text-slate-500">Kami akan memberi notifikasi saat driver menerima order</p>
              </div>
            </div>
          )}
        </div>

        {/* Route & cost details */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-3">
          <p className="text-xs font-extrabold text-slate-900">Rincian Perjalanan</p>
          <div className="space-y-2">
            <div className="flex gap-2.5">
              <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0"><MapPin size={13} /></span>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400">Titik Jemput</p>
                <p className="text-xs font-semibold text-slate-800 truncate">{pickupAddress || "Titik jemput"}</p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center shrink-0"><Navigation size={13} /></span>
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400">Titik Tujuan</p>
                <p className="text-xs font-semibold text-slate-800 truncate">{meta.destAddress || "Titik tujuan"}</p>
              </div>
            </div>
          </div>

          {itemLines.length > 0 && (
            <div className="border-t border-slate-100 pt-3 space-y-1.5">
              {merchantName && <p className="text-[10px] font-bold text-orange-600">{merchantName}</p>}
              {itemLines.map((it, i) => (
                <div key={i} className="flex justify-between text-xs">
                  <span className="text-slate-600"><span className="text-slate-400">{it.quantity}x</span> {it.name}</span>
                  <span className="text-slate-800">{formatIDR(it.subtotal)}</span>
                </div>
              ))}
            </div>
          )}
          {service === "send" && (meta.packageDesc || meta.recipientName) && (
            <div className="border-t border-slate-100 pt-3 text-xs text-slate-600 space-y-1">
              <p><span className="text-slate-400">Paket:</span> {meta.packageDesc || "-"}</p>
              <p><span className="text-slate-400">Penerima:</span> {meta.recipientName || "-"} {meta.recipientPhone ? `(${meta.recipientPhone})` : ""}</p>
            </div>
          )}
          {meta.notes && <p className="text-[11px] text-slate-500 bg-slate-50 rounded-xl p-2.5"><span className="font-semibold">Catatan:</span> {meta.notes}</p>}

          <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between"><span className="text-slate-500">Jarak</span><span className="font-semibold text-slate-800">{distanceKm.toFixed(1)} km</span></div>
            {subtotal > 0 && <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span className="font-semibold text-slate-800">{formatIDR(subtotal)}</span></div>}
            {discount > 0 && <div className="flex justify-between"><span className="text-slate-500">Diskon {meta.promoCode}</span><span className="font-semibold text-emerald-600">-{formatIDR(discount)}</span></div>}
            <div className="flex justify-between"><span className="text-slate-500">Ongkir / Tarif</span><span className="font-semibold text-slate-800">{formatIDR(order.delivery_fee)}</span></div>
            <div className="flex justify-between items-center pt-1.5 border-t border-slate-100">
              <span className="font-extrabold text-slate-900">Total</span>
              <span className="text-base font-extrabold text-orange-600">{formatIDR(total)}</span>
            </div>
            <div className="flex justify-between items-center pt-1 text-[11px]">
              <span className="text-slate-400 flex items-center gap-1">
                {order.payment_method === "qris" ? <QrCode size={12} /> : <Banknote size={12} />}
                {order.payment_method === "qris" ? "QRIS" : "Cash (COD)"}
              </span>
              <span className={`font-bold ${order.payment_status === "paid" ? "text-emerald-600" : "text-amber-600"}`}>
                {order.payment_status === "paid" ? "Lunas" : "Belum dibayar"}
              </span>
            </div>
          </div>
        </div>

        <Link href="/customer/orders" className="flex items-center justify-center gap-1 text-xs font-bold text-orange-600 py-2">
          Lihat Semua Pesanan <ChevronRight size={14} />
        </Link>
      </div>
    </div>
  );
}
