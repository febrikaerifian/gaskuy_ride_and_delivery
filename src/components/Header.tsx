"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export default function Header({
  title,
  subtitle,
  back,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-30 bg-orange-500 text-white px-4 py-3 flex items-center gap-3 shadow-sm">
      {back && (
        <button
          onClick={() => router.back()}
          className="p-1 -ml-1 rounded-full hover:bg-orange-600/50"
          aria-label="Kembali"
        >
          <ArrowLeft size={22} />
        </button>
      )}
      <div className="flex-1 min-w-0">
        <h1 className="text-base font-semibold leading-tight truncate">{title}</h1>
        {subtitle && (
          <p className="text-[11px] text-orange-100 truncate">{subtitle}</p>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>
  );
}
