//components/StudentCard.jsx
import React, { useState } from "react";

/**
 * StudentCard.jsx
 * -----------------------------------------------------------------------
 * Thẻ 학생증 gọn để đặt ở trên cùng của sidebar trái.
 * KHÔNG hiển thị tên (tên đã có trên Navbar) — chỉ còn avatar + dải màu visa.
 *
 * Props:
 *   fullName         : chỉ dùng cho alt của ảnh và chữ cái viết tắt khi không có avatar
 *   avatarUrl        : string | null
 *   isLanguageVisa   : boolean  -> dải màu xanh ngọc (어학연수) hoặc cam (khác)
 *   isLoading        : boolean
 *   error            : string | null
 * -----------------------------------------------------------------------
 */

function getInitials(fullName) {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts[parts.length - 1]?.[0] ?? "")).toUpperCase();
}

export default function StudentCard({
  fullName,
  avatarUrl,
  isLanguageVisa,
  isLoading,
  error,
}) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E3DAC4] bg-[#1F2A44] text-[#F7F3EA] shadow-sm">
      <div className="flex items-center justify-between px-4 pt-3 text-[11px] font-mono uppercase tracking-widest text-[#B7C4D9]">
        <span>학생증</span>
        {error && (
          <span className="text-[#E39B7B]" title={error}>
            불러오기 오류
          </span>
        )}
      </div>

      <div className="flex justify-center px-4 pb-4 pt-3">
        {isLoading ? (
          <div className="h-20 w-20 animate-pulse rounded-xl bg-[#2C3A5C] motion-reduce:animate-none" />
        ) : avatarUrl && !avatarFailed ? (
          <img
            src={avatarUrl}
            alt={fullName ?? "avatar"}
            className="h-20 w-20 rounded-xl object-cover ring-1 ring-[#3C4B6E]"
            onError={() => setAvatarFailed(true)}
          />
        ) : (
          <div className="grid h-20 w-20 place-items-center rounded-xl bg-[#6E9C8F] font-serif text-2xl text-white">
            {getInitials(fullName)}
          </div>
        )}
      </div>

      <div
        className={`h-1.5 w-full ${isLanguageVisa ? "bg-[#6E9C8F]" : "bg-[#D89B4A]"}`}
      />
    </div>
  );
}
