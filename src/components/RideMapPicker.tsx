"use client";
import dynamic from "next/dynamic";

const RideMap = dynamic(() => import("./RideMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[240px] bg-gradient-to-br from-orange-50 to-emerald-50 flex items-center justify-center text-xs text-slate-400">
      Memuat peta Bondowoso...
    </div>
  ),
});

export default RideMap;
