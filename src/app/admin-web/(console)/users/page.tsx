"use client";

import { useCallback, useEffect, useState } from "react";
import { UserPlus, RefreshCw, BadgeCheck, Shield, Mail, Lock, User, Phone, AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { loadAdminData, type AdminData } from "@/lib/admin-data";

const ROLES = ["customer", "driver", "merchant", "admin"];

export default function AdminUsersWebPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [form, setForm] = useState({ full_name: "", email: "", password: "", phone: "", role: "driver" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const load = useCallback(async () => setData(await loadAdminData()), []);
  useEffect(() => { load(); }, [load]);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setOk(null);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    try {
      const res = await fetch(`${url}/auth/v1/signup`, {
        method: "POST",
        headers: { apikey: key!, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
          options: {
            data: {
              app_source: "gaskuy",
              full_name: form.full_name.trim(),
              phone: form.phone.trim(),
              role: form.role,
            },
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.msg || json.error_description || json.error || "Gagal membuat user";
        setErr(msg === "over_email_send_rate_limit" ? "Batas kirim email Supabase tercapai. Tunggu sebentar atau nonaktifkan email confirmation di Supabase Auth." : msg);
      } else {
        setOk(`User ${form.email} berhasil dibuat (role ${form.role}). ${json.session ? "Langsung aktif." : "Jika email confirmation aktif, minta user konfirmasi email dulu sebelum login."}`);
        setForm({ full_name: "", email: "", password: "", phone: "", role: "driver" });
        await load();
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal menghubungi Supabase");
    }
    setBusy(false);
  };

  const patchProfile = async (id: string, patch: Record<string, unknown>) => {
    setErr(null);
    const supabase = createClient();
    const { data, error } = await supabase.from("profiles").update(patch).eq("id", id).select("id");
    if (error) setErr(error.message);
    else if (!data || data.length === 0) setErr("RLS menolak update profiles. Jalankan SQL policy admin di Supabase.");
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Kelola User & Admin</h1>
          <p className="text-xs text-slate-500 mt-0.5">Buat akun baru beserta password, ubah role, dan status verifikasi.</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"><RefreshCw size={14} /> Refresh</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <h2 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2"><UserPlus size={17} className="text-orange-500" /> Buat User / Admin Baru</h2>
          <p className="text-[11px] text-slate-500 mb-4">Akun dibuat langsung di Supabase Auth dengan role pilihan.</p>
          <form onSubmit={createUser} className="space-y-3">
            <Field icon={User} label="Nama Lengkap" value={form.full_name} onChange={(v) => setForm((f) => ({ ...f, full_name: v }))} placeholder="Contoh: Alif Farras" required />
            <Field icon={Phone} label="No. HP" value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} placeholder="08123456789" />
            <Field icon={Mail} label="Email" type="email" value={form.email} onChange={(v) => setForm((f) => ({ ...f, email: v }))} placeholder="nama@gmail.com" required />
            <Field icon={Lock} label="Password" type="password" value={form.password} onChange={(v) => setForm((f) => ({ ...f, password: v }))} placeholder="Min. 6 karakter" required minLength={6} />
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Role</label>
              <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs bg-white focus:outline-none focus:border-orange-400">
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            {err && <p className="text-[11px] text-red-600 bg-red-50 rounded-xl px-3 py-2 flex items-start gap-1.5"><AlertCircle size={13} className="shrink-0 mt-0.5" /> {err}</p>}
            {ok && <p className="text-[11px] text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2 flex items-start gap-1.5"><CheckCircle2 size={13} className="shrink-0 mt-0.5" /> {ok}</p>}
            <button type="submit" disabled={busy} className="w-full bg-cta-gradient text-white font-bold rounded-xl py-3 text-xs disabled:opacity-60">{busy ? "Membuat..." : "Buat Akun"}</button>
          </form>
          <p className="text-[10px] text-slate-400 mt-4">Catatan: untuk mengganti password akun yang sudah ada, gunakan Supabase Dashboard → Authentication → Users → Reset Password (membutuhkan service_role key).</p>
        </section>

        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Shield size={17} className="text-emerald-600" /> Daftar User ({data?.profiles.length || 0})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase">
                <tr><th className="px-4 py-3">Nama</th><th className="px-4 py-3">No. HP</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Verifikasi</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.profiles || []).map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{p.full_name || "-"}<p className="text-[10px] font-mono text-slate-400">{p.id.slice(0, 8)}</p></td>
                    <td className="px-4 py-3 text-slate-500">{p.phone || "-"}</td>
                    <td className="px-4 py-3">
                      <select value={p.role} onChange={(e) => patchProfile(p.id, { role: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] capitalize focus:outline-none focus:border-orange-400">
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => patchProfile(p.id, { is_verified: !p.is_verified })} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold ${p.is_verified ? "bg-emerald-50 text-emerald-700" : "bg-orange-500 text-white"}`}>
                        <BadgeCheck size={12} /> {p.is_verified ? "Terverifikasi" : "Verifikasi"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

function Field({ icon: Icon, label, value, onChange, placeholder, required, type = "text", minLength }: {
  icon: typeof User; label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; type?: string; minLength?: number;
}) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 mb-1">{label}</label>
      <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 focus-within:border-orange-400">
        <Icon size={14} className="text-slate-400" />
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} minLength={minLength} className="w-full bg-transparent py-2.5 text-xs focus:outline-none" />
      </div>
    </div>
  );
}
