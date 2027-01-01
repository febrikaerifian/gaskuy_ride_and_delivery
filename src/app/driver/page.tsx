"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { heartbeatPresence, clearPresence } from "@/lib/presence";
import Header from "@/components/Header";
import { createClient } from "@/lib/supabase/client";
import { formatIDR } from "@/lib/utils";
import { unpackOrder, serviceLabel } from "@/lib/gaskuy";
import { MapPin, Package, UtensilsCrossed, Bike, RefreshCw, Navigation, Power } from "lucide-react";
import type { Order } from "@/lib/types";

export default function DriverRadarPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [gpsActive, setGpsActive] = useState(false);
  const coordsRef = useRef<{ lat: number; lng: number } | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("orders")
      .select("*")
      .is("driver_id", null)
      .in("status", ["pending", "accepted", "picking_up"])
      .order("created_at", { ascending: false })
      .limit(30);
    setOrders((data as Order[]) || []);
    setLoading(false);
    setLastSync(new Date());
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("driver-radar")
      .on("postgres_changes", { event: "*", schema: "gaskuy", table: "orders" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [load]);

  // Fallback polling: ensures new orders appear even if Realtime isn't enabled.
  useEffect(() => {
    if (!online) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [online, load]);

  useEffect(() => {
    const onVis = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); window.removeEventListener("focus", onVis); };
  }, [load]);

  useEffect(() => {
    if (!online) {
      setGpsActive(false);
      clearPresence().catch(() => {});
      return;
    }
    let watchId: number | null = null;
    if ("geolocation" in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          coordsRef.current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setGpsActive(true);
          heartbeatPresence(coordsRef.current.lat, coordsRef.current.lng).catch(() => {});
        },
        () => { setGpsActive(false); heartbeatPresence(null, null).catch(() => {}); },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
    }
    heartbeatPresence(coordsRef.current?.lat, coordsRef.current?.lng).catch(() => {});
    const t = setInterval(() => heartbeatPresence(coordsRef.current?.lat, coordsRef.current?.lng).catch(() => {}), 5000);
    const onUnload = () => { clearPresence().catch(() => {}); };
    window.addEventListener("beforeunload", onUnload);
    return () => {
      clearInterval(t);
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [online]);

  const takeOrder = async (order: Order) => {
    setActing(order.id);
    setMsg(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("orders")
      .update({ driver_id: user.id, status: "picking_up" })
      .eq("id", order.id)
      .is("driver_id", null);
    if (error) setMsg(error.message);
    else setMsg("Order diambil! Cek tab Aktif.");
    setActing(null);
    load();
  };

  return (
    <div>
      <Header
        title="Radar Order"
        subtitle={online ? "Kamu sedang online" : "Kamu sedang offline"}
        right={<button onClick={load} className="bg-white/20 hover:bg-white/30 rounded-xl p-2"><RefreshCw size={18} /></button>}
      />
      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${online ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"}`}>
              <Power size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Status Driver</p>
              <p className="text-[11px] text-slate-500">{online ? (gpsActive ? "Siap menerima order • Lokasi terkirim" : "Siap menerima order • Izinkan GPS untuk tampil di peta admin") : "Tidak menerima order"}</p>
            </div>
          </div>
          <button onClick={() => setOnline((v) => !v)} className={`px-4 py-2 rounded-xl text-xs font-semibold ${online ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"}`}>
            {online ? "Online" : "Offline"}
          </button>
        </div>

        {msg && <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">{msg}</div>}

        <div className="flex items-center justify-between"><h2 className="font-semibold text-sm text-slate-900">Order Tersedia</h2>{lastSync && <span className="text-[10px] text-slate-400">Update {lastSync.toLocaleTimeString("id-ID",{timeStyle:"short"})}</span>}</div>
        {!online && <div className="bg-slate-100 rounded-2xl p-4 text-sm text-slate-500 text-center">Nyalakan status online untuk melihat order.</div>}
        {online && loading && <p className="text-sm text-slate-500">Memuat order...</p>}
        {online && !loading && orders.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center text-sm text-slate-500">Belum ada order masuk. Tunggu sebentar ya...</div>
        )}
        {online && orders.map((o) => {
          const { meta, pickupAddress } = unpackOrder(o);
          const isRide = meta.service === "ride";
          const Icon = isRide ? Bike : meta.service === "food" ? UtensilsCrossed : Package;
          return (
            <div key={o.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center"><Icon size={20} /></div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{serviceLabel(meta.service)}</p>
                    <p className="text-[10px] text-slate-400">#{o.id.slice(0, 8).toUpperCase()} • {new Date(o.created_at).toLocaleTimeString("id-ID", { timeStyle: "short" })}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-orange-500">{formatIDR(meta.total ?? o.delivery_fee)}</span>
              </div>
              <div className="mt-3 space-y-1.5 text-[11px] text-slate-600">
                <p className="flex items-start gap-1.5"><MapPin size={12} className="text-emerald-600 shrink-0 mt-0.5" /><span><span className="text-slate-400">Jemput:</span> {pickupAddress || "Lihat peta"}</span></p>
                <p className="flex items-start gap-1.5"><MapPin size={12} className="text-orange-500 shrink-0 mt-0.5" /><span><span className="text-slate-400">Antar:</span> {meta.destAddress || "Lihat peta"}</span></p>
                {meta.distanceKm && <p className="flex items-center gap-1.5"><Navigation size={12} className="text-slate-400" />{meta.distanceKm} km • Tarif {formatIDR(o.delivery_fee)}</p>}
                {meta.packageDesc && <p className="text-slate-500">Paket: {meta.packageDesc}</p>}
              </div>
              <button onClick={() => takeOrder(o)} disabled={acting === o.id} className="mt-3 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl py-2.5 text-sm disabled:opacity-60">
                {acting === o.id ? "Mengambil..." : "Ambil Order"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
