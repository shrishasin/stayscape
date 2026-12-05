"use client";

import Link from "next/link";
import { Compass } from "lucide-react";

interface BrandLogoProps {
  href?: string;
  variant?: "dark" | "light";
  subtitle?: string;
}

export function BrandLogo({
  href = "/",
  variant = "dark",
  subtitle,
}: BrandLogoProps) {
  const isLight = variant === "light";
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
          isLight
            ? "bg-white text-[#174C3C]"
            : "bg-[#174C3C] text-white shadow-sm"
        }`}
      >
        <Compass className="h-5 w-5" />
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-serif text-xl font-semibold tracking-tight ${
            isLight ? "text-white" : "text-[#174C3C]"
          }`}
        >
          StayScape
        </span>
        {subtitle && (
          <span
            className={`mt-0.5 text-[10px] font-medium uppercase tracking-widest ${
              isLight ? "text-white/75" : "text-[#777777]"
            }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </Link>
  );
}
