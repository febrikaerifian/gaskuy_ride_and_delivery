"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, Phone, RefreshCw, Radio, Bike, BadgeCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { loadAdminData, liveDrivers, isOnlineDriver, type DriverLive, type AdminData } from "@/lib/admin-data";


const DriversMap = dynamic(() => import("../DriversMap"), {
  ssr: false,
  loading: () => <div className="w-full h-[520px] rounded-2xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">Memuat peta...</div>,
});

export default function AdminDriversPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [sync, setSync] = useState<Date | null>(null);

  const load = useCallback(async () => {
    const d = await loadAdminData();
    setData(d);
    setSync(new Date());
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const supabase = createClient();
    const ch = supabase
      .channel("console-drivers")
      .on("postgres_changes", { event: "*", schema: "gaskuy", table: "orders" }, () => load())
      .on("postgres_changes", { event: "*", schema: "gaskuy", table: "profiles" }, () => load())
      .on("postgres_changes", { event: "*", schema: "gaskuy", table: "driver_presence" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load]);
  useEffect(() => {
    const t = setInterval(load, 4000);
    const onVis = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [load]);

  const online: DriverLive[] = data ? liveDrivers(data) : [];
  const withCoords = online.filter((d) => d.lat != null && d.lng != null);
  const allDrivers = (data?.profiles || []).filter((p) => p.role === "driver");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Driver Live Map</h1>
          <p className="text-xs text-slate-500 mt-0.5">Posisi realtime semua driver yang sedang bertugas • auto-update tiap 4 detik</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
          <RefreshCw size={14} /> Refresh {sync ? `• ${sync.toLocaleTimeString("id-ID", { timeStyle: "short" })}` : ""}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
          <div className="flex items-center justify-between px-2 pb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600"><Radio size={14} /> {withCoords.length} Driver Online di Peta</span>
            <span className="text-[10px] text-slate-400">Klik pin untuk detail</span>
          </div>
          <DriversMap drivers={withCoords} focusId={focusId} onSelect={(id) => setFocusId(id)} />
        </div>

        <div className="space-y-4">
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><Bike size={16} className="text-orange-500" /> Sedang Bertugas ({online.length})</h2>
            {online.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">Belum ada driver dengan order aktif.</p>
            ) : (
              <div className="space-y-2 max-h-[280px] overflow-y-auto">
                {online.map((d) => (
                  <button key={d.id} onClick={() => d.lat != null && d.lng != null && setFocusId(d.id)} className={`w-full text-left rounded-xl border p-3 transition ${focusId === d.id ? "border-orange-400 bg-orange-50" : "border-slate-100 hover:bg-slate-50"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 flex items-center gap-1">{d.name} {d.verified && <BadgeCheck size={13} className="text-emerald-500" />}</p>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${d.status === "online" ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"}`}>{d.status === "online" ? "Siap" : d.status}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">{d.plate} • {d.orderService}{d.orderId ? ` • #${d.orderId.slice(0, 8).toUpperCase()}` : ""}</p>
                    {d.orderId && <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-1"><MapPin size={11} className="text-orange-400" /> {d.destAddress}</p>}
                    <p className="text-[10px] text-slate-400 mt-1">{d.gpsExact ? `GPS • ${d.lat?.toFixed(5)}, ${d.lng?.toFixed(5)}` : "Perkiraan Bondowoso • izinkan GPS driver"}</p>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Semua Driver Terdaftar ({allDrivers.length})</h2>
            <div className="space-y-2 max-h-[280px] overflow-y-auto">
              {allDrivers.length === 0 && <p className="text-xs text-slate-400">Belum ada driver.</p>}
              {allDrivers.map((p) => {
                const live = data ? isOnlineDriver(p.id, data) : false;
                return (
                  <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{p.full_name || "Driver"}</p>
                      <p className="text-[10px] text-slate-500 flex items-center gap-1"><Phone size={10} /> {p.phone || "-"} {p.is_verified ? "• Terverifikasi" : "• Pending"}</p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${live ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"}`}>{live ? "Online" : "Offline"}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
