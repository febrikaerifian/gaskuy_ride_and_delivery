import { createClient } from "@/lib/supabase/client";

export type PresenceRow = {
  driver_id: string;
  lat: number | null;
  lng: number | null;
  last_seen: string;
};

export async function heartbeatPresence(lat?: number | null, lng?: number | null) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("driver_presence").upsert({
    driver_id: user.id,
    lat: lat ?? null,
    lng: lng ?? null,
    last_seen: new Date().toISOString(),
  }, { onConflict: "driver_id" });
}

export async function clearPresence() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("driver_presence").delete().eq("driver_id", user.id);
}
