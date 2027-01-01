import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import Header from "@/components/Header";
import { Users, Store, Bike, Package, Image as ImageIcon, BadgeCheck, FilePlus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const supabase = await createClient();

  const [users, merchants, drivers, orders, banners, pendingMerchants, pendingDrivers] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("merchants").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "driver"),
    supabase.from("orders").select("id", { count: "exact", head: true }),
    supabase.from("banners").select("id", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "merchant").eq("is_verified", false),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "driver").eq("is_verified", false),
  ]);

  const stats = [
    { label: "Total User", value: users.count ?? 0, icon: Users, color: "text-orange-500 bg-orange-50" },
    { label: "Merchant", value: merchants.count ?? 0, icon: Store, color: "text-emerald-500 bg-emerald-50" },
    { label: "Driver", value: drivers.count ?? 0, icon: Bike, color: "text-blue-500 bg-blue-50" },
    { label: "Total Order", value: orders.count ?? 0, icon: Package, color: "text-slate-600 bg-slate-100" },
  ];

  const pendingTotal = (pendingMerchants.count ?? 0) + (pendingDrivers.count ?? 0);

  return (
    <div>
      <Header title="Admin GasKuy" subtitle="Panel kontrol" />
      <div className="p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${s.color}`}>
                  <Icon size={20} />
                </div>
                <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                <p className="text-[11px] text-slate-500">{s.label}</p>
              </div>
            );
          })}
        </div>

        <div className="space-y-3">
          <h2 className="font-semibold text-sm text-slate-900">Menu Admin</h2>
          <Link href="/admin/verifications" className="flex items-center gap-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center"><BadgeCheck size={20} /></div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-900">Verifikasi Pengguna</p>
              <p className="text-[11px] text-slate-500">Merchant & driver baru</p>
            </div>
            {pendingTotal > 0 && <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{pendingTotal}</span>}
          </Link>
          <Link href="/admin/banners" className="flex items-center gap-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center"><ImageIcon size={20} /></div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-900">Kelola Banner</p>
              <p className="text-[11px] text-slate-500">{banners.count ?? 0} banner aktif</p>
            </div>
          </Link>
          <Link href="/admin/manual-order" className="flex items-center gap-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center"><FilePlus size={20} /></div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-900">Input Order Manual</p>
              <p className="text-[11px] text-slate-500">Untuk order via WhatsApp</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
