"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Users, Store, Bike, Package, Radio, BadgeCheck, ArrowRight, ReceiptText } from "lucide-react";
import { loadAdminData, liveDrivers, orderServiceLabel, orderTotal, statusTone, type AdminData } from "@/lib/admin-data";
import { formatIDR } from "@/lib/utils";
import { unpackOrder } from "@/lib/gaskuy";

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const load = useCallback(async () => setData(await loadAdminData()), []);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);

  const orders = data?.orders || [];
  const profiles = data?.profiles || [];
  const online = data ? liveDrivers(data) : [];
  const revenue = orders.filter((o) => o.status === "completed").reduce((s, o) => s + orderTotal(o), 0);
  const pendingVerif = profiles.filter((p) => (p.role === "driver" || p.role === "merchant") && !p.is_verified).length;
  const activeOrders = orders.filter((o) => ["accepted", "picking_up", "delivering"].includes(o.status)).length;

  const stats = [
    { label: "Total Transaksi", value: String(orders.length), icon: Package, color: "text-orange-600 bg-orange-50" },
    { label: "Omzet Selesai", value: formatIDR(revenue), icon: ReceiptText, color: "text-emerald-600 bg-emerald-50" },
    { label: "Driver Online", value: `${online.length} / ${profiles.filter((p) => p.role === "driver").length}`, icon: Radio, color: "text-blue-600 bg-blue-50" },
    { label: "Order Aktif", value: String(activeOrders), icon: Bike, color: "text-amber-600 bg-amber-50" },
    { label: "Total User", value: String(profiles.length), icon: Users, color: "text-slate-600 bg-slate-100" },
    { label: "Menunggu Verifikasi", value: String(pendingVerif), icon: BadgeCheck, color: "text-rose-600 bg-rose-50" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Ringkasan GasKuy</h1>
        <p className="text-xs text-slate-500 mt-0.5">Pantau operasional, driver, dan transaksi secara realtime.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}><s.icon size={19} /></div>
            <p className="text-xl font-extrabold text-slate-900 truncate">{s.value}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Akses Cepat</h2>
            <Store size={16} className="text-slate-400" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { href: "/admin-web/drivers", title: "Driver Live Map", desc: "Lihat semua driver online di peta", icon: Radio },
              { href: "/admin-web/transactions", title: "Semua Transaksi", desc: "Cari, filter & export CSV", icon: ReceiptText },
              { href: "/admin-web/verifications", title: "Verifikasi", desc: "Setujui driver & merchant", icon: BadgeCheck },
              { href: "/admin-web/users", title: "Kelola User", desc: "Buat akun & atur role/password", icon: Users },
            ].map((x) => (
              <Link key={x.href} href={x.href} className="flex items-center gap-3 rounded-xl border border-slate-100 hover:border-orange-200 hover:bg-orange-50/40 p-3 transition">
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0"><x.icon size={17} /></div>
                <div className="min-w-0 flex-1"><p className="text-xs font-bold text-slate-900">{x.title}</p><p className="text-[10px] text-slate-500">{x.desc}</p></div>
                <ArrowRight size={14} className="text-slate-400" />
              </Link>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Transaksi Terbaru</h2>
            <Link href="/admin-web/transactions" className="text-[11px] font-semibold text-orange-600 hover:underline">Lihat semua</Link>
          </div>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {orders.slice(0, 8).map((o) => {
              const { pickupAddress, meta } = unpackOrder(o);
              return (
                <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">{orderServiceLabel(o)} <span className="font-mono text-[10px] text-slate-400">#{o.id.slice(0, 8).toUpperCase()}</span></p>
                    <p className="text-[10px] text-slate-500 truncate">{pickupAddress} → {meta.destAddress || "-"}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-extrabold text-slate-900">{formatIDR(orderTotal(o))}</p>
                    <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold capitalize ${statusTone(o.status)}`}>{o.status}</span>
                  </div>
                </div>
              );
            })}
            {orders.length === 0 && <p className="text-xs text-slate-400 text-center py-8">Belum ada transaksi.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
