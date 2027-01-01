"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { BONDOWOSO_CENTER } from "@/lib/gaskuy";
import type { GeoPoint } from "@/lib/routing";

function pinIcon(color: string, label: string) {
  return L.divIcon({
    className: "",
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
      <div style="background:${color};color:#fff;width:30px;height:30px;border-radius:50%;border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px">${label}</div>
      <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color};margin-top:-2px"></div>
    </div>`,
    iconSize: [30, 38],
    iconAnchor: [15, 38],
  });
}

export default function RideMap({
  pickup,
  dest,
  active,
  routeGeometry,
  onSelect,
  height = 240,
}: {
  pickup?: GeoPoint | null;
  dest?: GeoPoint | null;
  active: "pickup" | "dest";
  routeGeometry?: [number, number][];
  onSelect: (field: "pickup" | "dest", point: { lat: number; lng: number }) => void;
  height?: number;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const activeRef = useRef(active);
  const onSelectRef = useRef(onSelect);
  activeRef.current = active;
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { zoomControl: false }).setView([BONDOWOSO_CENTER.lat, BONDOWOSO_CENTER.lng], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap", maxZoom: 19 }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    map.on("click", (e: L.LeafletMouseEvent) => {
      onSelectRef.current(activeRef.current, { lat: e.latlng.lat, lng: e.latlng.lng });
    });
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    if (pickup) {
      const m = L.marker([pickup.lat, pickup.lng], { icon: pinIcon("#16A34A", "J"), draggable: true }).addTo(group);
      m.on("dragend", () => { const p = m.getLatLng(); onSelectRef.current("pickup", { lat: p.lat, lng: p.lng }); });
    }
    if (dest) {
      const m = L.marker([dest.lat, dest.lng], { icon: pinIcon("#F97316", "T"), draggable: true }).addTo(group);
      m.on("dragend", () => { const p = m.getLatLng(); onSelectRef.current("dest", { lat: p.lat, lng: p.lng }); });
    }
    if (pickup && dest) {
      const line = routeGeometry && routeGeometry.length > 1 ? routeGeometry : [[pickup.lat, pickup.lng], [dest.lat, dest.lng]] as [number, number][];
      L.polyline(line, { color: "#F97316", weight: 5, opacity: 0.9 }).addTo(group);
      L.polyline(line, { color: "#16A34A", weight: 2, opacity: 0.35, dashArray: "8 8" }).addTo(group);
      map.fitBounds(line as [number, number][], { padding: [45, 45], maxZoom: 15 });
    } else if (pickup) {
      map.setView([pickup.lat, pickup.lng], 15);
    } else if (dest) {
      map.setView([dest.lat, dest.lng], 15);
    }
  }, [pickup, dest, routeGeometry]);

  return <div ref={elRef} style={{ height }} className="w-full" />;
}
