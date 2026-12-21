// src/components/theme.jsx
// Bộ theme dùng chung (trích từ AuthPage). Mặc định: cam.
//
// Cách dùng nhanh:
//   import { ThemedPage, Card, ThemeToggle, ui, useTheme } from "../components/theme";
//
//   function MyPage() {
//     const { themeKey, setThemeKey, toggleTheme } = useTheme();
//     return (
//       <ThemedPage themeKey={themeKey}>
//         <ThemeToggle themeKey={themeKey} onToggle={toggleTheme} />
//         <Card>
//           <input className={ui.input} />
//           <button className={ui.primaryBtn}>Lưu</button>
//         </Card>
//       </ThemedPage>
//     );
//   }

import { useState, useEffect } from "react";

// ===== 1. Màu nhấn (theme) =====
export const THEMES = {
  orange: {
    accent: "#c9683a",
    soft: "rgba(201, 104, 58, 0.1)",
    tint: "rgba(38, 24, 14, 0.5)",
  },
  pink: {
    accent: "#b8405f",
    soft: "rgba(184, 64, 95, 0.1)",
    tint: "rgba(38, 16, 24, 0.5)",
  },
};

export const DEFAULT_THEME = "orange";
const STORAGE_KEY = "klifeos-theme";

// ===== 2. Màu cố định (tông nâu ấm) =====
export const COLORS = {
  card: "#faf7f2",
  heading: "#17110b",
  text: "#2a2118",
  textBody: "#4a4239",
  textSub: "#6b625a",
  textMuted: "#7a7168",
  placeholder: "#9a9189",
  disabled: "#b0a89f",
};

// Ảnh nền dùng chung
export const BACKGROUND_IMAGE = "/auth-background.png";

// Font tiêu đề lớn (Fraunces). Có thể chuyển @import này sang <head>
// của index.html (dạng thẻ <link>) để tải font sớm hơn.
export const HEADING_FONT_CSS = `@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500&display=swap');`;
export const headingFontStyle = {
  fontFamily: "'Fraunces', serif",
  fontWeight: 600,
};

// ===== 3. Class dùng chung (màu nhấn lấy từ biến --accent) =====
// Lưu ý: input/select dùng text-base (16px) để iOS Safari không tự zoom khi focus.
export const ui = {
  // Ô nhập
  input:
    "w-full px-4 py-3 rounded-xl bg-white/70 border border-black/10 text-[#2a2118] placeholder-[#9a9189] text-base outline-none transition-colors focus:border-[var(--accent)] focus:bg-white",
  inputDisabled:
    "bg-black/[0.03] text-[#b0a89f] cursor-not-allowed border-black/5",
  // Icon nằm trong ô nhập (đặt trong div.relative, input thêm pl-10)
  fieldIcon:
    "absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9a9189] pointer-events-none",

  // Nút
  primaryBtn:
    "mt-2 px-4 py-3 rounded-xl font-semibold text-sm text-white bg-[var(--accent)] hover:brightness-110 transition disabled:opacity-60 active:scale-[0.98]",
  outlineBtn:
    "px-4 py-3 text-sm font-medium text-[var(--accent)] border border-[var(--accent)] rounded-xl hover:bg-[var(--accent-soft)] whitespace-nowrap disabled:opacity-50 transition-colors",
  socialBtn:
    "flex items-center justify-center gap-2 py-3 rounded-xl bg-white/70 border border-black/10 text-sm font-semibold text-[#2a2118] hover:bg-white transition-colors disabled:opacity-60",

  // Link
  secondaryLink:
    "text-sm text-[#7a7168] hover:text-[var(--accent)] text-center transition-colors flex items-center justify-center gap-1",
  strongLink:
    "font-semibold text-[#2a2118] hover:text-[var(--accent)] transition-colors",
  mutedLink:
    "text-xs text-[#7a7168] hover:text-[var(--accent)] text-center transition-colors",

  // Chữ
  heading: "text-3xl font-bold text-[#17110b]",
  subHeading: "text-lg font-bold text-[#17110b] flex items-center gap-2",
  subText: "text-sm text-[#6b625a]",
  hint: "text-xs text-[#7a7168] px-1 leading-relaxed",
  accentText: "text-[var(--accent)]",

  // Thanh phân cách
  divider: "h-px flex-1 bg-black/10",
  sectionHeader: "mb-6 border-b border-black/10 pb-3",

  // Thông báo
  success:
    "px-4 py-2 bg-green-500/10 text-green-700 text-sm rounded-lg flex items-center gap-2",
  error:
    "px-4 py-2 bg-red-500/10 text-red-600 text-sm rounded-lg flex items-center gap-2",
  checkOk: "flex items-center gap-1 text-xs px-1 text-green-600",
  checkFail: "flex items-center gap-1 text-xs px-1 text-red-600",

  // Checkbox
  checkbox: "w-4 h-4 rounded border-black/20 accent-[var(--accent)]",

  // Liên kết nằm ngoài card (trên nền ảnh)
  brandLink:
    "absolute left-5 top-5 z-10 flex items-center gap-2 text-lg font-bold text-white/90",
  backLink:
    "text-sm text-white/70 hover:text-white inline-flex items-center gap-1",

  // ----- Trang nằm trong AppShell (dashboard, danh sách...) -----
  // Khối nội dung (thay cho "rounded-2xl border bg-white/80 p-5")
  panel:
    "rounded-2xl border border-black/5 bg-[#faf7f2]/95 p-5 shadow-[0_8px_24px_-16px_rgba(0,0,0,0.35)]",
  panelTitle: "text-sm font-semibold text-[#6b625a]",
  panelSubTitle: "text-xs font-semibold text-[#6b625a]",
  // Khung trống / không có dữ liệu
  emptyBox:
    "rounded-xl border border-dashed border-black/10 px-4 py-6 text-center text-sm text-[#9a9189]",
  // Nút nhỏ dạng viên thuốc
  smallPrimaryBtn:
    "rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:brightness-110 transition",
  smallOutlineBtn:
    "shrink-0 rounded-full border border-black/10 px-4 py-2 text-xs font-medium text-[#2a2118] hover:bg-[var(--accent-soft)] transition-colors",
  // Nút/link viền đứt
  dashedBtn:
    "block w-full rounded-2xl border border-dashed border-black/15 px-4 py-3 text-center text-xs font-medium text-[#7a7168] hover:bg-white/60 transition-colors",
  // Link chữ gạch chân
  textLink:
    "text-xs text-[#4a4239] underline underline-offset-2 hover:text-[var(--accent)] transition-colors",
};

