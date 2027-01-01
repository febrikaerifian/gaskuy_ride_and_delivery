"use client";

import { useState } from "react";
import { Store, UtensilsCrossed, Bike, Sparkles, ImageIcon, type LucideIcon } from "lucide-react";

function isPlaceholder(src?: string | null): boolean {
  if (!src || !src.trim()) return true;
  if (src.startsWith("data:")) {
    if (src.length < 500) return true;
    if (/data:image\/(png|gif);base64,[A-Za-z0-9+/]{0,120}={0,2}$/.test(src)) return true;
  }
  return false;
}

export default function SmartImage({
  src,
  alt,
  className = "",
  fallbackIcon,
  tone = "orange-green",
  children,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackIcon?: LucideIcon;
  tone?: "orange-green" | "orange" | "green";
  children?: React.ReactNode;
}) {
  const [broken, setBroken] = useState(false);
  const Icon = fallbackIcon || Store;
  const showFallback = broken || isPlaceholder(src);

  const gradient =
    tone === "green"
      ? "bg-gradient-to-br from-emerald-400 via-green-500 to-emerald-600"
      : tone === "orange"
      ? "bg-gradient-to-br from-orange-300 via-orange-500 to-amber-500"
      : "bg-gradient-to-br from-orange-400 via-amber-400 to-emerald-500";

  if (showFallback) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden ${gradient} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/20" />
        <div className="absolute -bottom-8 -left-6 h-24 w-24 rounded-full bg-white/10" />
        <div className="relative flex flex-col items-center justify-center text-white/95">
          <div className="rounded-2xl bg-white/25 backdrop-blur-sm p-2.5 shadow-sm">
            <Icon size={26} strokeWidth={1.9} />
          </div>
        </div>
        {children}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src!}
      alt={alt}
      loading="lazy"
      onError={() => setBroken(true)}
      className={`object-cover ${className}`}
    />
  );
}

export const FallbackIcons = { Store, UtensilsCrossed, Bike, Sparkles, ImageIcon };
