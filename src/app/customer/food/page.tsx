import { createClient } from "@/lib/supabase/server";
import FoodListClient from "./food-client";
import type { Merchant, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function FoodListPage({
  searchParams,
}: {
  searchParams: { category?: string };
}) {
  const supabase = await createClient();
  const [{ data: merchants }, { data: products }] = await Promise.all([
    supabase.from("merchants").select("*").eq("is_open", true).order("created_at", { ascending: false }),
    supabase.from("products").select("*").eq("is_available", true),
  ]);

  return (
    <FoodListClient
      merchants={(merchants as Merchant[]) || []}
      products={(products as Product[]) || []}
      initialCategory={searchParams.category}
    />
  );
}
