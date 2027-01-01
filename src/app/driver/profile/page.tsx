import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import Header from "@/components/Header";
import { Phone, Mail, LogOut, Shield, Bike } from "lucide-react";

export const dynamic = "force-dynamic";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function DriverProfilePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("driver_id", profile!.id)
    .eq("status", "completed");

  return (
    <div>
      <Header title="Profil Driver" />
      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <Bike size={28} />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{profile?.full_name || "Driver"}</p>
            <p className="text-xs text-slate-500 capitalize">{profile?.role} {profile?.is_verified ? "• Terverifikasi" : "• Menunggu verifikasi"}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 grid grid-cols-2 gap-3 text-center">
          <div>
            <p className="text-2xl font-bold text-slate-900">{count ?? 0}</p>
            <p className="text-[11px] text-slate-500">Order Selesai</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-500">{profile?.is_verified ? "Aktif" : "Pending"}</p>
            <p className="text-[11px] text-slate-500">Status Akun</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <div className="flex items-center gap-3 text-sm"><Mail size={16} className="text-slate-400" /><span className="text-slate-700">{user?.email || "-"}</span></div>
          <div className="flex items-center gap-3 text-sm"><Phone size={16} className="text-slate-400" /><span className="text-slate-700">{profile?.phone || "-"}</span></div>
          <div className="flex items-center gap-3 text-sm"><Shield size={16} className="text-slate-400" /><span className="text-slate-700">{profile?.is_verified ? "Akun terverifikasi" : "Menunggu verifikasi admin"}</span></div>
        </div>

        <form action={signOut}>
          <button className="w-full flex items-center justify-center gap-2 bg-white border border-red-200 text-red-600 font-semibold rounded-xl py-3 text-sm">
            <LogOut size={16} /> Keluar
          </button>
        </form>
      </div>
    </div>
  );
}
