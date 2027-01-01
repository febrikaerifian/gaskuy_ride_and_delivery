"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed, Search, MapPin, Loader2, X } from "lucide-react";
import { reverseGeocode, searchLocalLandmarks, searchPlaces, type GeoPoint } from "@/lib/routing";

export default function LocationPicker({
  label,
  value,
  onChange,
  placeholder = "Cari jalan, kecamatan, atau patokan...",
  color = "orange",
  onPickFromMap,
}: {
  label: string;
  value: GeoPoint | null;
  onChange: (p: GeoPoint) => void;
  placeholder?: string;
  color?: "orange" | "green";
  onPickFromMap?: () => void;
}) {
  const [query, setQuery] = useState(value?.name || "");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [suggestions, setSuggestions] = useState<GeoPoint[]>(searchLocalLandmarks(""));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setQuery(value?.name || ""); }, [value?.name, value?.lat, value?.lng]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const onType = (v: string) => {
    setQuery(v);
    setOpen(true);
    if (timer.current) clearTimeout(timer.current);
    const local = searchLocalLandmarks(v);
    setSuggestions(local);
    if (v.trim().length < 2) { setLoading(false); return; }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const ctrl = new AbortController();
      const res = await searchPlaces(v, ctrl.signal);
      setSuggestions(res.length ? res : local);
      setLoading(false);
    }, 400);
  };

  const pick = (p: GeoPoint) => {
    onChange(p);
    setQuery(p.name || p.address || "Lokasi terpilih");
    setOpen(false);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const name = await reverseGeocode(lat, lng);
        onChange({ lat, lng, name, address: name });
        setQuery(name);
        setLocating(false);
        setOpen(false);
      },
      () => { setLocating(false); alert("Gagal mengambil lokasi. Izinkan akses lokasi di browser."); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const accent = color === "green" ? "text-emerald-600 bg-emerald-50 border-emerald-200 focus:border-emerald-500" : "text-orange-600 bg-orange-50 border-orange-200 focus:border-orange-500";
  const dot = color === "green" ? "bg-emerald-500" : "bg-orange-500";

  return (
    <div className="space-y-2" ref={boxRef}>
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${dot}`} /> {label}
        </label>
        <div className="flex items-center gap-2">
          {onPickFromMap && <button type="button" onClick={onPickFromMap} className="text-[10px] font-semibold text-slate-500 hover:text-orange-600">Pilih di peta</button>}
          <button type="button" onClick={useMyLocation} className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
            {locating ? <Loader2 size={12} className="animate-spin" /> : <LocateFixed size={12} />} Lokasi Saya
          </button>
        </div>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => onType(e.target.value)}
          onFocus={() => { setOpen(true); if (!query.trim()) setSuggestions(searchLocalLandmarks("")); }}
          placeholder={placeholder}
          className={`w-full rounded-2xl border pl-9 pr-9 py-3 text-xs bg-white focus:outline-none ${accent}`}
        />
        {query && (
          <button type="button" onClick={() => { setQuery(""); setSuggestions(searchLocalLandmarks("")); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
            <X size={14} />
          </button>
        )}
        {open && (suggestions.length > 0 || loading) && (
          <div className="absolute z-30 mt-1 w-full bg-white rounded-2xl border border-slate-100 shadow-xl overflow-hidden max-h-64 overflow-y-auto">
            {loading && <div className="px-3 py-2 text-[10px] text-slate-400 flex items-center gap-2"><Loader2 size={12} className="animate-spin" /> Mencari lokasi...</div>}
            {suggestions.map((s, i) => (
              <button
                type="button"
                key={`${s.name}-${s.lat}-${i}`}
                onClick={() => pick(s)}
                className="w-full text-left px-3 py-2.5 hover:bg-orange-50 flex items-start gap-2 border-b border-slate-50 last:border-0"
              >
                <MapPin size={14} className="text-orange-500 mt-0.5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-800 truncate">{s.name}</span>
                  {s.address && <span className="block text-[10px] text-slate-400 truncate">{s.address}</span>}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
