"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { createClient } from "@/lib/supabase/client";
import { formatIDR } from "@/lib/utils";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import type { Product } from "@/lib/types";
import SmartImage, { FallbackIcons } from "@/components/SmartImage";

type Form = {
  id?: string;
  name: string;
  description: string;
  price: string;
  promo_price: string;
  is_promo_active: boolean;
  image_url: string;
  is_available: boolean;
};

const empty: Form = { name: "", description: "", price: "", promo_price: "", is_promo_active: false, image_url: "", is_available: true };

export default function MerchantProductsPage() {
  const [merchantId, setMerchantId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Form>(empty);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: merchant } = await supabase.from("merchants").select("id").eq("owner_id", user.id).maybeSingle();
    if (!merchant) { setLoading(false); return; }
    setMerchantId(merchant.id);
    const { data } = await supabase.from("products").select("*").eq("merchant_id", merchant.id).order("created_at", { ascending: false });
    setProducts((data as Product[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(empty); setErr(null); setShowForm(true); };
  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      promo_price: p.promo_price != null ? String(p.promo_price) : "",
      is_promo_active: p.is_promo_active,
      image_url: p.image_url || "",
      is_available: p.is_available,
    });
    setErr(null);
    setShowForm(true);
  };

  const uploadImage = async (file: File) => {
    if (!merchantId) return;
    setUploading(true);
    const supabase = createClient();
    const ext = file.name.split(".").pop() || "jpg";
    const path = `products/${merchantId}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("gaskuy-assets").upload(path, file, { upsert: true });
    if (error) { setErr(error.message); setUploading(false); return; }
    const { data } = supabase.storage.from("gaskuy-assets").getPublicUrl(path);
    setForm((f) => ({ ...f, image_url: data.publicUrl }));
    setUploading(false);
  };

  const save = async () => {
    if (!merchantId) { setErr("Buat profil toko dulu."); return; }
    if (!form.name || !form.price) { setErr("Nama dan harga wajib diisi."); return; }
    setSaving(true); setErr(null);
    const supabase = createClient();
    const payload = {
      merchant_id: merchantId,
      name: form.name,
      description: form.description || null,
      price: Number(form.price),
      promo_price: form.promo_price ? Number(form.promo_price) : null,
      is_promo_active: form.is_promo_active && !!form.promo_price,
      image_url: form.image_url || null,
      is_available: form.is_available,
    };
    const q = form.id
      ? supabase.from("products").update(payload).eq("id", form.id)
      : supabase.from("products").insert(payload);
    const { error } = await q;
    if (error) setErr(error.message);
    else { setShowForm(false); await load(); }
    setSaving(false);
  };

  const remove = async (id: string) => {
    if (!confirm("Hapus produk ini?")) return;
    const supabase = createClient();
    await supabase.from("products").delete().eq("id", id);
    await load();
  };

  return (
    <div>
      <Header title="Produk Saya" subtitle="Kelola menu & promo" right={
        <button onClick={openNew} className="bg-white/20 hover:bg-white/30 rounded-xl p-2"><Plus size={18} /></button>
      } />
      <div className="p-4 space-y-3">
        {!loading && !merchantId && (
          <div className="bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl p-4 text-sm">
            Anda belum membuat profil toko. Buka menu <b>Toko</b> untuk membuatnya terlebih dahulu.
          </div>
        )}
        {loading && <p className="text-sm text-slate-500">Memuat produk...</p>}
        {!loading && merchantId && products.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center text-sm text-slate-500">
            Belum ada produk. Tambahkan menu pertamamu.
          </div>
        )}
        {products.map((p) => {
          const price = p.is_promo_active && p.promo_price ? p.promo_price : p.price;
          return (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 flex gap-3">
              <div className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center text-slate-300">
                <SmartImage src={p.image_url} alt={p.name} className="w-full h-full" fallbackIcon={FallbackIcons.UtensilsCrossed} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 truncate">{p.name}</p>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600"><Pencil size={14} /></button>
                    <button onClick={() => remove(p.id)} className="p-1.5 rounded-lg bg-red-50 text-red-500"><Trash2 size={14} /></button>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 line-clamp-1">{p.description || "Tanpa deskripsi"}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm font-bold text-orange-500">{formatIDR(price)}</span>
                  {p.is_promo_active && p.promo_price && (
                    <span className="text-[10px] text-slate-400 line-through">{formatIDR(p.price)}</span>
                  )}
                </div>
                <div className="mt-1 flex gap-1.5">
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-medium ${p.is_available ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}>
                    {p.is_available ? "Tersedia" : "Habis"}
                  </span>
                  {p.is_promo_active && p.promo_price && (
                    <span className="text-[9px] px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-500">PROMO</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {merchantId && (
        <button onClick={openNew} className="fixed bottom-20 right-1/2 translate-x-[calc(240px-1rem)] max-[520px]:right-4 max-[520px]:translate-x-0 w-14 h-14 rounded-full bg-orange-500 text-white shadow-lg flex items-center justify-center z-30">
          <Plus size={24} />
        </button>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowForm(false)} />
          <div className="relative w-full max-w-[480px] bg-white rounded-t-3xl p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900">{form.id ? "Edit Produk" : "Tambah Produk"}</h3>
              <button onClick={() => setShowForm(false)} className="p-1 text-slate-400"><X size={20} /></button>
            </div>
            <div className="space-y-3">
              <Field label="Nama produk *">
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="Nama menu" />
              </Field>
              <Field label="Deskripsi">
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" rows={2} placeholder="Deskripsi singkat" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Harga (Rp) *">
                  <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input" placeholder="15000" />
                </Field>
                <Field label="Harga promo (Rp)">
                  <input type="number" value={form.promo_price} onChange={(e) => setForm({ ...form, promo_price: e.target.value })} className="input" placeholder="12000" />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.is_promo_active} onChange={(e) => setForm({ ...form, is_promo_active: e.target.checked })} className="accent-orange-500 w-4 h-4" />
                Aktifkan promo (harga coret)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} className="accent-emerald-500 w-4 h-4" />
                Tersedia
              </label>
              <div>
                <p className="block text-xs font-medium text-slate-600 mb-1">Foto produk</p>
                {form.image_url && (
                  <SmartImage src={form.image_url} alt="Preview" className="w-full h-36 rounded-xl mb-2" fallbackIcon={FallbackIcons.UtensilsCrossed} />
                )}
                <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])} className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-orange-50 file:text-orange-600 file:font-semibold" />
                {uploading && <p className="text-[10px] text-slate-400 mt-1">Mengunggah...</p>}
              </div>
              {err && <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{err}</div>}
              <button onClick={save} disabled={saving} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl py-3 text-sm disabled:opacity-60">
                {saving ? "Menyimpan..." : "Simpan Produk"}
              </button>
            </div>
          </div>
        </div>
      )}
      <style jsx>{`
        .input { width: 100%; border-radius: 0.75rem; border: 1px solid #e2e8f0; background: white; padding: 0.625rem 0.75rem; font-size: 0.875rem; outline: none; }
        .input:focus { box-shadow: 0 0 0 2px rgba(251,146,60,0.3); border-color: #fb923c; }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>{children}</div>;
}
