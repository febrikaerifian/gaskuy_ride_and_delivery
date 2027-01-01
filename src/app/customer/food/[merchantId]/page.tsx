import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Header from "@/components/Header";
import { MapPin, Store } from "lucide-react";
import MenuClient from "./menu-client";
import type { Merchant, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MerchantMenuPage({
  params,
}: {
  params: { merchantId: string };
}) {
  const supabase = await createClient();
  const { data: merchant } = await supabase
    .from("merchants")
    .select("*")
    .eq("id", params.merchantId)
    .single();
  if (!merchant) notFound();

  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("merchant_id", params.merchantId)
    .eq("is_available", true)
    .order("created_at", { ascending: false });

  const m = merchant as Merchant;

  return (
    <div>
      <Header title={m.shop_name} subtitle={m.category || "GasFood & GasCake"} back />
      <div className="relative h-40 bg-orange-100">
        <div className="w-full h-full flex items-center justify-center text-orange-300">
          <Store size={48} />
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 pt-10">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-white font-bold text-lg leading-tight truncate">{m.shop_name}</p>
              <p className="text-white/85 text-[11px] flex items-center gap-1 mt-0.5 truncate">
                <MapPin size={11} /> {m.address || "Bondowoso"}
              </p>
            </div>
            <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${m.is_open ? "bg-emerald-500 text-white" : "bg-slate-700 text-white"}`}>
              {m.is_open ? "Buka" : "Tutup"}
            </span>
          </div>
        </div>
      </div>

      <MenuClient merchant={m} products={(products as Product[]) || []} />
    </div>
  );
}
