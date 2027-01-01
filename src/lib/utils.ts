export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateDeliveryFee(
  pickupLat: number,
  pickupLng: number,
  destLat: number,
  destLng: number
): { distanceKm: number; fee: number } {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(destLat - pickupLat);
  const dLng = toRad(destLng - pickupLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(pickupLat)) *
      Math.cos(toRad(destLat)) *
      Math.sin(dLng / 2) ** 2;
  const straight = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = Math.round(straight * 1.3 * 100) / 100;
  const extraKm = Math.max(0, Math.ceil(distanceKm - 2));
  const raw = 5000 + extraKm * 2500;
  const fee = Math.round(raw / 500) * 500;
  return { distanceKm, fee };
}

export function waLink(phone: string, message?: string): string {
  let p = phone.replace(/\D/g, "");
  if (p.startsWith("0")) p = "62" + p.slice(1);
  if (!p.startsWith("62")) p = "62" + p;
  const q = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${p}${q}`;
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
