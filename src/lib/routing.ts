export type GeoPoint = { lat: number; lng: number; name?: string; address?: string };

export type RouteQuote = {
  distanceKm: number;
  durationMin: number;
  fee: number;
  geometry: [number, number][]; // [lat, lng]
  source: "osrm" | "fallback";
};

export const BONDOWOSO_LANDMARKS: GeoPoint[] = [
  { name: "Alun-Alun Bondowoso", lat: -7.9135, lng: 113.8214, address: "Pusat Kota Bondowoso" },
  { name: "RSUD dr. H. Koesnadi", lat: -7.9243, lng: 113.8218, address: "Jl. Saliwiryo Pranowo" },
  { name: "Terminal Bondowoso", lat: -7.9268, lng: 113.8148, address: "Bondowoso" },
  { name: "Stasiun / Museum Kereta", lat: -7.915, lng: 113.829, address: "Jl. K.H. Wahid Hasyim" },
  { name: "Pasar Induk Bondowoso", lat: -7.9184, lng: 113.8191, address: "Tanjung, Bondowoso" },
  { name: "GOR Pelita Bondowoso", lat: -7.9102, lng: 113.8263, address: "Jl. Ahmad Yani, Bondowoso" },
  { name: "Kampus UNEJ Bondowoso", lat: -7.9054, lng: 113.8362, address: "Bondowoso" },
  { name: "Kecamatan Wonosari", lat: -7.9432, lng: 113.8989, address: "Wonosari, Bondowoso" },
  { name: "Kecamatan Tenggarang", lat: -7.9343, lng: 113.8505, address: "Tenggarang, Bondowoso" },
  { name: "Kecamatan Curahdami", lat: -7.9012, lng: 113.7917, address: "Curahdami, Bondowoso" },
  { name: "Kecamatan Grujugan", lat: -7.9614, lng: 113.815, address: "Grujugan, Bondowoso" },
  { name: "Kecamatan Maesan", lat: -8.0264, lng: 113.7753, address: "Maesan, Bondowoso" },
  { name: "Kecamatan Tamanan", lat: -7.9933, lng: 113.8347, address: "Tamanan, Bondowoso" },
  { name: "Kecamatan Tapen", lat: -7.8654, lng: 113.9369, address: "Tapen, Bondowoso" },
  { name: "Kecamatan Prajekan", lat: -7.8057, lng: 113.9865, address: "Prajekan, Bondowoso" },
  { name: "Blindungan, Bondowoso", lat: -7.9097, lng: 113.8299, address: "Blindungan, Bondowoso" },
  { name: "Kota Kulon, Bondowoso", lat: -7.9128, lng: 113.8179, address: "Kota Kulon, Bondowoso" },
  { name: "Dabasah, Bondowoso", lat: -7.9166, lng: 113.8227, address: "Dabasah, Bondowoso" },
  { name: "Polres Bondowoso", lat: -7.9123, lng: 113.8198, address: "Jl. Jenderal Sudirman" },
  { name: "MAN 1 Bondowoso", lat: -7.9178, lng: 113.8255, address: "Bondowoso" },
];

function toRad(v: number) { return (v * Math.PI) / 180; }
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function calcDeliveryFee(distanceKm: number) {
  const d = Math.max(0, distanceKm);
  const raw = d <= 2 ? 5000 : 5000 + Math.ceil(d - 2) * 2500;
  return Math.round(raw / 500) * 500;
}

export function estimateEtaMinutes(distanceKm: number) {
  return Math.max(5, Math.round((distanceKm / 22) * 60) + 4);
}

export function fallbackRoute(a: GeoPoint, b: GeoPoint): RouteQuote {
  const distanceKm = Math.round(haversineKm(a, b) * 1.3 * 10) / 10;
  return {
    distanceKm,
    durationMin: estimateEtaMinutes(distanceKm),
    fee: calcDeliveryFee(distanceKm),
    geometry: [[a.lat, a.lng], [b.lat, b.lng]],
    source: "fallback",
  };
}

export async function fetchRoute(a: GeoPoint, b: GeoPoint, signal?: AbortSignal): Promise<RouteQuote> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error("osrm");
    const json = await res.json();
    const route = json?.routes?.[0];
    if (!route) throw new Error("no route");
    const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
    const durationMin = Math.max(3, Math.round(route.duration / 60));
    const geometry = (route.geometry?.coordinates || []).map((c: [number, number]) => [c[1], c[0]] as [number, number]);
    return { distanceKm, durationMin, fee: calcDeliveryFee(distanceKm), geometry: geometry.length ? geometry : [[a.lat, a.lng], [b.lat, b.lng]], source: "osrm" };
  } catch {
    return fallbackRoute(a, b);
  }
}

export function searchLocalLandmarks(query: string): GeoPoint[] {
  const q = query.trim().toLowerCase();
  if (!q) return BONDOWOSO_LANDMARKS.slice(0, 6);
  return BONDOWOSO_LANDMARKS.filter((p) =>
    [p.name, p.address].filter(Boolean).some((s) => s!.toLowerCase().includes(q))
  ).slice(0, 6);
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<GeoPoint[]> {
  const q = query.trim();
  if (!q) return [];
  const local = searchLocalLandmarks(q);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q + ", Bondowoso, Jawa Timur")}&countrycodes=id&limit=5&addressdetails=1`;
    const res = await fetch(url, { signal, headers: { "Accept-Language": "id" } });
    if (!res.ok) return local;
    const json = await res.json();
    const remote: GeoPoint[] = (json || []).map((r: { display_name: string; lat: string; lon: string; name?: string }) => ({
      name: r.name || r.display_name.split(",")[0],
      address: r.display_name.split(",").slice(0, 3).join(","),
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lon),
    }));
    const seen = new Set<string>();
    return [...local, ...remote].filter((p) => {
      const k = `${p.name?.toLowerCase()}|${p.lat.toFixed(3)}|${p.lng.toFixed(3)}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, 7);
  } catch {
    return local;
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
    const res = await fetch(url, { headers: { "Accept-Language": "id" } });
    if (!res.ok) return "Lokasi terpilih";
    const json = await res.json();
    const a = json?.address || {};
    const name = a.road || a.village || a.suburb || a.hamlet || json?.name || "Lokasi terpilih";
    const area = a.suburb || a.village || a.city_district || a.town || "Bondowoso";
    return `${name}, ${area}`;
  } catch {
    return "Lokasi terpilih";
  }
}
