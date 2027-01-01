"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, ReceiptText, Download, MapPin, User, Bike, Store, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { unpackOrder } from "@/lib/gaskuy";
import { loadAdminData, orderServiceLabel, orderTotal, statusTone, type AdminData } from "@/lib/admin-data";
import { formatIDR } from "@/lib/utils";
import type { Order } from "@/lib/types";

const STATUSES = ["all", "pending", "accepted", "picking_up", "delivering", "completed", "cancelled"];

export default function AdminTransactionsPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<Order | null>(null);
  const [sync, setSync] = useState<Date | null>(null);
  const [working, setWorking] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const d = await loadAdminData();
    setData(d);
    setSync(new Date());
    setSelected((prev) => (prev ? (d.orders.find((o) => o.id === prev.id) || prev) : null));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const supabase = createClient();
    const ch = supabase.channel("console-transactions")
      .on("postgres_changes", { event: "*", schema: "gaskuy", table: "orders" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load]);
  useEffect(() => {
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const nameOf = (id: string | null) => data?.profiles.find((p) => p.id === id)?.full_name || "-";
  const shopOf = (id: string | null) => data?.merchants.find((m) => m.id === id)?.shop_name || "-";

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data?.orders || []).filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (!needle) return true;
      const { meta, pickupAddress } = unpackOrder(o);
      return [
        o.id, nameOf(o.customer_id), nameOf(o.driver_id), shopOf(o.merchant_id),
        pickupAddress, meta.destAddress, meta.service, o.status, o.payment_method,
      ].some((v) => (v || "").toLowerCase().includes(needle));
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, q, status]);

  const totalRevenue = (data?.orders || [])
    .filter((o) => o.status === "completed")
    .reduce((s, o) => s + orderTotal(o), 0);

  const exportCsv = () => {
    const head = ["ID", "Waktu", "Layanan", "Customer", "Driver", "Merchant", "Status", "Pembayaran", "Total", "Jemput", "Tujuan"];
    const rows = filtered.map((o) => {
      const { meta, pickupAddress } = unpackOrder(o);
      return [
        o.id, new Date(o.created_at).toLocaleString("id-ID"), orderServiceLabel(o),
        nameOf(o.customer_id), nameOf(o.driver_id), shopOf(o.merchant_id), o.status,
        o.payment_method, orderTotal(o), pickupAddress, meta.destAddress || "",
      ].map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",");
    });
    const blob = new Blob(["\uFEFF" + [head.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `gaskuy-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const updateStatus = async (order: Order, next: string) => {
    setWorking(true);
    const supabase = createClient();
    setErr(null);
    const { data, error } = await supabase.from("orders").update({ status: next, ...(next === "completed" ? { payment_status: "paid" } : {}) }).eq("id", order.id).select("id");
    if (error) setErr(error.message);
    else if (!data || data.length === 0) setErr("RLS menolak update orders. Jalankan SQL policy admin di Supabase.");
    await load();
    setWorking(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Semua Transaksi</h1>
          <p className="text-xs text-slate-500 mt-0.5">{filtered.length} transaksi • Total selesai {formatIDR(totalRevenue)} {sync ? `• update ${sync.toLocaleTimeString("id-ID", { timeStyle: "short" })}` : ""}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCsv} className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Download size={14} /> Export CSV</button>
          <button onClick={load} className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 flex flex-wrap gap-3 border-b border-slate-100">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 flex-1 min-w-[220px]">
            <Search size={15} className="text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari ID, customer, driver, alamat..." className="w-full bg-transparent py-2.5 text-xs focus:outline-none" />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {STATUSES.map((s) => (
              <button key={s} onClick={() => setStatus(s)} className={`px-3 py-2 rounded-xl text-[11px] font-bold capitalize ${status === s ? "bg-orange-500 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}>{s}</button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wide">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Layanan</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 && <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400">Tidak ada transaksi.</td></tr>}
              {filtered.map((o) => {
                return (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">#{o.id.slice(0, 8).toUpperCase()}</td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{new Date(o.created_at).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{orderServiceLabel(o)}</td>
                    <td className="px-4 py-3 text-slate-600">{nameOf(o.customer_id)}</td>
                    <td className="px-4 py-3 text-slate-600">{o.driver_id ? nameOf(o.driver_id) : <span className="text-slate-300">-</span>}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-[10px] font-bold capitalize ${statusTone(o.status)}`}>{o.status}</span></td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">{formatIDR(orderTotal(o))}</td>
                    <td className="px-4 py-3 text-right"><button onClick={() => setSelected(o)} className="text-orange-600 font-semibold text-[11px] hover:underline">Detail</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {err && <p className="text-xs text-red-600 bg-red-50 rounded-xl px-4 py-3">{err}</p>}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-6 space-y-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Detail Transaksi</h2>
                <p className="text-[11px] font-mono text-slate-400">#{selected.id}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400"><X size={18} /></button>
            </div>
            {(() => {
              const { meta, pickupAddress } = unpackOrder(selected);
              return (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-1 rounded-full font-bold capitalize ${statusTone(selected.status)}`}>{selected.status}</span>
                    <span className="font-extrabold text-orange-600 text-sm">{formatIDR(orderTotal(selected))}</span>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4 space-y-2.5">
                    <p className="flex items-center gap-2"><ReceiptText size={14} className="text-orange-500" /> <b>{orderServiceLabel(selected)}</b> • {selected.payment_method.toUpperCase()} ({selected.payment_status})</p>
                    <p className="flex items-center gap-2"><User size={14} className="text-slate-400" /> Customer: {nameOf(selected.customer_id)}</p>
                    <p className="flex items-center gap-2"><Bike size={14} className="text-slate-400" /> Driver: {selected.driver_id ? nameOf(selected.driver_id) : "Belum diambil"}</p>
                    {selected.merchant_id && <p className="flex items-center gap-2"><Store size={14} className="text-slate-400" /> Merchant: {shopOf(selected.merchant_id)}</p>}
                    <p className="flex items-start gap-2"><MapPin size={14} className="text-emerald-500 mt-0.5" /> Jemput: {pickupAddress}</p>
                    <p className="flex items-start gap-2"><MapPin size={14} className="text-orange-500 mt-0.5" /> Tujuan: {meta.destAddress || "-"}</p>
                    {meta.distanceKm && <p className="text-slate-500">Jarak {meta.distanceKm} km • Ongkir {formatIDR(selected.delivery_fee)}</p>}
                    {meta.notes && <p className="text-slate-500">Catatan: {meta.notes}</p>}
                    {meta.packageDesc && <p className="text-slate-500">Paket: {meta.packageDesc}</p>}
                    {meta.items && <div className="pt-2 border-t border-slate-200"><p className="font-bold mb-1">Item</p>{meta.items.map((it, i) => <p key={i}>{it.quantity}x {it.name} • {formatIDR(it.price * it.quantity)}</p>)}</div>}
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">Ubah Status</label>
                    <select disabled={working} value={selected.status} onChange={(e) => updateStatus(selected, e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 bg-white focus:outline-none focus:border-orange-400">
                      {STATUSES.filter((s) => s !== "all").map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
