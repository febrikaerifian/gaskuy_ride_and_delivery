"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bike, Eye, EyeOff, ArrowRight, Mail, Lock, ShieldCheck, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AuthScreen({ signedIn = false }: { signedIn?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needVerify, setNeedVerify] = useState(false);
  const [resending, setResending] = useState(false);

  const goToRole = async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    const role = profile?.role || "customer";
    const dest = role === "admin" ? "/admin" : role === "driver" ? "/driver" : role === "merchant" ? "/merchant" : "/customer";
    router.push(dest);
    router.refresh();
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNeedVerify(false);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = (error.message || "").toLowerCase();
      if (msg.includes("email not confirmed")) {
        setNeedVerify(true);
        setError("Email belum dikonfirmasi. Cek inbox/spam email kamu lalu klik link konfirmasi, baru login.");
      } else if (msg.includes("invalid login credentials")) {
        setError("Email atau password tidak sesuai. Pastikan akun sudah terdaftar dan password benar.");
      } else {
        setError(`Gagal masuk: ${error.message}`);
      }
      setLoading(false);
      return;
    }
    await goToRole();
  };

  const resendVerification = async () => {
    setResending(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setError(error ? `Gagal kirim ulang: ${error.message}` : "Email verifikasi dikirim ulang. Cek inbox/spam.");
    setResending(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <div className="relative bg-gradient-to-b from-[#FDE68A] via-[#FDBA74] to-[#F97316] pt-10 pb-16 rounded-b-[36px] overflow-hidden">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/20" />
        <div className="absolute -left-16 top-16 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute right-8 bottom-4 h-16 w-16 rounded-full bg-emerald-400/30 blur-xl" />

        <div className="relative flex flex-col items-center px-6">
          <div className="w-[76px] h-[76px] rounded-3xl bg-white shadow-lg flex items-center justify-center text-orange-500 mb-4 -rotate-3">
            <Bike size={40} strokeWidth={2.2} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
            Gas<span className="text-amber-100">Kuy</span>
          </h1>
          <p className="text-sm font-medium text-white/95 mt-1 text-center">
            Jajan & Kirim Paket Sekota, Tinggal Gas!
          </p>
          <div className="mt-5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/25 backdrop-blur-sm px-3 py-1 text-[11px] font-medium text-white">
              <Zap size={12} /> Cepat
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/25 backdrop-blur-sm px-3 py-1 text-[11px] font-medium text-white">
              <ShieldCheck size={12} /> Aman
            </span>
          </div>
        </div>
      </div>

      <div className="relative -mt-8 flex-1 bg-white rounded-t-[32px] px-6 pt-7 pb-8 shadow-[0_-8px_30px_rgba(15,23,42,0.07)]">
        {signedIn ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Selamat datang kembali!</h2>
              <p className="text-sm text-slate-500 mt-1">Kamu sudah masuk ke akun GasKuy.</p>
            </div>
            <button
              onClick={goToRole}
              className="w-full bg-cta-gradient text-white font-bold rounded-2xl py-4 text-sm shadow-md flex items-center justify-center gap-2"
            >
              Buka Aplikasi <ArrowRight size={18} />
            </button>
            <Link href="/login" className="block text-center text-sm font-medium text-slate-500">
              Ganti akun
            </Link>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-bold text-slate-900">Masuk ke GasKuy</h2>
            <p className="text-xs text-slate-500 mt-1 mb-6">Masuk untuk pesan GasRide, GasFood & GasSend</p>

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email</label>
                <div className="flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200/80 px-4 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
                  <Mail size={17} className="text-slate-400 shrink-0" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full bg-transparent py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
                <div className="flex items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200/80 px-4 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
                  <Lock size={17} className="text-slate-400 shrink-0" />
                  <input
                    type={show ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full bg-transparent py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button type="button" onClick={() => setShow((s) => !s)} className="text-slate-400">
                    {show ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-2xl px-4 py-3">
                  <p>{error}</p>
                  {needVerify && (
                    <button
                      type="button"
                      onClick={resendVerification}
                      disabled={resending}
                      className="mt-2 font-bold text-orange-600 underline disabled:opacity-50"
                    >
                      {resending ? "Mengirim..." : "Kirim ulang email verifikasi"}
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-cta-gradient text-white font-bold rounded-2xl py-4 text-sm shadow-md disabled:opacity-60 mt-2"
              >
                {loading ? "Memproses..." : "Masuk Sekarang"}
              </button>
            </form>

            <p className="text-sm text-center text-slate-500 mt-6">
              Belum punya akun?{" "}
              <Link href="/register" className="text-orange-600 font-bold">
                Daftar di sini
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
