"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { createClient } from "@/lib/supabase/client";
import { Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import SmartImage, { FallbackIcons } from "@/components/SmartImage";
import type { Banner } from "@/lib/types";

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase.from("banners").select("*").order("created_at", { ascending: false });
    setBanners((data as Banner[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!file) { setErr("Pilih gambar banner."); return; }
    setSaving(true); setErr(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop() || "jpg";
    const path = `banners/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("gaskuy-assets").upload(path, file, { upsert: true });
    if (upErr) { setErr(upErr.message); setSaving(false); return; }
    const { data: pub } = supabase.storage.from("gaskuy-assets").getPublicUrl(path);
    const { error } = await supabase.from("banners").insert({
      title: title || null,
      image_url: pub.publicUrl,
      is_active: true,
      source_type: "company",
      merchant_id: null,
    });
    if (error) setErr(error.message);
    else { setTitle(""); setFile(null); await load(); }
    setSaving(false);
  };

  const toggle = async (b: Banner) => {
    const supabase = createClient();
    await supabase.from("banners").update({ is_active: !b.is_active }).eq("id", b.id);
    await load();
  };

  const remove = async (id: string) => {
    if (!confirm("Hapus banner ini?")) return;
    const supabase = createClient();
    await supabase.from("banners").delete().eq("id", id);
    await load();
  };

  return (
    <div>
      <Header title="Kelola Banner" subtitle="Promo halaman utama" back />
      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <p className="text-sm font-semibold text-slate-900">Tambah Banner Baru</p>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul banner (opsional)" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/50" />
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-orange-50 file:text-orange-600 file:font-semibold" />
          {err && <p className="text-xs text-red-600">{err}</p>}
          <button onClick={add} disabled={saving} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl py-2.5 text-sm flex items-center justify-center gap-2 disabled:opacity-60">
            <Plus size={16} /> {saving ? "Menyimpan..." : "Tambah Banner"}
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-900">Daftar Banner</p>
          {loading && <p className="text-sm text-slate-500">Memuat...</p>}
          {!loading && banners.length === 0 && <p className="text-sm text-slate-500">Belum ada banner.</p>}
          {banners.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <SmartImage src={b.image_url} alt={b.title || "Banner"} className="w-full h-32" fallbackIcon={FallbackIcons.ImageIcon} tone="orange" />
              <div className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{b.title || "(Tanpa judul)"}</p>
                  <p className="text-[10px] text-slate-400">{b.source_type === "company" ? "Company" : "Merchant"} • {b.is_active ? "Aktif" : "Nonaktif"}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => toggle(b)} className={`p-1.5 rounded-lg ${b.is_active ? "text-emerald-600 bg-emerald-50" : "text-slate-400 bg-slate-100"}`}>
                    {b.is_active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                  </button>
                  <button onClick={() => remove(b.id)} className="p-1.5 rounded-lg text-red-500 bg-red-50"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
