// components/Brand.jsx
// Logo + wordmark KLifeOS dùng chung (AppShell, IntroPage, Login...).
import React, { useId } from "react";

export function BrandLogo({ size = "h-9 w-9" }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `kl-bg-${uid}`;
  const glowId = `kl-glow-${uid}`;

  return (
    <div
      className={`relative ${size} shrink-0 overflow-hidden rounded-xl shadow-sm ring-1 ring-[#6E9C8F]/40`}
    >
      <svg
        viewBox="0 0 32 32"
        className="h-full w-full"
        role="img"
        aria-label="KLifeOS"
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2F4270" />
            <stop offset="100%" stopColor="#18223A" />
          </linearGradient>
          <radialGradient id={glowId} cx="0.75" cy="0.2" r="0.6">
            <stop offset="0%" stopColor="#6E9C8F" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#6E9C8F" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="32" height="32" fill={`url(#${bgId})`} />
        <rect width="32" height="32" fill={`url(#${glowId})`} />
        <rect x="0" y="0" width="32" height="1" fill="#FFFFFF" opacity="0.12" />
        <g
          fill="none"
          stroke="#F7F3EA"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M11 8.5v15" />
          <path d="M11 16.2 19.2 9.2" />
          <path d="M14.2 14.1 21.2 23.5" />
        </g>
        <circle cx="22" cy="8.2" r="2.3" fill="#6E9C8F" />
        <circle
          cx="22"
          cy="8.2"
          r="2.3"
          fill="none"
          stroke="#F7F3EA"
          strokeOpacity="0.5"
          strokeWidth="0.6"
        />
      </svg>
    </div>
  );
}

export function BrandWordmark({ className = "text-lg" }) {
  return (
    <span
      className={`font-serif font-semibold tracking-tight text-[#1F2A44] ${className}`}
    >
      KLife<span className="text-[#6E9C8F]">OS</span>
    </span>
  );
}
