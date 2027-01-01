"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Mail, Lock, Eye, EyeOff, Bike, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [needVerify, setNeedVerify] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") === "not_admin" ? "Akun ini bukan admin. Silakan login dengan akun admin." : null
  );

  const resendVerification = async () => {
    setResending(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setError(error ? `Gagal kirim ulang: ${error.message}` : "Email verifikasi dikirim ulang. Cek inbox/spam.");
    setResending(false);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNeedVerify(false);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      const msg = (signInError.message || "").toLowerCase();
      if (msg.includes("email not confirmed")) {
        setNeedVerify(true);
        setError("Email belum dikonfirmasi. Cek inbox/spam lalu klik link konfirmasi.");
      } else if (msg.includes("invalid login credentials")) {
        setError("Email atau password tidak sesuai.");
      } else {
        setError(`Gagal masuk: ${signInError.message}`);
      }
      setLoading(false);
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user?.id || "")
      .single();
    if (profile?.role !== "admin") {
      await supabase.auth.signOut();
      setError("Akun ini tidak memiliki akses admin.");
      setLoading(false);
      return;
    }
    router.replace("/admin-web");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8 text-white">
          <div className="w-12 h-12 rounded-2xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/30">
            <Bike size={26} />
          </div>
          <div>
            <p className="text-xl font-extrabold tracking-tight">GasKuy <span className="text-orange-400">Console</span></p>
            <p className="text-xs text-slate-400">Admin Web Dashboard</p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-7 shadow-2xl space-y-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 text-orange-600 px-3 py-1 text-[11px] font-bold mb-3">
              <ShieldCheck size={13} /> Khusus Administrator
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">Masuk Admin</h1>
            <p className="text-xs text-slate-500 mt-1">Kelola driver, transaksi, dan verifikasi GasKuy.</p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email Admin</label>
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
                <Mail size={16} className="text-slate-400" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@email.com" className="w-full bg-transparent py-3 text-sm focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
                <Lock size={16} className="text-slate-400" />
                <input type={show ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan password" className="w-full bg-transparent py-3 text-sm focus:outline-none" />
                <button type="button" onClick={() => setShow((v) => !v)} className="text-slate-400">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </div>
            {error && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">
                <p>{error}</p>
                {needVerify && (
                  <button type="button" onClick={resendVerification} disabled={resending} className="mt-2 font-bold text-orange-600 underline disabled:opacity-50">
                    {resending ? "Mengirim..." : "Kirim ulang email verifikasi"}
                  </button>
                )}
              </div>
            )}
            <button type="submit" disabled={loading} className="w-full bg-cta-gradient text-white font-bold rounded-xl py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-60">
              {loading ? "Memproses..." : "Masuk Console"} <ArrowRight size={16} />
            </button>
          </form>
        </div>
        <p className="text-center text-[11px] text-slate-500 mt-6">GasKuy Admin Console &copy; 2027</p>
      </div>
    </div>
  );
}
