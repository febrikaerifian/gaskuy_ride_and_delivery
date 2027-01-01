"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import MapPicker from "@/components/MapPicker";
import { createClient } from "@/lib/supabase/client";
import { LogOut, Save, Store } from "lucide-react";
import SmartImage from "@/components/SmartImage";

type MerchantForm = {
  id?: string;
  shop_name: string;
  category: string;
  address: string;
  lat: number | null;
  lng: number | null;
  banner_url: string;
  is_open: boolean;
};

const empty: MerchantForm = {
  shop_name: "",
  category: "",
  address: "",
  lat: null,
  lng: null,
  banner_url: "",
  is_open: true,
};

export default function MerchantProfilePage() {
  const router = useRouter();
  const [form, setForm] = useState<MerchantForm>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }
      const { data } = await supabase.from("merchants").select("*").eq("owner_id", user.id).maybeSingle();
      if (data) {
        setForm({
          id: data.id,
          shop_name: data.shop_name || "",
          category: data.category || "",
          address: data.address || "",
                    lat: data.lat,
          lng: data.lng,
          banner_url: data.banner_url || "",
          is_open: data.is_open ?? true,
        });
      }
      setLoading(false);
    })();
  }, [router]);

  const uploadBanner = async (file: File) => {
    setUploading(true);
    setErr(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const ext = file.name.split(".").pop() || "jpg";
    const path = `merchants/${user.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("gaskuy-assets").upload(path, file, { upsert: true });
    if (error) { setErr(error.message); setUploading(false); return; }
    const { data } = supabase.storage.from("gaskuy-assets").getPublicUrl(path);
    setForm((f) => ({ ...f, banner_url: data.publicUrl }));
    setUploading(false);
  };

  const save = async () => {
    if (!form.shop_name) { setErr("Nama toko wajib diisi."); return; }
    setSaving(true);
    setErr(null); setMsg(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const payload = {
      owner_id: user.id,
      shop_name: form.shop_name,
      category: form.category || null,
      address: form.address || null,
      lat: form.lat,
      lng: form.lng,
      banner_url: form.banner_url || null,
      is_open: form.is_open,
    };
    const q = form.id
      ? supabase.from("merchants").update(payload).eq("id", form.id)
      : supabase.from("merchants").insert(payload);
    const { error } = await q;
    if (error) setErr(error.message);
    else { setMsg("Profil toko berhasil disimpan."); router.refresh(); }
    setSaving(false);
  };

  const signOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (loading) return <div><Header title="Profil Toko" /><div className="p-4 text-sm text-slate-500">Memuat...</div></div>;

  return (
    <div>
      <Header title="Profil Toko" subtitle="Atur informasi tokomu" />
      <div className="p-4 space-y-4 pb-8">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Store size={18} className="text-orange-500" />
            <h2 className="font-semibold text-sm text-slate-900">Informasi Toko</h2>
          </div>
          <Field label="Nama toko *">
            <input value={form.shop_name} onChange={(e) => setForm({ ...form, shop_name: e.target.value })} className="input" placeholder="Contoh: Dapur Bunda" />
          </Field>
          <Field label="Kategori">
            <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input" placeholder="Contoh: Kue, Minuman, Makanan" />
          </Field>
          <Field label="Alamat">
            <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" rows={2} placeholder="Alamat lengkap toko" />
          </Field>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">Toko buka</span>
            <button
              onClick={() => setForm({ ...form, is_open: !form.is_open })}
              className={`w-11 h-6 rounded-full transition-colors relative ${form.is_open ? "bg-emerald-500" : "bg-slate-300"}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${form.is_open ? "left-5" : "left-0.5"}`} />
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-700">Banner / Foto Toko</p>
          {form.banner_url && (
            <SmartImage src={form.banner_url} alt="Banner" className="w-full h-36 rounded-xl" />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => e.target.files?.[0] && uploadBanner(e.target.files[0])}
            className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-orange-50 file:text-orange-600 file:font-semibold"
          />
          {uploading && <p className="text-[10px] text-slate-400">Mengunggah...</p>}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2">
          <p className="text-xs font-semibold text-slate-700">Lokasi Toko (untuk hitung ongkir)</p>
          <MapPicker
            value={form.lat && form.lng ? { lat: form.lat, lng: form.lng } : null}
            onChange={(v) => setForm({ ...form, lat: v?.lat ?? null, lng: v?.lng ?? null })}
            height={220}
            label="Ketuk peta untuk menentukan lokasi toko"
          />
          {form.lat && <p className="text-[10px] text-slate-400">Koordinat: {form.lat.toFixed(5)}, {form.lng?.toFixed(5)}</p>}
        </div>

        {err && <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{err}</div>}
        {msg && <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">{msg}</div>}

        <button onClick={save} disabled={saving} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-60">
          <Save size={16} /> {saving ? "Menyimpan..." : "Simpan Profil Toko"}
        </button>

        <button onClick={signOut} className="w-full flex items-center justify-center gap-2 bg-white border border-red-200 text-red-600 font-semibold rounded-xl py-3 text-sm">
          <LogOut size={16} /> Keluar
        </button>
      </div>
      <style jsx>{`
        .input {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid #e2e8f0;
          background: white;
          padding: 0.625rem 0.75rem;
          font-size: 0.875rem;
          outline: none;
        }
        .input:focus {
          box-shadow: 0 0 0 2px rgba(251,146,60,0.3);
          border-color: #fb923c;
        }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      {children}
    </div>
  );
}