// Card chính (max-w-md cho form ngắn, max-w-xl cho form dài)
export const cardClass = (wide = false) =>
  `relative z-10 w-full rounded-2xl border border-black/5 bg-[#faf7f2]/95 p-6 sm:p-8 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.5)] ${
    wide ? "max-w-xl" : "max-w-md"
  }`;

// Tiêu đề lớn có chữ nhấn gradient (kiểu "Welcome Back")
export const accentGradientStyle = {
  fontWeight: 500,
  backgroundImage:
    "linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 45%, #f2b872))",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

// ===== 4. Hook chọn theme (nhớ lựa chọn giữa các page) =====
export function useTheme() {
  const [themeKey, setThemeKeyState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return THEMES[saved] ? saved : DEFAULT_THEME;
    } catch {
      return DEFAULT_THEME;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, themeKey);
    } catch {
      /* bỏ qua nếu localStorage không dùng được */
    }
  }, [themeKey]);

  const setThemeKey = (key) => {
    if (THEMES[key]) setThemeKeyState(key);
  };
  const nextThemeKey = themeKey === "orange" ? "pink" : "orange";
  const toggleTheme = () => setThemeKeyState(nextThemeKey);

  return {
    themeKey,
    theme: THEMES[themeKey],
    nextThemeKey,
    setThemeKey,
    toggleTheme,
  };
}

// ===== 5. Component =====

// Khung trang: ảnh nền + lớp phủ màu theo theme + set biến --accent.
// Mọi thứ bên trong dùng được class `ui.*` ở trên.
export function ThemedPage({
  themeKey = DEFAULT_THEME,
  children,
  className = "",
}) {
  const theme = THEMES[themeKey] || THEMES[DEFAULT_THEME];

  return (
    <div
      className={`min-h-screen relative overflow-hidden px-4 pt-20 pb-12 sm:py-12 flex flex-col items-center justify-center ${className}`}
      style={{ "--accent": theme.accent, "--accent-soft": theme.soft }}
    >
      <style>{HEADING_FONT_CSS}</style>

      <div
        className="fixed inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${BACKGROUND_IMAGE}')` }}
      />
      <div
        className="fixed inset-0 transition-colors duration-700"
        style={{ backgroundColor: theme.tint }}
      />

      {children}
    </div>
  );
}

// Card trắng ngà ở giữa trang
export function Card({ wide = false, className = "", children }) {
  return <div className={`${cardClass(wide)} ${className}`}>{children}</div>;
}

// Nút tròn góc trên phải để đổi theme
export function ThemeToggle({ themeKey, onToggle }) {
  const nextKey = themeKey === "orange" ? "pink" : "orange";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="테마 변경"
      title="테마 변경"
      className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/70 backdrop-blur transition hover:scale-105 active:scale-95"
    >
      <span
        className="block h-4 w-4 rounded-full transition-colors duration-500"
        style={{ backgroundColor: THEMES[nextKey].accent }}
      />
    </button>
  );
}

// Chỉ set biến --accent / --accent-soft + font tiêu đề, KHÔNG thêm nền hay card.
// Dùng cho page nằm trong AppShell (render qua <Outlet />). `display: contents`
// nên không ảnh hưởng layout flex/grid của AppShell.
// Gợi ý: đặt 1 lần quanh <Outlet /> trong AppShell thì mọi page con đều có sẵn.
export function ThemeScope({ themeKey = DEFAULT_THEME, children }) {
  const theme = THEMES[themeKey] || THEMES[DEFAULT_THEME];

  return (
    <div
      className="contents"
      style={{ "--accent": theme.accent, "--accent-soft": theme.soft }}
    >
      <style>{HEADING_FONT_CSS}</style>
      {children}
    </div>
  );
}
