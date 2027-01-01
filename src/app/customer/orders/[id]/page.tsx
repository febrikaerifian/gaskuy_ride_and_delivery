import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { unpackOrder } from "@/lib/gaskuy";
import Header from "@/components/Header";
import OrderTracker from "./tracker";
import type { Order, OrderItem, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CustomerOrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", params.id)
    .single();
  if (!order) notFound();
  const o = order as Order;
  if (!profile || o.customer_id !== profile.id) notFound();

  const { pickupAddress, meta } = unpackOrder(o);

  let driver: { id: string; full_name: string | null; phone: string | null } | null = null;
  if (o.driver_id) {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, phone")
      .eq("id", o.driver_id)
      .single();
    driver = (data as { id: string; full_name: string | null; phone: string | null }) || null;
  }

  let merchantName: string | null = null;
  if (o.merchant_id) {
    const { data } = await supabase.from("merchants").select("shop_name").eq("id", o.merchant_id).single();
    merchantName = (data as { shop_name: string } | null)?.shop_name || null;
  }

  let itemLines: { name: string; price: number; quantity: number; subtotal: number }[] = [];
  if (meta.items?.length) {
    itemLines = meta.items.map((it) => ({ name: it.name, price: it.price, quantity: it.quantity, subtotal: it.price * it.quantity }));
  } else {
    const [{ data: rawItems }, { data: products }] = await Promise.all([
      supabase.from("order_items").select("*").eq("order_id", o.id),
      supabase.from("products").select("*"),
    ]);
    const map = new Map(((products as Product[]) || []).map((p) => [p.id, p]));
    itemLines = ((rawItems as OrderItem[]) || []).map((it) => {
      const p = map.get(it.product_id);
      const price = p ? (p.is_promo_active && p.promo_price ? p.promo_price : p.price) : 0;
      return { name: p?.name || "Produk", price, quantity: it.quantity, subtotal: price * it.quantity };
    });
  }

  return (
    <div className="pb-6">
      <Header title="Lacak Pesanan" subtitle={`#${o.id.slice(0, 8).toUpperCase()}`} back />
      <OrderTracker
        initialOrder={o}
        initialPickupAddress={pickupAddress}
        initialMeta={meta}
        initialDriver={driver}
        merchantName={merchantName}
        itemLines={itemLines}
      />
    </div>
  );
}
