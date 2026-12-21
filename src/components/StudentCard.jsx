//components/StudentCard.jsx
import React, { useEffect, useRef, useState } from "react";
import { ui, headingFontStyle } from "./theme";

/**
 * StudentCard.jsx
 * -----------------------------------------------------------------------
 * Thẻ 학생증 gọn để đặt ở trên cùng của sidebar trái.
 * KHÔNG hiển thị tên (tên đã có trên Navbar) — chỉ còn avatar + dải màu visa.
 *
 * Props:
 *   fullName         : chỉ dùng cho alt của ảnh và chữ cái viết tắt khi không có avatar
 *   avatarUrl        : string | null
 *   isLanguageVisa   : boolean  -> dải màu xanh lá (어학연수) hoặc cam theme (khác)
 *   isLoading        : boolean
 *   error            : string | null
 *
 * Upload avatar (AppShell truyền vào):
 *   onAvatarChange(file) : gọi khi chọn ảnh. Không truyền -> avatar không bấm được.
 *   isAvatarUploading    : đang upload (overlay + spinner luôn hiện)
 *   avatarError          : chuỗi lỗi upload | null
 *   avatarSuccess        : true -> hiện "아바타가 변경되었습니다"
 *
 * Màu: dùng theme chung (khối sáng giống các card khác, dải màu cam ở đáy).
 * -----------------------------------------------------------------------
 */

// Khối của theme nhưng không có padding (dải màu ở đáy sát mép card)
const cardClass = `${ui.panel.replace("p-5", "p-0")} overflow-hidden`;

function getInitials(fullName) {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  // Tên Hàn ghép liền (không có khoảng trắng) -> chỉ lấy 1 chữ đầu, tránh lặp "김김"
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + (parts[parts.length - 1]?.[0] ?? "")).toUpperCase();
}

function CameraIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...props}
    >
      <path
        d="M4 8h3l2-2h6l2 2h3v11H4V8Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="3.2" />
    </svg>
  );
}

function SpinnerIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function StudentCard({
  fullName,
  avatarUrl,
  isLanguageVisa,
  isLoading,
  error,
  onAvatarChange,
  isAvatarUploading = false,
  avatarError = null,
  avatarSuccess = false,
}) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const fileInputRef = useRef(null);
  const canUpload = typeof onAvatarChange === "function";

  // Ảnh mới -> thử load lại
  useEffect(() => {
    setAvatarFailed(false);
  }, [avatarUrl]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // cho phép chọn lại cùng 1 file lần sau
    if (file && canUpload) onAvatarChange(file);
  }

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between px-4 pt-3 text-[11px] font-mono uppercase tracking-widest text-[#9a9189]">
        <span>학생증</span>
        {error && (
          <span className="text-red-600" title={error}>
            불러오기 오류
          </span>
        )}
      </div>

      <div className="flex flex-col items-center px-4 pb-4 pt-3">
        {isLoading ? (
          <div className="h-20 w-20 animate-pulse rounded-xl bg-black/10 motion-reduce:animate-none" />
        ) : (
          <button
            type="button"
            onClick={() => canUpload && fileInputRef.current?.click()}
            disabled={!canUpload || isAvatarUploading}
            title={canUpload ? "아바타 변경" : undefined}
            className={`group relative h-20 w-20 ${
              canUpload ? "cursor-pointer" : "cursor-default"
            } disabled:cursor-wait`}
          >
            {avatarUrl && !avatarFailed ? (
              <img
                src={avatarUrl}
                alt={fullName ?? "avatar"}
                className="h-20 w-20 rounded-xl object-cover ring-1 ring-black/10"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <div
                className="grid h-20 w-20 place-items-center rounded-xl bg-[var(--accent)] text-2xl text-white"
                style={headingFontStyle}
              >
                {getInitials(fullName)}
              </div>
            )}

            {(canUpload || isAvatarUploading) && (
              <span
                className={`absolute inset-0 grid place-items-center rounded-xl bg-black/50 transition-opacity ${
                  isAvatarUploading
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100"
                }`}
              >
                {isAvatarUploading ? (
                  <SpinnerIcon className="h-6 w-6 animate-spin text-white motion-reduce:animate-none" />
                ) : (
                  <CameraIcon className="h-5 w-5 text-white" />
                )}
              </span>
            )}
          </button>
        )}

        {canUpload && (
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
        )}

        {isAvatarUploading && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-[#6b625a]">
            <SpinnerIcon className="h-3 w-3 animate-spin motion-reduce:animate-none" />
            업로드 중...
          </p>
        )}
        {avatarSuccess && !isAvatarUploading && (
          <p className="mt-2 text-xs text-green-700">아바타가 변경되었습니다</p>
        )}
        {avatarError && (
          <p className="mt-2 text-center text-xs text-red-600">{avatarError}</p>
        )}
      </div>

      <div
        className={`h-1.5 w-full ${
          isLanguageVisa ? "bg-green-600" : "bg-[var(--accent)]"
        }`}
      />
    </div>
  );
}
