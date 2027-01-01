import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import CustomerHomeClient from "./home-client";
import type { Banner, Merchant, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CustomerHome() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const [{ data: merchants }, { data: banners }, { data: products }] = await Promise.all([
    supabase.from("merchants").select("*").eq("is_open", true).order("created_at", { ascending: false }).limit(12),
    supabase.from("banners").select("*").eq("is_active", true).order("created_at", { ascending: false }).limit(5),
    supabase.from("products").select("*, merchants(shop_name)").eq("is_available", true).limit(20),
  ]);

  const promoProducts = ((products as unknown as (Product & { merchants: { shop_name: string } | null })[]) || []).map((p) => ({
    ...p,
    shop_name: p.merchants?.shop_name || null,
  }));

  return (
    <CustomerHomeClient
      name={profile?.full_name || "Pelanggan"}
      merchants={(merchants as Merchant[]) || []}
      banners={(banners as Banner[]) || []}
      promoProducts={promoProducts}
      userId={profile?.id || ""}
    />
  );
}
