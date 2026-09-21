import React, { useEffect, useState } from "react";

/**
 * ExpiryMeter.jsx
 * -----------------------------------------------------------------------
 * Thanh "thời gian còn lại" cho visa / TOPIK thay cho số thô.
 *
 * Props:
 *   label      : tiêu đề nhỏ, vd "비자 만료일"
 *   expireDate : "YYYY-MM-DD" | null
 *   windowDays : thang đo của thanh (mặc định 365 ngày).
 *                Thanh đầy 100% khi còn >= windowDays ngày.
 *                (Vì BE không trả ngày cấp nên không tính được % thời hạn gốc;
 *                 dùng thang cố định để thanh vẫn có ý nghĩa trực quan.)
 *   warnDays   : dưới mức này -> cam   (mặc định 90)
 *   dangerDays : dưới mức này -> đỏ    (mặc định 30)
 *
 * Màu: > warnDays xanh ngọc | dangerDays..warnDays cam | <= dangerDays đỏ
 * Đã hết hạn: thanh rỗng + chữ đỏ.
 * -----------------------------------------------------------------------
 */

const COLOR_OK = "#6E9C8F";
const COLOR_WARN = "#D89B4A";
const COLOR_DANGER = "#C1502E";
const COLOR_TRACK = "#EFE8D5";

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

/** 128 -> "약 4개월 8일" | 20 -> "20일" */
function formatSpan(days) {
  const d = Math.abs(days);
  if (d < 30) return `${d}일`;
  const months = Math.floor(d / 30);
  const rest = d % 30;
  return rest === 0 ? `${months}개월` : `${months}개월 ${rest}일`;
}

function formatDate(dateStr) {
  return dateStr ? dateStr.replaceAll("-", ".") : "—";
}

export default function ExpiryMeter({
  label,
  expireDate,
  windowDays = 365,
  warnDays = 90,
  dangerDays = 30,
}) {
  const days = daysUntil(expireDate);

  // Animate thanh từ 0 -> giá trị thật khi mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (days === null) {
    return (
      <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F3EA] px-3 py-2">
        <span className="text-xs text-[#8B8471]">{label}</span>
        <span className="font-mono text-sm text-[#212A3B]">—</span>
      </div>
    );
  }

  const expired = days < 0;
  const color =
    expired || days <= dangerDays
      ? COLOR_DANGER
      : days <= warnDays
        ? COLOR_WARN
        : COLOR_OK;

  const fillPct = expired ? 0 : Math.min(days / windowDays, 1) * 100;
  const dangerPct = (dangerDays / windowDays) * 100;
  const warnPct = (warnDays / windowDays) * 100;

  return (
    <div className="mt-3 rounded-xl bg-[#F7F3EA] px-3.5 py-3">
      {/* Hàng trên: nhãn + ngày hết hạn */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#8B8471]">{label}</span>
        <span className="font-mono text-[#212A3B]">
          {formatDate(expireDate)}
        </span>
      </div>

      {/* Số ngày còn lại */}
      <div className="mt-2 flex items-baseline gap-1.5">
        {expired ? (
          <>
            <span
              className="font-serif text-2xl leading-none"
              style={{ color }}
            >
              만료
            </span>
            <span className="text-xs" style={{ color }}>
              {formatSpan(days)} 지남
            </span>
          </>
        ) : (
          <>
            <span className="font-serif text-2xl leading-none text-[#1F2A44]">
              {days}
            </span>
            <span className="text-xs text-[#3C4557]">일 남음</span>
            {days >= 30 && (
              <span className="ml-auto text-[11px] text-[#9A927C]">
                약 {formatSpan(days)}
              </span>
            )}
          </>
        )}
      </div>

      {/* Thanh tiến trình */}
      <div
        className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: COLOR_TRACK }}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={windowDays}
        aria-valuenow={Math.max(days, 0)}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{
            width: mounted ? `${fillPct}%` : "0%",
            backgroundColor: color,
          }}
        />
      </div>

      {/* Mốc cảnh báo: cùng thang với thanh phía trên */}
      <div className="relative mt-1 h-4 text-[10px] text-[#9A927C]">
        <span
          className="absolute -translate-x-1/2"
          style={{ left: `${dangerPct}%` }}
        >
          {dangerDays}일
        </span>
        <span
          className="absolute -translate-x-1/2"
          style={{ left: `${warnPct}%` }}
        >
          {warnDays}일
        </span>
        <span className="absolute right-0">{windowDays}일+</span>
      </div>
    </div>
  );
}
