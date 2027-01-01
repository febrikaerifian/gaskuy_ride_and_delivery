"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { BONDOWOSO_CENTER } from "@/lib/gaskuy";
import type { DriverLive } from "@/lib/admin-data";

function driverPin(name: string, active: boolean) {
  const color = active ? "#F97316" : "#16A34A";
  return L.divIcon({
    className: "",
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
      <div style="background:${color};color:#fff;padding:5px 9px;border-radius:999px;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.25);font-weight:800;font-size:10px;white-space:nowrap">🏍 ${name}</div>
      <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:7px solid ${color};margin-top:-2px"></div>
    </div>`,
    iconSize: [90, 36],
    iconAnchor: [45, 36],
  });
}

export default function DriversMap({
  drivers,
  focusId,
  onSelect,
  height = 520,
}: {
  drivers: DriverLive[];
  focusId?: string | null;
  onSelect?: (id: string) => void;
  height?: number;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { zoomControl: true }).setView([BONDOWOSO_CENTER.lat, BONDOWOSO_CENTER.lng], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap", maxZoom: 19 }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; layerRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    markersRef.current = {};
    const points: [number, number][] = [];
    for (const d of drivers) {
      if (d.lat == null || d.lng == null) continue;
      const m = L.marker([d.lat, d.lng], { icon: driverPin(d.name, d.status !== "online") }).addTo(layer);
      m.bindPopup(`<b>${d.name}</b><br/>${d.plate}<br/>${d.orderService} • ${d.status}<br/>${d.orderId ? `Order #${d.orderId.slice(0, 8).toUpperCase()}<br/>Tujuan: ${d.destAddress}` : "Menunggu order"}`);
      m.on("click", () => onSelect?.(d.id));
      markersRef.current[d.id] = m;
      points.push([d.lat, d.lng]);
    }
    if (points.length === 1) map.setView(points[0], 15);
    else if (points.length > 1) map.fitBounds(points, { padding: [50, 50], maxZoom: 15 });
    else map.setView([BONDOWOSO_CENTER.lat, BONDOWOSO_CENTER.lng], 14);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drivers]);

  useEffect(() => {
    if (!focusId || !mapRef.current) return;
    const m = markersRef.current[focusId];
    if (m) { mapRef.current.setView(m.getLatLng(), 16); m.openPopup(); }
  }, [focusId]);

  return <div ref={elRef} style={{ height }} className="w-full rounded-2xl border border-slate-200 overflow-hidden z-0" />;
}
