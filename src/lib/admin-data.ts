import { createClient } from "@/lib/supabase/client";
import { unpackOrder, driverPlate, serviceLabel, BONDOWOSO_CENTER } from "@/lib/gaskuy";
import type { PresenceRow } from "@/lib/presence";
import type { Order, Profile, Merchant } from "@/lib/types";

export type AdminData = {
  orders: Order[];
  profiles: Profile[];
  merchants: Merchant[];
  presence: PresenceRow[];
};

const ONLINE_WINDOW_MS = 45000;

export async function loadAdminData(): Promise<AdminData> {
  const supabase = createClient();
  const [o, p, m, pr] = await Promise.all([
    supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("merchants").select("*"),
    supabase.from("driver_presence").select("*"),
  ]);
  return {
    orders: (o.data as Order[]) || [],
    profiles: (p.data as Profile[]) || [],
    merchants: (m.data as Merchant[]) || [],
    presence: (pr.data as PresenceRow[]) || [],
  };
}

export type DriverLive = {
  id: string;
  name: string;
  phone: string | null;
  plate: string;
  verified: boolean;
  lat: number | null;
  lng: number | null;
  status: string;
  orderId: string | null;
  orderService: string;
  destAddress: string;
  updatedAt: string;
  gpsExact: boolean;
};

function approxCoord(id: string): { lat: number; lng: number } {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  const dx = ((Math.abs(h) % 1000) / 1000 - 0.5) * 0.008;
  const dy = ((Math.abs(h >> 10) % 1000) / 1000 - 0.5) * 0.008;
  return { lat: BONDOWOSO_CENTER.lat + dy, lng: BONDOWOSO_CENTER.lng + dx };
}

export function isOnlineDriver(id: string, data: AdminData): boolean {
  const row = data.presence.find((p) => p.driver_id === id);
  if (row && Date.now() - new Date(row.last_seen).getTime() <= ONLINE_WINDOW_MS) return true;
  return data.orders.some(
    (o) =>
      o.driver_id === id &&
      ["accepted", "picking_up", "delivering"].includes(o.status)
  );
}

export function liveDrivers(data: AdminData): DriverLive[] {
  const activeByDriver = new Map<string, Order>();
  for (const o of data.orders) {
    if (
      o.driver_id &&
      ["accepted", "picking_up", "delivering"].includes(o.status) &&
      !activeByDriver.has(o.driver_id)
    ) {
      activeByDriver.set(o.driver_id, o);
    }
  }

  const ids = new Set<string>();
  for (const p of data.presence) {
    if (Date.now() - new Date(p.last_seen).getTime() <= ONLINE_WINDOW_MS) ids.add(p.driver_id);
  }
  activeByDriver.forEach((_, id) => ids.add(id));

  const out: DriverLive[] = [];
  ids.forEach((id) => {
    const profile = data.profiles.find((p) => p.id === id);
    if (profile && profile.role !== "driver") return;
    const presence = data.presence.find((p) => p.driver_id === id);
    const order = activeByDriver.get(id);
    const meta = order ? unpackOrder(order).meta : { service: "ride" as const, destAddress: "" };
    const gpsExact = order?.driver_lat != null && order?.driver_lng != null || presence?.lat != null && presence?.lng != null;
    const approx = gpsExact ? null : approxCoord(id);
    const lat = order?.driver_lat ?? presence?.lat ?? approx?.lat ?? null;
    const lng = order?.driver_lng ?? presence?.lng ?? approx?.lng ?? null;
    out.push({
      id,
      name: profile?.full_name || "Driver",
      phone: profile?.phone || null,
      plate: driverPlate(id),
      verified: !!profile?.is_verified,
      lat,
      lng,
      status: order?.status || "online",
      orderId: order?.id || null,
      orderService: order ? serviceLabel(meta.service) : "Siap",
      destAddress: meta.destAddress || "Menunggu order",
      updatedAt: presence?.last_seen || order?.created_at || "",
      gpsExact,
    });
  });
  return out;
}

export function orderTotal(o: Order): number {
  const { meta } = unpackOrder(o);
  return meta.total ?? o.delivery_fee ?? 0;
}

export function orderServiceLabel(o: Order): string {
  return serviceLabel(unpackOrder(o).meta.service);
}

export function statusTone(status: string): string {
  switch (status) {
    case "completed": return "bg-emerald-50 text-emerald-700";
    case "cancelled": return "bg-rose-50 text-rose-700";
    case "delivering": return "bg-orange-50 text-orange-700";
    case "picking_up": return "bg-amber-50 text-amber-700";
    case "accepted": return "bg-blue-50 text-blue-700";
    default: return "bg-slate-100 text-slate-600";
  }
}
