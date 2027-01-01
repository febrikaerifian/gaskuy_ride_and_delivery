import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { formatIDR } from "@/lib/utils";
import { unpackOrder, serviceLabel } from "@/lib/gaskuy";
import { Bike, Package, UtensilsCrossed, ChevronRight } from "lucide-react";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

const badge: Record<string, { label: string; cls: string }> = {
  pending: { label: "Menunggu", cls: "bg-orange-50 text-orange-600" },
  accepted: { label: "Diterima", cls: "bg-emerald-50 text-emerald-700" },
  picking_up: { label: "Dijemput", cls: "bg-emerald-50 text-emerald-700" },
  delivering: { label: "Diantar", cls: "bg-orange-50 text-orange-600" },
  completed: { label: "Selesai", cls: "bg-emerald-600 text-white" },
  cancelled: { label: "Batal", cls: "bg-red-50 text-red-600" },
};

export default async function CustomerOrdersPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("*")
    .eq("customer_id", profile!.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const orders = (data as Order[]) || [];
  const merchantIds = Array.from(new Set(orders.map((o) => o.merchant_id).filter(Boolean)));
  const merchantMap = new Map<string, string>();
  if (merchantIds.length) {
    const { data: ms } = await supabase.from("merchants").select("id, shop_name").in("id", merchantIds as string[]);
    (ms as { id: string; shop_name: string }[] || []).forEach((m) => merchantMap.set(m.id, m.shop_name));
  }

  return (
    <div>
      <Header title="Pesanan Saya" subtitle="Lacak & lihat riwayat pesanan" />
      <div className="p-4 space-y-3">
        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-400 flex items-center justify-center mx-auto">
              <Package size={26} />
            </div>
            <p className="text-sm font-bold text-slate-900">Belum ada pesanan</p>
            <p className="text-xs text-slate-500">Yuk pesan GasRide, GasFood atau GasSend!</p>
          </div>
        ) : (
          orders.map((o) => {
            const { meta } = unpackOrder(o);
            const st = badge[o.status] || { label: o.status, cls: "bg-slate-100 text-slate-600" };
            const total = meta.total ?? ((meta.subtotal ?? 0) - (meta.discount ?? 0) + (o.delivery_fee || 0));
            const Icon = meta.service === "ride" ? Bike : meta.service === "food" ? UtensilsCrossed : Package;
            const title =
              meta.service === "food"
                ? (o.merchant_id ? merchantMap.get(o.merchant_id) || "GasFood" : "GasFood")
                : serviceLabel(meta.service);
            return (
              <Link key={o.id} href={`/customer/orders/${o.id}`} className="block bg-white rounded-3xl border border-slate-100 shadow-sm p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${meta.service === "ride" ? "bg-orange-50 text-orange-500" : meta.service === "food" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
                      <Icon size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-extrabold text-slate-900 truncate">{title}</p>
                        <span className="text-[9px] font-bold text-orange-600 bg-orange-50 rounded-full px-1.5 py-0.5">{serviceLabel(meta.service)}</span>
                      </div>
                      <p className="text-[10px] text-slate-400">#{o.id.slice(0, 8).toUpperCase()} • {new Date(o.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold rounded-full px-2.5 py-1 shrink-0 ${st.cls}`}>{st.label}</span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <span className="text-[11px] text-slate-500">Total ({o.payment_method === "qris" ? "QRIS" : "Cash"})</span>
                  <span className="flex items-center gap-1 text-sm font-extrabold text-slate-900">{formatIDR(total)} <ChevronRight size={15} className="text-slate-300" /></span>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
