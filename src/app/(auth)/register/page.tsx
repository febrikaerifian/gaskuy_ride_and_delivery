"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bike, Eye, EyeOff, User, Store, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const roles = [
  { value: "customer", label: "Customer", desc: "Pesan semua layanan", icon: User },
  { value: "merchant", label: "Merchant", desc: "Jualan di GasKuy", icon: Store },
  { value: "driver", label: "Driver", desc: "Antar pesanan", icon: Bike },
] as const;

type RoleValue = (typeof roles)[number]["value"];

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleValue>("customer");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null); setInfo(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { app_source: "gaskuy", full_name: fullName, phone, role } },
    });
    if (error) { setError(error.message); setLoading(false); return; }
    if (data.user?.identities?.length === 0) {
      setError("Email ini sudah terdaftar. Silakan login atau gunakan email lain.");
      setLoading(false);
      return;
    }
    if (data.session) {
      router.push(role === "driver" ? "/driver" : role === "merchant" ? "/merchant" : "/customer");
      router.refresh();
      return;
    }
    setInfo("Akun dibuat. Cek inbox/spam email kamu dan klik link konfirmasi dulu, lalu login.");
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <div className="relative bg-gradient-to-b from-[#FDE68A] via-[#FDBA74] to-[#F97316] pt-9 pb-14 rounded-b-[36px] overflow-hidden">
        <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/20" />
        <div className="relative flex flex-col items-center px-6">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-md flex items-center justify-center text-orange-500 mb-3 -rotate-3">
            <Bike size={28} />
          </div>
          <h1 className="text-2xl font-extrabold text-white">Daftar GasKuy</h1>
          <p className="text-xs text-white/90 mt-1">Buat akun dan mulai gas!</p>
        </div>
      </div>

      <div className="relative -mt-7 flex-1 bg-white rounded-t-[32px] px-6 pt-6 pb-8">
        <form onSubmit={onSubmit} className="space-y-3">
          <Field label="Nama Lengkap">
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" placeholder="Nama kamu" />
          </Field>
          <Field label="Nomor WhatsApp">
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="input" placeholder="08xxxxxxxxxx" />
          </Field>
          <Field label="Email">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="nama@email.com" />
          </Field>
          <Field label="Password">
            <div className="relative">
              <input type={show ? "text" : "password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="input pr-10" placeholder="Min. 6 karakter" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </Field>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">Daftar sebagai</label>
            <div className="grid grid-cols-3 gap-2">
              {roles.map((r) => {
                const Icon = r.icon;
                const active = role === r.value;
                return (
                  <button type="button" key={r.value} onClick={() => setRole(r.value)}
                    className={`rounded-2xl border-2 p-2.5 flex flex-col items-center gap-1 text-center transition-all ${active ? "border-orange-500 bg-orange-50 text-orange-600" : "border-slate-100 bg-slate-50 text-slate-500"}`}>
                    <Icon size={20} />
                    <span className="text-[11px] font-bold">{r.label}</span>
                    <span className="text-[9px] leading-tight text-slate-400">{r.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">{error}</div>}
          {info && <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-2xl px-4 py-3">{info}</div>}

          <button type="submit" disabled={loading} className="w-full bg-cta-gradient text-white font-bold rounded-2xl py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-60 mt-1">
            {loading ? "Mendaftar..." : "Daftar Sekarang"} <ArrowRight size={17} />
          </button>
        </form>
        <p className="text-sm text-center text-slate-500 mt-5">
          Sudah punya akun? <Link href="/login" className="text-orange-600 font-bold">Masuk</Link>
        </p>
      </div>
      <style jsx>{`
        .input { width: 100%; border-radius: 1rem; border: 1px solid #e2e8f0; background: #f8fafc; padding: 0.75rem 1rem; font-size: 0.875rem; outline: none; }
        .input:focus { border-color: #fb923c; box-shadow: 0 0 0 3px rgba(251,146,60,0.14); background: white; }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</label>{children}</div>;
}
