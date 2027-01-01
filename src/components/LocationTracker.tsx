"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { BONDOWOSO_CENTER } from "@/lib/gaskuy";

type Point = { lat: number; lng: number; label?: string };

function pin(color: string, text: string) {
  return L.divIcon({
    className: "",
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
      <div style="background:${color};color:#fff;width:30px;height:30px;border-radius:50%;border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px">${text}</div>
      <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color};margin-top:-2px"></div>
    </div>`,
    iconSize: [30, 38],
    iconAnchor: [15, 38],
  });
}

const driverIcon = L.divIcon({
  className: "",
  html: `<div style="width:24px;height:24px;border-radius:50%;background:#F97316;border:4px solid #fff;box-shadow:0 0 0 3px rgba(249,115,22,.4),0 3px 8px rgba(0,0,0,.3);transform:translate(-50%,-50%)"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

export default function LocationTracker({
  pickup,
  dest,
  driver,
  routeGeometry,
  height = 260,
}: {
  pickup?: Point | null;
  dest?: Point | null;
  driver?: Point | null;
  routeGeometry?: [number, number][];
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: false }).setView([BONDOWOSO_CENTER.lat, BONDOWOSO_CENTER.lng], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap", maxZoom: 19 }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = markersRef.current;
    if (!map || !group) return;
    group.clearLayers();
    const bounds: [number, number][] = [];

    if (pickup) { L.marker([pickup.lat, pickup.lng], { icon: pin("#16A34A", "J") }).addTo(group).bindPopup(pickup.label || "Titik Jemput"); bounds.push([pickup.lat, pickup.lng]); }
    if (dest) { L.marker([dest.lat, dest.lng], { icon: pin("#F97316", "T") }).addTo(group).bindPopup(dest.label || "Titik Tujuan"); bounds.push([dest.lat, dest.lng]); }
    if (pickup && dest) {
      const line = routeGeometry && routeGeometry.length > 1 ? routeGeometry : [[pickup.lat, pickup.lng], [dest.lat, dest.lng]] as [number, number][];
      L.polyline(line, { color: "#F97316", weight: 5, opacity: 0.9 }).addTo(group);
      L.polyline(line, { color: "#16A34A", weight: 2, opacity: 0.35, dashArray: "8 8" }).addTo(group);
      if (!driver) bounds.splice(0, bounds.length, ...line);
    }
    if (driver) { L.marker([driver.lat, driver.lng], { icon: driverIcon }).addTo(group).bindPopup(driver.label || "Posisi Driver"); bounds.push([driver.lat, driver.lng]); }

    if (bounds.length === 1) map.setView(bounds[0], 15);
    else if (bounds.length > 1) map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
  }, [pickup, dest, driver, routeGeometry]);

  return <div ref={containerRef} style={{ height }} className="w-full rounded-2xl overflow-hidden border border-slate-200" />;
}
