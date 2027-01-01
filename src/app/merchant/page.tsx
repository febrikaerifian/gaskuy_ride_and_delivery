import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { Store, Package, ShoppingBag, Clock, ChevronRight, AlertCircle } from "lucide-react";
import { formatIDR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MerchantDashboard() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();

  const { data: merchant } = await supabase
    .from("merchants")
    .select("*")
    .eq("owner_id", profile!.id)
    .maybeSingle();

  if (!merchant) {
    return (
      <div>
        <Header title="Dashboard Toko" />
        <div className="p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
              <Store size={28} />
            </div>
            <h2 className="font-semibold text-slate-900">Belum ada profil toko</h2>
            <p className="text-xs text-slate-500">Buat profil toko Anda dulu agar bisa mulai jualan di GasKuy.</p>
            <Link href="/merchant/profile" className="inline-flex bg-orange-500 text-white font-semibold px-4 py-2.5 rounded-xl text-sm">
              Buat Toko
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [{ count: productCount }, { count: pendingCount }, { data: recentOrders }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("merchant_id", merchant.id),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("merchant_id", merchant.id).in("status", ["pending", "accepted", "picking_up"]),
    supabase.from("orders").select("id, status, total, created_at, order_type").eq("merchant_id", merchant.id).order("created_at", { ascending: false }).limit(5),
  ]);

  const orders = (recentOrders as { id: string; status: string; total: number; created_at: string; order_type: string }[]) || [];

  return (
    <div>
      <Header title={merchant.shop_name} subtitle={profile?.is_verified ? "Akun terverifikasi" : "Menunggu verifikasi admin"} />
      <div className="p-4 space-y-4">
        {!profile?.is_verified && (
          <div className="flex gap-2 items-start bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl p-3 text-xs">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <p>Toko Anda belum diverifikasi admin. Anda tetap bisa mengatur produk, namun toko baru tampil ke pelanggan setelah diverifikasi.</p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3">
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center mb-2"><Package size={18} /></div>
            <p className="text-lg font-bold text-slate-900">{productCount ?? 0}</p>
            <p className="text-[10px] text-slate-500">Produk</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center mb-2"><Clock size={18} /></div>
            <p className="text-lg font-bold text-slate-900">{pendingCount ?? 0}</p>
            <p className="text-[10px] text-slate-500">Order Aktif</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mb-2"><Store size={18} /></div>
            <p className="text-sm font-bold text-slate-900 mt-1">{merchant.is_open ? "Buka" : "Tutup"}</p>
            <p className="text-[10px] text-slate-500">Status</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link href="/merchant/products" className="bg-orange-500 text-white rounded-2xl p-4 shadow-sm">
            <ShoppingBag size={22} className="mb-2" />
            <p className="font-semibold text-sm">Kelola Produk</p>
            <p className="text-[10px] text-orange-100">Tambah & edit menu</p>
          </Link>
          <Link href="/merchant/orders" className="bg-emerald-500 text-white rounded-2xl p-4 shadow-sm">
            <Package size={22} className="mb-2" />
            <p className="font-semibold text-sm">Pesanan Masuk</p>
            <p className="text-[10px] text-emerald-100">Terima & proses</p>
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm text-slate-900">Pesanan Terbaru</h2>
            <Link href="/merchant/orders" className="text-[11px] text-orange-500 font-medium flex items-center gap-0.5">Semua <ChevronRight size={14} /></Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-slate-400">Belum ada pesanan.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <Link key={o.id} href="/merchant/orders" className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-slate-800">#{o.id.slice(0, 8).toUpperCase()}</p>
                    <p className="text-[10px] text-slate-400">{new Date(o.created_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-900">{formatIDR(o.total)}</p>
                    <p className="text-[10px] text-orange-500 capitalize">{o.status}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
