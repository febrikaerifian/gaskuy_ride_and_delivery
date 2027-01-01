"use client";

import { useState } from "react";
import RideMap from "./RideMapPicker";
import LocationPicker from "./LocationPicker";
import type { GeoPoint } from "@/lib/routing";
import { reverseGeocode } from "@/lib/routing";

type LatLng = { lat: number; lng: number };

export default function MapPicker({
  value,
  onChange,
  height = 200,
  label,
}: {
  value: LatLng | null;
  onChange: (v: LatLng | null) => void;
  height?: number;
  label?: string;
}) {
  const [point, setPoint] = useState<GeoPoint | null>(value ? { ...value, name: label || "Lokasi terpilih" } : null);

  const apply = async (p: LatLng) => {
    const name = await reverseGeocode(p.lat, p.lng).catch(() => label || "Lokasi terpilih");
    const next = { ...p, name, address: name };
    setPoint(next);
    onChange({ lat: p.lat, lng: p.lng });
  };

  return (
    <div className="space-y-2">
      <LocationPicker
        label={label || "Pilih lokasi"}
        color="orange"
        value={point}
        onChange={(p) => { setPoint(p); onChange({ lat: p.lat, lng: p.lng }); }}
        onPickFromMap={() => {}}
      />
      <div className="rounded-2xl overflow-hidden border border-slate-200">
        <RideMap
          pickup={point}
          dest={null}
          active="pickup"
          onSelect={async (_field, p) => { await apply(p); }}
          height={height}
        />
      </div>
      <p className="text-[10px] text-slate-400">Ketuk peta atau cari lokasi untuk memilih titik.</p>
    </div>
  );
}
