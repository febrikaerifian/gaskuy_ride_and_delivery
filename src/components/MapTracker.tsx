"use client";

import dynamic from "next/dynamic";

const LocationTracker = dynamic(() => import("./LocationTracker"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[260px] rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xs text-slate-400">
      Memuat peta...
    </div>
  ),
});

export default LocationTracker;
