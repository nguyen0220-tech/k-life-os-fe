// components/AppShell.jsx
import React, { useEffect, useState } from "react";
import { Icon } from "./icons";
import { fetchNavbarProfile } from "../api/profileApi";

// href có -> link điều hướng thật; không có href -> nút placeholder (기능 chưa làm)
export const MENU_ITEMS = [
  { key: "home", label: "홈", icon: Icon.home, href: "/home" },
  { key: "courses", label: "내 강좌", icon: Icon.book, note: "기능 1" },
  { key: "visa", label: "비자 관리", icon: Icon.visa, note: "기능 2" },
  { key: "jobs", label: "일자리", icon: Icon.briefcase, href: "/jobs" },
  { key: "schedule", label: "학사 일정", icon: Icon.calendar, note: "기능 4" },
  { key: "community", label: "커뮤니티", icon: Icon.users, note: "기능 5" },
  { key: "settings", label: "설정", icon: Icon.gear, note: "기능 6" },
];

// Logo mark dùng chung cho navbar và drawer mobile
function BrandLogo({ size = "h-9 w-9" }) {
  return (
    <div
      className={`relative grid ${size} shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1F2A44] to-[#2C3A5C] text-[#F7F3EA] shadow-sm ring-1 ring-[#6E9C8F]/40`}
    >
      <span className="font-serif text-base font-semibold leading-none tracking-tight">
        K
      </span>
      <span className="absolute -bottom-1 left-1/2 h-1 w-4 -translate-x-1/2 rounded-full bg-[#6E9C8F]" />
    </div>
  );
}

/**
 * AppShell
 * -----------------------------------------------------------------------
 * Layout dùng chung: Navbar (trên) + Sidebar menu (trái) + slot nội dung ở giữa/phải.
 * `active`     = key trong MENU_ITEMS đang được chọn (vd: "home", "jobs").
 * `sidebarTop` = (tuỳ chọn) node hiển thị phía TRÊN menu ở sidebar trái
 *                (vd: thẻ 학생증). Sidebar cuộn sticky theo cả khối này + menu.
 * Truyền children là phần nội dung chính (center + right column tuỳ page tự dựng).
 *
 * RESPONSIVE:
 *   - >= lg (1024px): sidebar hiển thị cố định như cũ (sticky bên trái).
 *   - < lg: sidebar ẩn mặc định, thay bằng nút hamburger (☰) trên navbar.
 *     Bấm vào sẽ mở sidebar dạng drawer trượt từ trái, có lớp phủ nền (backdrop).
 *     Bấm chọn 1 mục menu hoặc bấm ra ngoài backdrop sẽ tự đóng drawer.
 */
