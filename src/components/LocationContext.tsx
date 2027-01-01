"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { BONDOWOSO_CENTER } from "@/lib/gaskuy";

export type ActiveLocation = {
  name: string;
  address?: string;
  lat: number;
  lng: number;
};

type LocationCtx = {
  location: ActiveLocation;
  setLocation: (loc: ActiveLocation) => void;
};

const DEFAULT: ActiveLocation = {
  name: "Alun-Alun Bondowoso",
  address: "Kota Bondowoso, Jawa Timur",
  lat: BONDOWOSO_CENTER.lat,
  lng: BONDOWOSO_CENTER.lng,
};

const Context = createContext<LocationCtx | null>(null);
const KEY = "gaskuy_active_location";

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocationState] = useState<ActiveLocation>(DEFAULT);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setLocationState(JSON.parse(raw));
    } catch {}
  }, []);

  const setLocation = useCallback((loc: ActiveLocation) => {
    setLocationState(loc);
    try {
      localStorage.setItem(KEY, JSON.stringify(loc));
    } catch {}
  }, []);

  return <Context.Provider value={{ location, setLocation }}>{children}</Context.Provider>;
}

export function useActiveLocation() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useActiveLocation must be used inside LocationProvider");
  return ctx;
}
