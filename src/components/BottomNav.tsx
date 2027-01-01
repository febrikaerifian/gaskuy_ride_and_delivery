"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ClipboardList,
  User,
  Store,
  Package,
  Bike,
  LayoutDashboard,
  BadgeCheck,
  Image as ImageIcon,
  FilePlus,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/types";
import { useCart } from "./CartContext";

type NavItem = { href: string; label: string; icon: LucideIcon; cart?: boolean };

const navByRole: Record<Role, NavItem[]> = {
  customer: [
    { href: "/customer", label: "Beranda", icon: Home },
    { href: "/customer/orders", label: "Pesanan", icon: ClipboardList },
    { href: "/customer/cart", label: "Keranjang", icon: ShoppingCart, cart: true },
    { href: "/customer/profile", label: "Profil", icon: User },
  ],
  merchant: [
    { href: "/merchant", label: "Beranda", icon: LayoutDashboard },
    { href: "/merchant/products", label: "Produk", icon: Store },
    { href: "/merchant/orders", label: "Pesanan", icon: ClipboardList },
    { href: "/merchant/profile", label: "Toko", icon: User },
  ],
  driver: [
    { href: "/driver", label: "Radar", icon: Bike },
    { href: "/driver/active", label: "Aktif", icon: Package },
    { href: "/driver/profile", label: "Profil", icon: User },
  ],
  admin: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/banners", label: "Banner", icon: ImageIcon },
    { href: "/admin/verifications", label: "Verifikasi", icon: BadgeCheck },
    { href: "/admin/manual-order", label: "Manual", icon: FilePlus },
  ],
};

export default function BottomNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const { count } = useCart();
  const items = navByRole[role];
  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white/95 backdrop-blur-md border-t border-slate-200/80 z-40 rounded-t-3xl shadow-[0_-6px_24px_rgba(15,23,42,0.06)]">
      <div className="flex items-stretch justify-around h-[68px] px-2 pb-[env(safe-area-inset-bottom)]">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.href === `/${role}` ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-1 flex-1 relative"
            >
              {active && <span className="absolute -top-0.5 h-1 w-7 rounded-full bg-orange-500" />}
              <div
                className={`relative flex items-center justify-center w-10 h-8 rounded-xl transition-all ${
                  active ? "bg-orange-50 text-orange-500" : "text-slate-400"
                }`}
              >
                <Icon size={21} strokeWidth={active ? 2.3 : 1.9} />
                {item.cart && count > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-emerald-500 text-white text-[9px] font-bold flex items-center justify-center shadow-sm">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </div>
              <span className={`text-[10px] font-medium ${active ? "text-orange-600" : "text-slate-400"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
