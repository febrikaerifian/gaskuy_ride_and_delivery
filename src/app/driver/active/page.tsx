"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Header from "@/components/Header";
import MapTracker from "@/components/MapTracker";
import { createClient } from "@/lib/supabase/client";
import { formatIDR, waLink } from "@/lib/utils";
import { unpackOrder, serviceLabel, driverPlate } from "@/lib/gaskuy";
import { fetchRoute, haversineKm } from "@/lib/routing";
import { heartbeatPresence } from "@/lib/presence";
import { Badge } from "@/components/ui";
import { Navigation, Phone, CheckCircle2, MapPin, Bike, RefreshCw } from "lucide-react";
import type { Order } from "@/lib/types";

type CustomerInfo = { full_name: string | null; phone: string | null };

const gmaps = (lat: number | null, lng: number | null) =>
  lat && lng ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` : null;

export default function DriverActivePage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Record<string, CustomerInfo>>({});
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const watchRef = useRef<number | null>(null);
  const activeIdsRef = useRef<string[]>([]);
  const ordersRef = useRef<Order[]>([]);
  const coordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const [routeGeom, setRouteGeom] = useState<Record<string, [number, number][]>>({});
  const [distToPickup, setDistToPickup] = useState<number | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("driver_id", user.id)
      .in("status", ["accepted", "picking_up", "delivering"])
      .order("created_at", { ascending: false });
    const list = (data as Order[]) || [];
    setOrders(list);
    ordersRef.current = list;
    activeIdsRef.current = list.map((o) => o.id);
    if (list.length) {
      const ids = Array.from(new Set(list.map((o) => o.customer_id)));
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, phone").in("id", ids);
      const map: Record<string, CustomerInfo> = {};
      (profiles as (CustomerInfo & { id: string })[] || []).forEach((p) => { map[p.id] = { full_name: p.full_name, phone: p.phone }; });
      setCustomers(map);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("driver-active")
      .on("postgres_changes", { event: "*", schema: "gaskuy", table: "orders" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [load]);

  useEffect(() => {
    const t = setInterval(load, 4000);
    const onVis = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("focus", onVis); };
  }, [load]);

  useEffect(() => {
    const ctrl = new AbortController();
    orders.forEach((o) => {
      if (o.pickup_lat == null || o.pickup_lng == null || o.dest_lat == null || o.dest_lng == null) return;
      fetchRoute(
        { lat: o.pickup_lat, lng: o.pickup_lng },
        { lat: o.dest_lat, lng: o.dest_lng },
        ctrl.signal
      ).then((r) => setRouteGeom((prev) => prev[o.id] ? prev : { ...prev, [o.id]: r.geometry }));
    });
    return () => ctrl.abort();
  }, [orders]);

  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    const supabase = createClient();
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        coordsRef.current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        heartbeatPresence(coordsRef.current.lat, coordsRef.current.lng).catch(() => {});
        const pending = ordersRef.current.find((o) => (o.status === "accepted" || o.status === "picking_up") && o.pickup_lat != null && o.pickup_lng != null);
        setDistToPickup(pending ? haversineKm(coordsRef.current, { lat: pending.pickup_lat!, lng: pending.pickup_lng! }) : null);
        if (activeIdsRef.current.length === 0) return;
        await supabase
          .from("orders")
          .update({ driver_lat: pos.coords.latitude, driver_lng: pos.coords.longitude })
          .in("id", activeIdsRef.current);
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    const t = setInterval(() => heartbeatPresence(coordsRef.current?.lat, coordsRef.current?.lng).catch(() => {}), 5000);
    return () => {
      clearInterval(t);
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    };
  }, []);

  const updateStatus = async (order: Order, status: string, extra: Record<string, unknown> = {}) => {
    setActing(order.id);
    const supabase = createClient();
    await supabase.from("orders").update({ status, ...extra }).eq("id", order.id);
    await load();
    setActing(null);
  };

  return (
    <div>
      <Header title="Order Aktif" subtitle="Antar & selesaikan pesanan" right={
        <button onClick={load} className="bg-white/20 hover:bg-white/30 rounded-xl p-2"><RefreshCw size={18} /></button>
      } />
      <div className="p-4 space-y-4">
        {loading && <p className="text-sm text-slate-500">Memuat...</p>}
        {!loading && orders.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center text-sm text-slate-500">
            Tidak ada order aktif. Ambil order dari tab Radar.
          </div>
        )}

        {orders.map((o) => {
          const { meta, pickupAddress } = unpackOrder(o);
          const customer = customers[o.customer_id];
          const pickup = o.pickup_lat && o.pickup_lng ? { lat: o.pickup_lat, lng: o.pickup_lng, label: "Jemput" } : null;
          const dest = o.dest_lat && o.dest_lng ? { lat: o.dest_lat, lng: o.dest_lng, label: "Tujuan" } : null;
          const pos = o.driver_lat && o.driver_lng ? { lat: o.driver_lat, lng: o.driver_lng, label: "Saya" } : null;
          return (
            <div key={o.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center"><Bike size={20} /></div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{serviceLabel(meta.service)}</p>
                    <p className="text-[10px] text-slate-400">#{o.id.slice(0, 8).toUpperCase()} • {formatIDR(meta.total ?? o.delivery_fee)} • Plat {driverPlate(o.driver_id || o.id)}</p>
                  </div>
                </div>
                <Badge tone={o.status === "delivering" ? "orange" : "blue"}>
                  {o.status === "picking_up" ? "Jemput" : o.status === "delivering" ? "Antar" : "Diterima"}
                </Badge>
              </div>

              {pickup && <MapTracker pickup={pickup} dest={dest} driver={pos} routeGeometry={routeGeom[o.id]} height={190} />}

              <div className="text-[11px] text-slate-600 space-y-1.5">
                <p className="flex items-start gap-1.5"><MapPin size={12} className="text-emerald-600 mt-0.5 shrink-0" /><span><span className="text-slate-400">Jemput:</span> {pickupAddress || "-"}</span></p>
                <p className="flex items-start gap-1.5"><MapPin size={12} className="text-orange-500 mt-0.5 shrink-0" /><span><span className="text-slate-400">Antar:</span> {meta.destAddress || "-"}</span></p>
                {meta.packageDesc && <p><span className="text-slate-400">Paket:</span> {meta.packageDesc} • Penerima: {meta.recipientName || "-"} ({meta.recipientPhone || "-"})</p>}
                {meta.notes && <p><span className="text-slate-400">Catatan:</span> {meta.notes}</p>}
              </div>

              <div className="flex flex-wrap gap-2">
                {gmaps(o.pickup_lat, o.pickup_lng) && (
                  <a href={gmaps(o.pickup_lat, o.pickup_lng)!} target="_blank" className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-medium px-3 py-2 rounded-xl">
                    <Navigation size={14} /> Rute Jemput
                  </a>
                )}
                {gmaps(o.dest_lat, o.dest_lng) && (
                  <a href={gmaps(o.dest_lat, o.dest_lng)!} target="_blank" className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-medium px-3 py-2 rounded-xl">
                    <Navigation size={14} /> Rute Antar
                  </a>
                )}
                {customer?.phone && (
                  <a href={waLink(customer.phone, `Halo ${customer.full_name || ""}, saya driver GasKuy untuk pesanan #${o.id.slice(0, 8)}.`)} target="_blank" className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-medium px-3 py-2 rounded-xl">
                    <Phone size={14} /> WA Customer
                  </a>
                )}
              </div>

              <div className="flex gap-2 pt-1">
                {(o.status === "accepted" || o.status === "picking_up") && (() => {
                  const reached = distToPickup == null || distToPickup <= 0.12;
                  return (
                    <button onClick={() => updateStatus(o, "delivering")} disabled={acting === o.id || !reached} className="flex-1 bg-orange-500 text-white font-semibold rounded-xl py-2.5 text-sm disabled:opacity-60">
                      {acting === o.id ? "..." : reached ? "Mulai Antar" : `Menuju Jemput (${Math.round(distToPickup! * 1000)} m)`}
                    </button>
                  );
                })()}
                {o.status === "delivering" && (
                  <button onClick={() => updateStatus(o, "completed", { payment_status: "paid" })} disabled={acting === o.id} className="flex-1 bg-emerald-600 text-white font-semibold rounded-xl py-2.5 text-sm flex items-center justify-center gap-2 disabled:opacity-60">
                    <CheckCircle2 size={16} /> {acting === o.id ? "..." : "Selesai & Tunai Diterima"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
