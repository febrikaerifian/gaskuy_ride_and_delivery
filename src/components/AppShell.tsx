"use client";

import { usePathname } from "next/navigation";
import { CartProvider } from "@/components/CartContext";
import { LocationProvider } from "@/components/LocationContext";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const isWebAdmin = pathname.startsWith("/admin-web");
  return (
    <CartProvider>
      <LocationProvider>
        {isWebAdmin ? (
          children
        ) : (
          <div className="mx-auto min-h-screen max-w-[480px] bg-[#F8FAFC] shadow-sm relative">{children}</div>
        )}
      </LocationProvider>
    </CartProvider>
  );
}
