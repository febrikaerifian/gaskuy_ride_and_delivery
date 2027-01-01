import { createClient } from "@/lib/supabase/client";
import { calculateDeliveryFee } from "@/lib/utils";
import type { OrderMeta, ServiceType } from "@/lib/types";

export const BONDOWOSO_CENTER = { lat: -7.9135, lng: 113.8214 };

export const POPULAR_POINTS = [
  { name: "Alun-Alun Bondowoso", lat: -7.9135, lng: 113.8214 },
  { name: "RSUD dr. H. Koesnadi", lat: -7.91887, lng: 113.81461 },
  { name: "Terminal Bondowoso", lat: -7.91581, lng: 113.83168 },
  { name: "Stasiun / Museum Kereta", lat: -7.9162, lng: 113.8302 },
  { name: "Pasar Tanjung", lat: -7.9121, lng: 113.8235 },
  { name: "Kampus UEB", lat: -7.9089, lng: 113.8157 },
];

const META_TAG = " ⟦GK:";

export function packPickupAddress(address: string | null, meta: OrderMeta): string {
  return `${address || POPULAR_POINTS[0].name}${META_TAG}${JSON.stringify(meta)}⟧`;
}

export function unpackOrder(row: {
  pickup_address: string | null;
  order_type: string;
  recipient_name?: string | null;
  recipient_phone?: string | null;
}): { pickupAddress: string; meta: OrderMeta } {
  const raw = row.pickup_address || "";
  let pickupAddress = raw;
  let meta: OrderMeta | null = null;
  const idx = raw.indexOf(META_TAG);
  if (idx !== -1) {
    pickupAddress = raw.slice(0, idx);
    const json = raw.slice(idx + META_TAG.length).replace(/⟧$/, "");
    try {
      meta = JSON.parse(json) as OrderMeta;
    } catch {
      meta = null;
    }
  }
  if (!meta) {
    const service: ServiceType =
      row.order_type === "food" ? "food" : row.order_type === "ride" ? "ride" : "send";
    meta = { service, recipientName: row.recipient_name || undefined, recipientPhone: row.recipient_phone || undefined };
  }
  return { pickupAddress, meta };
}

export function serviceOf(order: { order_type: string; pickup_address: string | null }): ServiceType {
  return unpackOrder(order).meta.service;
}

export function serviceLabel(service: ServiceType): string {
  return service === "ride" ? "GasRide" : service === "food" ? "GasFood" : "GasSend";
}

export const PROMO_CODES: Record<string, { label: string; percent: number; min: number }> = {
  GASKUY10: { label: "Diskon 10%", percent: 10, min: 15000 },
  HEMAT5: { label: "Diskon 5%", percent: 5, min: 0 },
  BONDOWOSO: { label: "Diskon 15%", percent: 15, min: 30000 },
};

export function estimateEtaMinutes(distanceKm: number): number {
  return Math.max(5, Math.round((distanceKm / 18) * 60 + 4));
}

export function estimateEtaLabel(minutes: number): string {
  return `${minutes}–${minutes + 5} menit`;
}

export function driverPlate(seed: string): string {
  let n = 0;
  for (let i = 0; i < seed.length; i++) n = (n * 31 + seed.charCodeAt(i)) % 9999;
  const num = String(1000 + (n % 9000));
  return `AB ${num} GK`;
}

export function distanceBetween(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
) {
  return calculateDeliveryFee(a.lat, a.lng, b.lat, b.lng);
}

