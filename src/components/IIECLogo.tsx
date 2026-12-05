import React from "react";

interface IIECLogoProps {
  size?: number;
  className?: string;
}

export function IIECLogo({ size = 64, className = "" }: IIECLogoProps) {
  const width = Math.round(size * (965 / 615));
  return (
    <div
      className={`inline-flex items-center justify-center rounded-2xl border border-[#FACC15]/30 bg-[#02081E]/80 px-3 py-1.5 shadow-lg backdrop-blur-sm ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/iiec-logo.png"
        alt="Impact Erudition Center Logo"
        width={width}
        height={size}
        style={{ height: `${size}px`, width: "auto" }}
        className="object-contain"
      />
    </div>
  );
}
