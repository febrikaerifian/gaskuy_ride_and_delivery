"use client";

import { useEffect, useState, useCallback } from "react";
import Header from "@/components/Header";
import { createClient } from "@/lib/supabase/client";
import { formatIDR, waLink } from "@/lib/utils";
import { unpackOrder, serviceLabel } from "@/lib/gaskuy";
import { Badge } from "@/components/ui";
import { Phone, RefreshCw } from "lucide-react";
import type { Order, OrderItem, Product } from "@/lib/types";

type CustomerInfo = { full_name: string | null; phone: string | null };

const statusTone: Record<string, "orange" | "blue" | "green" | "red" | "slate"> = {
  pending: "orange", accepted: "blue", picking_up: "blue", delivering: "orange", completed: "green", cancelled: "red",
};
const statusLabel: Record<string, string> = {
  pending: "Menunggu", accepted: "Diterima", picking_up: "Dijemput", delivering: "Diantar", completed: "Selesai", cancelled: "Batal",
};

export default function MerchantOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Record<string, CustomerInfo>>({});
  const [itemsByOrder, setItemsByOrder] = useState<Record<string, { name: string; quantity: number; subtotal: number }[]>>({});
  const [loading, setLoading] = useState(true);
  const [merchantId, setMerchantId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: merchant } = await supabase.from("merchants").select("id").eq("owner_id", user.id).maybeSingle();
    if (!merchant) { setLoading(false); return; }
    setMerchantId(merchant.id);
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("merchant_id", merchant.id)
      .order("created_at", { ascending: false })
      .limit(50);
    const list = (data as Order[]) || [];
    setOrders(list);

    const ids = Array.from(new Set(list.map((o) => o.customer_id)));
    if (ids.length) {
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, phone").in("id", ids);
      const map: Record<string, CustomerInfo> = {};
      (profiles as (CustomerInfo & { id: string })[] || []).forEach((p) => { map[p.id] = { full_name: p.full_name, phone: p.phone }; });
      setCustomers(map);
    }

    const orderIds = list.map((o) => o.id);
    if (orderIds.length) {
      const [{ data: rawItems }, { data: products }] = await Promise.all([
        supabase.from("order_items").select("*").in("order_id", orderIds),
        supabase.from("products").select("*").eq("merchant_id", merchant.id),
      ]);
      const pMap = new Map(((products as Product[]) || []).map((p) => [p.id, p]));
      const map: Record<string, { name: string; quantity: number; subtotal: number }[]> = {};
      ((rawItems as OrderItem[]) || []).forEach((it) => {
        const p = pMap.get(it.product_id);
        const price = p ? (p.is_promo_active && p.promo_price ? p.promo_price : p.price) : 0;
        map[it.order_id] = [...(map[it.order_id] || []), { name: p?.name || "Produk", quantity: it.quantity, subtotal: price * it.quantity }];
      });
      setItemsByOrder(map);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!merchantId) return;
    const supabase = createClient();
    const channel = supabase
      .channel("merchant-orders")
      .on("postgres_changes", { event: "*", schema: "gaskuy", table: "orders", filter: `merchant_id=eq.${merchantId}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [merchantId, load]);

  const updateStatus = async (id: string, status: string) => {
    const supabase = createClient();
    await supabase.from("orders").update({ status }).eq("id", id);
    await load();
  };

  return (
    <div>
      <Header title="Pesanan Masuk" subtitle="Kelola pesanan tokomu" right={
        <button onClick={load} className="bg-white/20 hover:bg-white/30 rounded-xl p-2"><RefreshCw size={18} /></button>
      } />
      <div className="p-4 space-y-3">
        {loading && <p className="text-sm text-slate-500">Memuat pesanan...</p>}
        {!loading && orders.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center text-sm text-slate-500">Belum ada pesanan masuk.</div>
        )}
        {orders.map((o) => {
          const { meta, pickupAddress } = unpackOrder(o);
          const customer = customers[o.customer_id];
          const lines = meta.items?.length
            ? meta.items.map((it) => ({ name: it.name, quantity: it.quantity, subtotal: it.price * it.quantity }))
            : itemsByOrder[o.id] || [];
          const total = meta.total ?? (lines.reduce((s, i) => s + i.subtotal, 0) + o.delivery_fee);
          return (
            <div key={o.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">#{o.id.slice(0, 8).toUpperCase()} <span className="text-[10px] font-normal text-orange-500">{serviceLabel(meta.service)}</span></p>
                  <p className="text-[10px] text-slate-400">{new Date(o.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                <Badge tone={statusTone[o.status] || "slate"}>{statusLabel[o.status] || o.status}</Badge>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <p><span className="text-slate-400">Pelanggan:</span> {customer?.full_name || "-"}</p>
                <p><span className="text-slate-400">Antar ke:</span> {meta.destAddress || "-"}</p>
                <p><span className="text-slate-400">Jemput:</span> {pickupAddress || "-"}</p>
                {meta.notes && <p><span className="text-slate-400">Catatan:</span> {meta.notes}</p>}
              </div>

              {lines.length > 0 && (
                <div className="border-t border-slate-100 pt-2 space-y-1">
                  {lines.map((it, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-slate-600"><span className="text-slate-400">{it.quantity}x</span> {it.name}</span>
                      <span className="text-slate-800">{formatIDR(it.subtotal)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="text-sm font-semibold text-slate-900">Total {formatIDR(total)}</span>
                {customer?.phone && (
                  <a href={waLink(customer.phone, `Halo ${customer.full_name || ""}, pesanan GasKuy #${o.id.slice(0, 8)} Anda sedang diproses.`)} target="_blank" className="inline-flex items-center gap-1.5 text-emerald-600 text-xs font-medium">
                    <Phone size={14} /> WA Pelanggan
                  </a>
                )}
              </div>

              <div className="flex gap-2">
                {o.status === "pending" && (
                  <>
                    <button onClick={() => updateStatus(o.id, "accepted")} className="flex-1 bg-emerald-600 text-white text-xs font-semibold py-2.5 rounded-xl">Terima Pesanan</button>
                    <button onClick={() => updateStatus(o.id, "cancelled")} className="px-4 bg-red-50 text-red-600 text-xs font-semibold py-2.5 rounded-xl">Tolak</button>
                  </>
                )}
                {o.status === "accepted" && (
                  <button onClick={() => updateStatus(o.id, "picking_up")} className="flex-1 bg-orange-500 text-white text-xs font-semibold py-2.5 rounded-xl">Siap Dijemput</button>
                )}
                {o.status === "picking_up" && <div className="flex-1 text-center text-xs text-slate-500 bg-slate-50 rounded-xl py-2.5">Menunggu driver mengambil pesanan</div>}
                {o.status === "delivering" && <div className="flex-1 text-center text-xs text-orange-600 bg-orange-50 rounded-xl py-2.5">Pesanan sedang diantar driver</div>}
                {o.status === "completed" && <div className="flex-1 text-center text-xs text-emerald-600 bg-emerald-50 rounded-xl py-2.5">Pesanan selesai</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
