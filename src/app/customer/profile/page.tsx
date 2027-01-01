import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import Header from "@/components/Header";
import { User, Phone, Mail, LogOut, ShieldCheck, Bike } from "lucide-react";

export const dynamic = "force-dynamic";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function CustomerProfilePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", profile!.id);

  return (
    <div>
      <Header title="Profil Saya" />
      <div className="p-4 space-y-4">
        <div className="bg-brand-gradient rounded-3xl p-5 flex items-center gap-4 text-white shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-white/25 border-2 border-white/60 flex items-center justify-center">
            <User size={30} />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-extrabold truncate">{profile?.full_name || "Pelanggan"}</p>
            <p className="text-xs text-orange-100 capitalize">{profile?.role || "customer"} • {profile?.is_verified ? "Terverifikasi" : "Aktif"}</p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 grid grid-cols-2 gap-3 text-center">
          <div>
            <p className="text-2xl font-extrabold text-slate-900">{count ?? 0}</p>
            <p className="text-[11px] text-slate-500">Total Pesanan</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-emerald-600">Bondowoso</p>
            <p className="text-[11px] text-slate-500">Area Layanan</p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 divide-y divide-slate-100">
          <div className="flex items-center gap-3 py-2.5 text-sm"><Mail size={16} className="text-orange-500" /><span className="text-slate-700">{user?.email || "-"}</span></div>
          <div className="flex items-center gap-3 py-2.5 text-sm"><Phone size={16} className="text-orange-500" /><span className="text-slate-700">{profile?.phone || "-"}</span></div>
          <div className="flex items-center gap-3 py-2.5 text-sm"><ShieldCheck size={16} className="text-emerald-600" /><span className="text-slate-700">{profile?.is_verified ? "Akun terverifikasi" : "Akun aktif"}</span></div>
          <div className="flex items-center gap-3 py-2.5 text-sm"><Bike size={16} className="text-orange-500" /><span className="text-slate-700">GasKuy • Sekota, Tinggal Gas!</span></div>
        </div>

        <form action={signOut}>
          <button className="w-full flex items-center justify-center gap-2 bg-white border border-red-200 text-red-600 font-bold rounded-2xl py-3.5 text-sm">
            <LogOut size={16} /> Keluar
          </button>
        </form>
      </div>
    </div>
  );
}
