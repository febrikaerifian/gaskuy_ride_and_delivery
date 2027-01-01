"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { createClient } from "@/lib/supabase/client";
import { BadgeCheck, Store, Bike } from "lucide-react";

type ProfileRow = { id: string; full_name: string | null; phone: string | null; role: string; is_verified: boolean; created_at: string };
type MerchantRow = { id: string; owner_id: string; shop_name: string; category: string | null };

export default function AdminVerificationsPage() {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [merchants, setMerchants] = useState<MerchantRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const [{ data: p }, { data: m }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, phone, role, is_verified, created_at").in("role", ["merchant", "driver"]).order("created_at", { ascending: false }),
      supabase.from("merchants").select("id, owner_id, shop_name, category"),
    ]);
    setProfiles((p as ProfileRow[]) || []);
    setMerchants((m as MerchantRow[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const verify = async (id: string, value: boolean) => {
    const supabase = createClient();
    await supabase.from("profiles").update({ is_verified: value }).eq("id", id);
    await load();
  };

  const renderList = (role: "merchant" | "driver") => {
    const list = profiles.filter((p) => p.role === role);
    const Icon = role === "merchant" ? Store : Bike;
    return (
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Icon size={18} className={role === "merchant" ? "text-orange-500" : "text-emerald-600"} />
          <h2 className="font-semibold text-sm text-slate-900">{role === "merchant" ? "Merchant" : "Driver"}</h2>
        </div>
        <div className="space-y-2">
          {list.length === 0 && <p className="text-xs text-slate-400">Belum ada {role}.</p>}
          {list.map((p) => {
            const shop = merchants.find((m) => m.owner_id === p.id);
            return (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {role === "merchant" ? shop?.shop_name || p.full_name || "Merchant" : p.full_name || "Driver"}
                  </p>
                  <p className="text-[10px] text-slate-500">{p.phone || "-"} {shop?.category ? `• ${shop.category}` : ""}</p>
                </div>
                <button
                  onClick={() => verify(p.id, !p.is_verified)}
                  className={`shrink-0 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 ${p.is_verified ? "bg-emerald-50 text-emerald-600" : "bg-orange-500 text-white"}`}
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
    <div>
      <Header title="Verifikasi" subtitle="Merchant & driver baru" back />
      <div className="p-4 space-y-5">
        {loading && <p className="text-sm text-slate-500">Memuat...</p>}
        {!loading && renderList("merchant")}
        {!loading && renderList("driver")}
      </div>
    </div>
  );
}
