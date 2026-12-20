import React, { useEffect, useState } from "react";

/**
 * ExpiryMeter.jsx
 * -----------------------------------------------------------------------
 * Khối "thời gian còn lại" cho visa / TOPIK. Server đã tính sẵn số ngày,
 * FE chỉ hiển thị.
 *
 * Props:
 *   label         : tiêu đề nhỏ, vd "비자 만료일"
 *   expireDate    : "YYYY-MM-DD" | null
 *   remainingDays : số ngày còn lại từ server (âm = đã hết hạn) | null
 *   windowDays    : thang đo của thanh (mặc định 365). Thanh đầy 100% khi
 *                   còn >= windowDays ngày.
 *   warnDays      : dưới mức này -> cam (mặc định 90)
 *   dangerDays    : dưới mức này -> đỏ  (mặc định 30)
 * -----------------------------------------------------------------------
 */

const COLOR_OK = "#6E9C8F";
const COLOR_WARN = "#D89B4A";
const COLOR_DANGER = "#C1502E";
const COLOR_TRACK = "#E5DEC8";

/** "2027-03-31" -> "2027.03.31" */
function formatDate(dateStr) {
  return dateStr ? dateStr.replaceAll("-", ".") : "—";
}

export default function ExpiryMeter({
  label,
  expireDate,
  remainingDays,
  windowDays = 365,
  warnDays = 90,
  dangerDays = 30,
}) {
  // Animate thanh từ 0 -> giá trị thật khi mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const hasDays = remainingDays != null;

  // Chưa có ngày hết hạn
  if (!expireDate && !hasDays) {
    return (
      <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F3EA] px-3.5 py-3">
        <span className="text-xs text-[#8B8471]">{label}</span>
        <span className="text-sm text-[#212A3B]">—</span>
      </div>
    );
  }

  const expired = hasDays && remainingDays < 0;
  const color =
    expired || (hasDays && remainingDays <= dangerDays)
      ? COLOR_DANGER
      : hasDays && remainingDays <= warnDays
        ? COLOR_WARN
        : COLOR_OK;

  const fillPct =
    !hasDays || expired ? 0 : Math.min(remainingDays / windowDays, 1) * 100;

  return (
    <div className="mt-3 rounded-xl bg-[#F7F3EA] px-3.5 py-3">
      {/* Nhãn + ngày hết hạn */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#8B8471]">{label}</span>
        <span className="text-[#212A3B]">{formatDate(expireDate)}</span>
      </div>

      {hasDays && (
        <>
          {/* Số ngày còn lại */}
          <div className="mt-2 flex items-baseline gap-1.5">
            {expired ? (
              <>
                <span
                  className="font-serif text-3xl font-semibold leading-none"
                  style={{ color }}
                >
                  만료
                </span>
                <span className="text-xs" style={{ color }}>
                  {Math.abs(remainingDays)}일 지남
                </span>
              </>
            ) : (
              <>
                <span
                  className="font-serif text-3xl font-semibold leading-none"
                  style={{ color: color === COLOR_OK ? "#1F2A44" : color }}
                >
                  {remainingDays}
                </span>
                <span className="text-xs text-[#3C4557]">일 남음</span>
              </>
            )}
          </div>

          {/* Thanh tiến trình */}
          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: COLOR_TRACK }}
            role="meter"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={windowDays}
            aria-valuenow={Math.max(remainingDays, 0)}
          >
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none"
              style={{
                width: mounted ? `${fillPct}%` : "0%",
                backgroundColor: color,
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
