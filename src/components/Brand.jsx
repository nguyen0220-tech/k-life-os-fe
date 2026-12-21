// components/Brand.jsx
// Logo + wordmark KLifeOS dùng chung (AppShell, IntroPage, Login...).
// Màu lấy từ biến --accent của theme (có màu cam dự phòng nếu page chưa
// nằm trong ThemeScope / ThemedPage, ví dụ IntroPage).
import React, { useId } from "react";
import { headingFontStyle } from "./theme";

const ACCENT = "var(--accent, #c9683a)";

export function BrandLogo({ size = "h-9 w-9" }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `kl-bg-${uid}`;
  const glowId = `kl-glow-${uid}`;

  return (
    <div
      className={`relative ${size} shrink-0 overflow-hidden rounded-xl shadow-sm ring-1 ring-black/10`}
    >
      <svg
        viewBox="0 0 32 32"
        className="h-full w-full"
        role="img"
        aria-label="KLifeOS"
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: ACCENT }} />
            <stop
              offset="100%"
              style={{
                stopColor: `color-mix(in srgb, ${ACCENT} 70%, #17110b)`,
              }}
            />
          </linearGradient>
          <radialGradient id={glowId} cx="0.5" cy="0.5" r="0.55">
            <stop offset="0%" stopColor="#F2B872" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#F2B872" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="32" height="32" fill={`url(#${bgId})`} />
        <rect width="32" height="32" fill={`url(#${glowId})`} />
        <rect x="0" y="0" width="32" height="1" fill="#FFFFFF" opacity="0.15" />
        {/* Điểm nhấn ở giữa (đã bỏ chữ K) */}
        <circle cx="16" cy="16" r="5" fill="#faf7f2" />
        <circle
          cx="16"
          cy="16"
          r="5"
          fill="none"
          stroke="#faf7f2"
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
      className={`tracking-tight text-[#17110b] ${className}`}
      style={headingFontStyle}
    >
      KLife<span style={{ color: ACCENT }}>OS</span>
    </span>
  );
}