export default function AppShell({ active, sidebarTop, children }) {
  const [profile, setProfile] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchNavbarProfile()
      .then((data) => !cancelled && setProfile(data))
      .catch(() => {})
      .finally(() => !cancelled && setIsLoadingProfile(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // Khoá cuộn nền khi drawer đang mở (trải nghiệm mobile chuẩn hơn)
  useEffect(() => {
    if (isMenuOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isMenuOpen]);

  const user = profile ?? {};
  // Schema không có fullName, chỉ có firstName/lastName -> tự ghép (kiểu Hàn: 성+이름, không cách).
  const fullName = `${user.lastName ?? ""}${user.firstName ?? ""}`;
  const initials = fullName
    ? ((user.lastName?.[0] ?? "") + (user.firstName?.[0] ?? "")).toUpperCase()
    : "?";

  // Nội dung menu dùng chung cho cả sidebar tĩnh (desktop) và drawer (mobile)
  function renderMenu() {
    return (
      <ul className="space-y-1">
        {MENU_ITEMS.map((item) => {
          const ItemIcon = item.icon;
          const isActive = item.key === active;
          const content = (
            <>
              <ItemIcon
                className={`h-4.5 w-4.5 shrink-0 ${isActive ? "text-[#EFE8D5]" : "text-[#6E9C8F]"}`}
              />
              <span className="flex-1 font-medium">{item.label}</span>
              {item.note && !isActive && (
                <span className="rounded-full bg-[#EFE8D5] px-2 py-0.5 text-[10px] font-mono text-[#9A927C] group-hover:bg-white">
                  {item.note}
                </span>
              )}
            </>
          );
          const className = `group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition
            ${isActive ? "bg-[#1F2A44] text-[#F7F3EA] shadow-sm" : "text-[#3C4557] hover:bg-[#EFE8D5]"}`;

          return (
            <li key={item.key}>
              {item.href ? (
                <a
                  href={item.href}
                  className={className}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {content}
                </a>
              ) : (
                <button
                  className={className}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F3EA] text-[#212A3B] font-sans">
      {/* ---------------- NAVBAR ---------------- */}
      <header className="sticky top-0 z-20 border-b border-[#E3DAC4] bg-[#F7F3EA]/90 backdrop-blur">
        <div className="flex h-16 items-center gap-4 px-5">
          {/* Hamburger: chỉ hiện dưới lg, vì >= lg đã có sidebar cố định */}
          <button
            onClick={() => setIsMenuOpen(true)}
            aria-label="메뉴 열기"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-[#E3DAC4] bg-white/70 text-[#1F2A44] hover:bg-white lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-5 w-5"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>

          <a href="/" className="flex items-center gap-2.5">
            <BrandLogo />
            <span className="font-serif text-lg tracking-tight text-[#1F2A44]">
              KLifeOS
            </span>
          </a>

          <div className="mx-auto hidden max-w-md flex-1 items-center gap-2 rounded-full border border-[#E3DAC4] bg-white/70 px-4 py-2 md:flex">
            <Icon.search className="h-4 w-4 text-[#9A927C]" />
            <input
              placeholder="강좌, 알림, 자료 검색..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-[#9A927C]"
            />
          </div>

          <div className="ml-auto flex items-center gap-3">
            <button className="relative grid h-9 w-9 place-items-center rounded-full border border-[#E3DAC4] bg-white/70 text-[#1F2A44] hover:bg-white">
              <Icon.bell className="h-4.5 w-4.5" />
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#C1502E] ring-2 ring-[#F7F3EA]" />
            </button>
            <div className="flex items-center gap-2 rounded-full border border-[#E3DAC4] bg-white/70 py-1 pl-1 pr-3">
              {user.avatarUrl && !avatarFailed ? (
                <img
                  src={user.avatarUrl}
                  alt={fullName || "avatar"}
                  className="h-7 w-7 rounded-full object-cover"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <div className="grid h-7 w-7 place-items-center rounded-full bg-[#6E9C8F] text-xs font-semibold text-white">
                  {initials}
                </div>
              )}
              <span className="hidden text-sm font-medium sm:inline">
                {isLoadingProfile ? "불러오는 중..." : fullName || "—"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ---------------- MOBILE DRAWER (< lg) ---------------- */}
      {/* Backdrop: bấm ra ngoài để đóng menu */}
      <div
        onClick={() => setIsMenuOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-30 bg-[#1F2A44]/40 backdrop-blur-sm transition-opacity lg:hidden
          ${isMenuOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="메뉴"
        className={`fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] transform bg-[#F7F3EA] shadow-xl transition-transform duration-300 ease-out lg:hidden
          ${isMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E3DAC4] px-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="h-8 w-8" />
            <span className="font-serif text-lg tracking-tight text-[#1F2A44]">
              KLifeOS
            </span>
          </div>
          <button
            onClick={() => setIsMenuOpen(false)}
            aria-label="메뉴 닫기"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E3DAC4] text-[#1F2A44] hover:bg-[#EFE8D5]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="h-4.5 w-4.5"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="h-[calc(100%-4rem)] space-y-4 overflow-y-auto p-4">
          {sidebarTop}
          <nav className="rounded-2xl border border-[#E3DAC4] bg-white/70 p-3">
            <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
              메뉴
            </p>
            {renderMenu()}
          </nav>
        </div>
      </div>

      {/* ---------------- BODY ---------------- */}
      <div className="mx-auto flex max-w-[1400px] gap-5 px-5 py-6">
        {/* ============ LEFT: SIDEBAR TĨNH (chỉ >= lg) ============ */}
        <aside className="hidden w-60 shrink-0 lg:block">
          {/* sticky đặt ở wrapper để thẻ phía trên và menu cuộn cùng nhau */}
          <div className="sticky top-24 space-y-4">
            {sidebarTop}

            <nav className="rounded-2xl border border-[#E3DAC4] bg-white/70 p-3">
              <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
                메뉴
              </p>
              {renderMenu()}
            </nav>
          </div>
        </aside>

        {/* ============ CENTER + RIGHT: nội dung riêng của từng page ============ */}
        {children}
      </div>
    </div>
  );
}
