"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Store, Bike, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { loadAdminData, type AdminData } from "@/lib/admin-data";

export default function AdminVerificationsWebPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => setData(await loadAdminData()), []);
  useEffect(() => { load(); }, [load]);

  const verify = async (id: string, value: boolean) => {
    setBusy(id);
    setErr(null);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("profiles")
      .update({ is_verified: value })
      .eq("id", id)
      .select("id, is_verified");
    if (error) setErr(`Gagal verifikasi: ${error.message}`);
    else if (!data || data.length === 0) setErr("RLS menolak update profiles. Jalankan SQL policy admin di Supabase (lihat pesan saya).");
    await load();
    setBusy(null);
  };

  const render = (role: "driver" | "merchant") => {
    const list = (data?.profiles || []).filter((p) => p.role === role);
    const Icon = role === "driver" ? Bike : Store;
    return (
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Icon size={17} className={role === "driver" ? "text-emerald-600" : "text-orange-500"} />
          {role === "driver" ? "Driver" : "Merchant"} ({list.length})
        </h2>
        <div className="space-y-2">
          {list.length === 0 && <p className="text-xs text-slate-400">Belum ada {role}.</p>}
          {list.map((p) => {
            const shop = data?.merchants.find((m) => m.owner_id === p.id);
            return (
              <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">{role === "merchant" ? shop?.shop_name || p.full_name || "Merchant" : p.full_name || "Driver"}</p>
                  <p className="text-[10px] text-slate-500">{p.phone || "-"} {shop?.category ? `• ${shop.category}` : ""}</p>
                </div>
                <button
                  disabled={busy === p.id}
                  onClick={() => verify(p.id, !p.is_verified)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold disabled:opacity-60 ${p.is_verified ? "bg-emerald-50 text-emerald-700" : "bg-orange-500 text-white hover:bg-orange-600"}`}
                >
                  <BadgeCheck size={14} /> {p.is_verified ? "Terverifikasi" : "Verifikasi"}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Verifikasi Pengguna</h1>
          <p className="text-xs text-slate-500 mt-0.5">Setujui akun driver & merchant baru.</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"><RefreshCw size={14} /> Refresh</button>
      </div>
      {err && <p className="text-xs text-red-600 bg-red-50 rounded-xl px-4 py-3">{err}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {render("driver")}
        {render("merchant")}
      </div>
    </div>
  );
}