export async function createServiceOrder(input: {
  service: ServiceType;
  customerId: string;
  pickup: { lat: number; lng: number; name?: string; address?: string };
  dest: { lat: number; lng: number; name?: string; address?: string };
  notes?: string;
  paymentMethod: "cash" | "qris";
  merchantId?: string | null;
  items?: OrderMeta["items"];
  subtotal?: number;
  promoCode?: string;
  discount?: number;
  recipientName?: string;
  recipientPhone?: string;
  packageDesc?: string;
  distanceKm?: number;
  deliveryFee?: number;
}) {
  const supabase = createClient();
  const quote = distanceBetween(input.pickup, input.dest);
  const distanceKm = input.distanceKm ?? quote.distanceKm;
  const deliveryFee = input.deliveryFee ?? quote.fee;
  const subtotal = input.subtotal ?? 0;
  const discount = input.discount ?? 0;
  const total = Math.max(0, subtotal - discount) + deliveryFee;
  // DB constraint allows only food|express (see orders_order_type_check). Keep real service in packed meta.
  const orderTypeCandidates = input.service === "food"
    ? ["food", "express"]
    : ["express", "food"];
  const orderType = orderTypeCandidates[0];

  const meta: OrderMeta = {
    service: input.service,
    pickupName: input.pickup.name,
    destName: input.dest.name,
    destAddress: input.dest.address || input.dest.name,
    notes: input.notes,
    promoCode: input.promoCode,
    discount,
    subtotal,
    total,
    distanceKm,
    items: input.items,
    packageDesc: input.packageDesc,
    recipientName: input.recipientName,
    recipientPhone: input.recipientPhone,
  };

  const destAddress = input.dest.address || input.dest.name || "Tujuan";
  const pickupAddress = input.pickup.address || input.pickup.name || "Titik jemput";
  // Live DB schema (from constraints): order_type only food|express; no subtotal/total/service_type/dest_address/notes/distance_km columns.
  const basePayload: Record<string, unknown> = {
    order_type: orderType,
    customer_id: input.customerId,
    merchant_id: input.merchantId || null,
    status: "pending",
    payment_method: input.paymentMethod,
    payment_status: "unpaid",
    pickup_lat: input.pickup.lat,
    pickup_lng: input.pickup.lng,
    pickup_address: packPickupAddress(pickupAddress, meta),
    dest_lat: input.dest.lat,
    dest_lng: input.dest.lng,
    delivery_address: destAddress,
    delivery_fee: deliveryFee,
    recipient_name: input.recipientName || null,
    recipient_phone: input.recipientPhone || null,
    grand_total: total,
  };
  const payload: Record<string, unknown> = { ...basePayload };
  let result = await supabase.from("orders").insert(payload).select("id").single();

  // Schema drift / constraint fallback.
  const probeTypes = Array.from(new Set([
    ...orderTypeCandidates,
    "food","ride","send","express","delivery","courier","transport","passenger","merchant",
    "gasride","gasfood","gassend","gofood","goride","gosend","order","instant","bike"
  ]));

  const tryInsert = async (p: Record<string, unknown>) => {
    let r = await supabase.from("orders").insert(p).select("id").single();
    for (let j = 0; j < 12 && r.error; j++) {
      const em = r.error.message || "";
      const m = em.match(/Could not find the '([^']+)' column|column "([^"]+)" of relation/i);
      const bad = m?.[1] || m?.[2];
      if (bad && bad in p) { delete p[bad]; r = await supabase.from("orders").insert(p).select("id").single(); continue; }
      const n = em.match(/null value in column "([^"]+)"/i);
      const nn = n?.[1];
      if (nn && !(nn in p)) {
        const fallback =
          /grand_total|total|amount/i.test(nn) ? total :
          /subtotal/i.test(nn) ? subtotal :
          /delivery_fee|fee|ongkir/i.test(nn) ? deliveryFee :
          /distance/i.test(nn) ? distanceKm :
          /delivery_address|dest_address|destination|dropoff|address/i.test(nn) ? destAddress :
          /pickup|origin/i.test(nn) ? pickupAddress :
          /service_type/i.test(nn) ? input.service :
          /order_type/i.test(nn) ? orderType :
          /payment_status/i.test(nn) ? "unpaid" :
          /status/i.test(nn) ? "pending" :
          /note|desc|package/i.test(nn) ? "" : null;
        if (fallback !== null) { p[nn] = fallback; r = await supabase.from("orders").insert(p).select("id").single(); continue; }
      }
      break;
    }
    return r;
  };

  if (result.error) {
    result = await tryInsert({ ...payload });

    if (result.error && /violates check constraint|invalid input value for enum/i.test(result.error.message || "")) {
      // Discover allowed/used order_type values from existing rows (best effort).
      const discovered: string[] = [];
      try {
        const existing = await supabase.from("orders").select("order_type").limit(50);
        for (const row of (existing.data as { order_type?: string }[] | null) || []) {
          if (row?.order_type) discovered.push(row.order_type);
        }
      } catch { /* ignore */ }

      const allTypes = Array.from(new Set([
        ...discovered,
        ...probeTypes,
        "food","ride","send","express","delivery","courier","transport","passenger","merchant",
        "gasride","gasfood","gassend","gofood","goride","gosend","order","instant","bike",
        "FOOD","RIDE","SEND","DELIVERY","EXPRESS","pickup","dropoff","jasa","ojek","shuttle","motor"
      ]));
      outer: for (const t of allTypes) {
        for (const svc of [input.service, t, "ride", "food", "send", "express", null]) {
          const probe: Record<string, unknown> = { ...payload, order_type: t };
          if (svc === null) delete probe.service_type; else probe.service_type = svc;
          const r = await tryInsert(probe);
          if (!r.error) { result = r; break outer; }
          result = r;
          const em = r.error.message || "";
          if (/violates check constraint|invalid input value for enum/i.test(em)) continue;
          if (!/order_type|service_type|check constraint/i.test(em)) break outer;
        }
      }
    }

    if (result.error && /violates check constraint|invalid input value for enum/i.test(result.error.message || "")) {
      for (const t of ["express","delivery","food","ride","send","order"]) {
        const probe: Record<string, unknown> = { ...payload, order_type: t };
        delete probe.service_type;
        const r = await tryInsert(probe);
        if (!r.error) { result = r; break; }
        result = r;
      }
    }
  }

  if (result.error) return { error: result.error.message, id: null, quote };
  if (input.items?.length && result.data?.id) {
    await supabase.from("order_items").insert(
      input.items.map((it) => ({
        order_id: result.data!.id,
        product_id: it.product_id,
        quantity: it.quantity,
      }))
    );
  }
  return { error: null, id: result.data?.id ?? null, quote, total };
}
