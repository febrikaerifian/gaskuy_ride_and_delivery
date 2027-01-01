"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, MapPinned, ReceiptText, BadgeCheck, Users, LogOut, Bike, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/admin-web", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin-web/drivers", label: "Driver Live Map", icon: MapPinned },
  { href: "/admin-web/transactions", label: "Semua Transaksi", icon: ReceiptText },
  { href: "/admin-web/verifications", label: "Verifikasi", icon: BadgeCheck },
  { href: "/admin-web/users", label: "Kelola User", icon: Users },
];

export default function AdminShellNav({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/admin-web/login");
    router.refresh();
  };

  return (
    <aside className="w-64 shrink-0 bg-slate-950 text-slate-200 flex flex-col min-h-screen sticky top-0 h-screen">
      <div className="px-5 py-6 flex items-center gap-3 border-b border-slate-800">
        <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-white"><Bike size={22} /></div>
        <div className="min-w-0">
          <p className="font-extrabold text-white text-sm truncate">GasKuy Console</p>
          <p className="text-[10px] text-slate-400">Admin Web Dashboard</p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin-web" ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${active ? "bg-orange-500 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"}`}>
              <Icon size={17} /> {label}
            </Link>
          );
        })}
        <div className="pt-4 mt-3 border-t border-slate-800">
          <Link href="/admin" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white">
            <Smartphone size={17} /> Mobile Admin
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="flex items-center gap-2 text-xs">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-white font-bold">{name.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0">
            <p className="font-semibold text-white truncate">{name}</p>
            <p className="text-[10px] text-slate-400">Administrator</p>
          </div>
        </div>
        <button onClick={logout} className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold py-2.5">
          <LogOut size={14} /> Keluar
        </button>
      </div>
    </aside>
  );
}
