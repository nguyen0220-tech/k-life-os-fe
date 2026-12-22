// components/AppShell.jsx
import React, { useEffect, useState, useCallback } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./icons";
import { BrandLogo, BrandWordmark } from "./Brand";
import StudentCard from "./StudentCard";
import { ThemeScope, useTheme, ui } from "./theme";
import { fetchNavbarProfile, uploadAvatar } from "../api/profileApi";
import { logout } from "../api/authApi";

// href có -> link điều hướng thật; không có href -> nút placeholder (기능 chưa làm)
export const MENU_ITEMS = [
  { key: "home", label: "홈", icon: Icon.home, href: "/home" },
  { key: "jobs", label: "일자리", icon: Icon.briefcase, href: "/jobs" },
  {
    key: "schedule",
    label: "내 수업",
    icon: Icon.calendar,
    href: "/timetable",
  },
  {
    key: "analytics",
    label: "분석",
    icon: Icon.analytics,
    href: "/analytics",
  },
  { key: "intro", label: "서비스 소개", icon: Icon.info, href: "/" },
];

const LANGUAGE_VISAS = new Set(["D_4_1", "D_4_2"]);

// Nền trang trong app: be ấm đậm hơn card (#faf7f2) một chút để card nổi lên.
const PAGE_BG = "#f1ebe1";

// Khung menu (nav): giống ui.panel nhưng padding nhỏ hơn
const navPanelClass = ui.panel.replace("p-5", "p-3");

/**
 * AppShell (LAYOUT ROUTE)
 * -----------------------------------------------------------------------
 * Dùng trong App.jsx:
 *   <Route element={<AppShell />}>
 *     <Route path="/home" element={<HomePage />} />
 *     ...
 *   </Route>
 *
 * Shell gồm: Navbar (trên) + Sidebar trái (thẻ avatar 학생증 + menu) + <Outlet />.
 * Mỗi page chỉ render phần nội dung của mình (thường là <main className="min-w-0 flex-1">),
 * KHÔNG import / bọc AppShell nữa.
 *
 * Theme: toàn bộ shell nằm trong <ThemeScope> (màu nhấn mặc định: cam), nên
 * mọi page con dùng được var(--accent) và các class `ui.*` mà không cần
 * tự bọc ThemeScope.
 *
 * - `active` được suy ra tự động từ URL (/jobs/all, /jobs/new... đều sáng "일자리").
 * - Upload avatar: bấm vào ảnh ở thẻ 학생증 (StudentCard) để chọn ảnh -> uploadAvatar().
 *   Avatar ở navbar và thẻ cập nhật ngay vì dùng chung state `profile`.
 * - Profile chỉ fetch 1 lần khi shell mount; page con có thể gọi
 *   `const { refreshProfile } = useOutletContext();` để fetch lại (vd sau khi đổi avatar).
 * - Nút đăng xuất nằm cạnh tên hiển thị ở navbar -> logout() rồi chuyển về /login.
 *
 * RESPONSIVE:
 *   - >= lg (1024px): sidebar cố định (sticky bên trái).
 *   - < lg: sidebar ẩn, thay bằng nút hamburger mở drawer trượt từ trái.
 *     Chuyển route hoặc bấm backdrop sẽ tự đóng drawer.
 * -----------------------------------------------------------------------
 */
export default function AppShell() {
  const { themeKey } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // --- Đăng xuất ---
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // --- Upload avatar (bấm vào ảnh ở thẻ 학생증) ---
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState(null);
  const [avatarSuccess, setAvatarSuccess] = useState(false);

  // Suy ra mục menu đang chọn từ URL
  const active = MENU_ITEMS.find(
    (item) =>
      item.href &&
      (pathname === item.href || pathname.startsWith(item.href + "/")),
  )?.key;

  const loadProfile = useCallback(async () => {
    try {
      const data = await fetchNavbarProfile();
      setProfile(data);
      setProfileError(null);
      setAvatarFailed(false);
    } catch (err) {
      setProfileError(err.message ?? "정보를 불러오지 못했습니다");
    } finally {
      setIsLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Đăng xuất: logout() tự xóa accessToken + username trong localStorage,
  // kể cả khi API lỗi -> luôn chuyển về trang đăng nhập.
  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    await logout();
    navigate("/login", { replace: true });
  }, [isLoggingOut, navigate]);

  // Upload avatar: API trả thẳng URL mới -> cập nhật ngay, không cần refetch
  const handleAvatarUpload = useCallback(async (file) => {
    setAvatarUploading(true);
    setAvatarError(null);
    setAvatarSuccess(false);
    try {
      const newAvatarUrl = await uploadAvatar(file);
      setProfile((prev) => ({ ...prev, avatarUrl: newAvatarUrl }));
      setAvatarFailed(false);
      setAvatarSuccess(true);
      setTimeout(() => setAvatarSuccess(false), 3000);
    } catch (err) {
      setAvatarError(err.message ?? "아바타 업로드 실패");
    } finally {
      setAvatarUploading(false);
    }
  }, []);

  // Đóng drawer mỗi khi đổi route
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Khoá cuộn nền khi drawer đang mở
  useEffect(() => {
    if (!isMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMenuOpen]);

  const user = profile ?? {};
  // Schema không có fullName -> tự ghép (kiểu Hàn: 성+이름, không cách).
  const fullName = `${user.lastName ?? ""}${user.firstName ?? ""}`;
  const initials = fullName
    ? ((user.lastName?.[0] ?? "") + (user.firstName?.[0] ?? "")).toUpperCase()
    : "?";

  // Thẻ avatar đầu sidebar — hiện ở MỌI page trong shell
  const sidebarTop = (
    <StudentCard
      fullName={fullName}
      avatarUrl={user.avatarUrl}
      isLanguageVisa={LANGUAGE_VISAS.has(user.visa)}
      isLoading={isLoadingProfile}
      error={profileError}
      onAvatarChange={handleAvatarUpload}
      isAvatarUploading={avatarUploading}
      avatarError={avatarError}
      avatarSuccess={avatarSuccess}
    />
  );

  // Menu dùng chung cho sidebar tĩnh (desktop) và drawer (mobile)
  function renderMenu() {
    return (
      <ul className="space-y-1">
        {MENU_ITEMS.map((item) => {
          const ItemIcon = item.icon;
          const isActive = item.key === active;
          const content = (
            <>
              <ItemIcon
                className={`h-4.5 w-4.5 shrink-0 ${isActive ? "text-white" : "text-[#7a7168]"}`}
              />
              <span className="flex-1 font-medium">{item.label}</span>
              {item.note && !isActive && (
                <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-mono text-[#9a9189] group-hover:bg-white">
                  {item.note}
                </span>
              )}
            </>
          );
          const className = `group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition
            ${isActive ? "bg-[var(--accent)] text-white shadow-sm" : "text-[#4a4239] hover:bg-[var(--accent-soft)]"}`;

          return (
            <li key={item.key}>
              {item.href ? (
                <Link to={item.href} className={className}>
                  {content}
                </Link>
              ) : (
                <button
                  type="button"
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
    <ThemeScope themeKey={themeKey}>
      <div
        className="min-h-screen font-sans text-[#2a2118]"
        style={{ backgroundColor: PAGE_BG }}
      >
        {/* ---------------- NAVBAR ---------------- */}
        <header
          className="sticky top-0 z-20 border-b border-black/10 backdrop-blur"
          style={{ backgroundColor: `${PAGE_BG}e6` }}
        >
          <div className="flex h-16 items-center gap-4 px-5">
            {/* Hamburger: chỉ hiện dưới lg */}
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="메뉴 열기"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-black/10 bg-white/70 text-[#2a2118] hover:bg-white transition-colors lg:hidden"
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

            <Link to="/home" className="flex items-center gap-2.5">
              <BrandLogo />
              <BrandWordmark />
            </Link>

            <div className="mx-auto hidden max-w-md flex-1 items-center gap-2 rounded-full border border-black/10 bg-white/70 px-4 py-2 transition-colors focus-within:border-[var(--accent)] focus-within:bg-white md:flex">
              <Icon.search className="h-4 w-4 text-[#9a9189]" />
              <input
                placeholder="강좌, 알림, 자료 검색..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-[#9a9189]"
              />
            </div>

            <div className="ml-auto flex items-center gap-3">
              <button
                type="button"
                className="relative grid h-9 w-9 place-items-center rounded-full border border-black/10 bg-white/70 text-[#2a2118] hover:bg-white transition-colors"
              >
                <Icon.bell className="h-4.5 w-4.5" />
                <span
                  className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-600 ring-2"
                  style={{ "--tw-ring-color": PAGE_BG }}
                />
              </button>
              <div className="flex items-center gap-2 rounded-full border border-black/10 bg-white/70 py-1 pl-1 pr-1.5">
                {user.avatarUrl && !avatarFailed ? (
                  <img
                    src={user.avatarUrl}
                    alt={fullName || "avatar"}
                    className="h-7 w-7 rounded-full object-cover"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <div className="grid h-7 w-7 place-items-center rounded-full bg-[var(--accent)] text-xs font-semibold text-white">
                    {initials}
                  </div>
                )}
                <span className="hidden text-sm font-medium sm:inline">
                  {isLoadingProfile ? "불러오는 중..." : fullName || "—"}
                </span>

                <span
                  className="mx-0.5 h-5 w-px bg-black/10"
                  aria-hidden="true"
                />

                {/* Nút đăng xuất */}
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  aria-label="로그아웃"
                  title="로그아웃"
                  className="grid h-7 w-7 place-items-center rounded-full text-[#7a7168] transition hover:bg-[var(--accent-soft)] hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoggingOut ? (
                    <Icon.spinner className="h-4 w-4 animate-spin" />
                  ) : (
                    <Icon.logout className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* ---------------- MOBILE DRAWER (< lg) ---------------- */}
        <div
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
          className={`fixed inset-0 z-30 bg-[#17110b]/40 backdrop-blur-sm transition-opacity lg:hidden
          ${isMenuOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="메뉴"
          className={`fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] transform shadow-xl transition-transform duration-300 ease-out lg:hidden
          ${isMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
          style={{ backgroundColor: PAGE_BG }}
        >
          <div className="flex h-16 items-center justify-between border-b border-black/10 px-4">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="h-8 w-8" />
              <BrandWordmark />
            </div>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              aria-label="메뉴 닫기"
              className="grid h-9 w-9 place-items-center rounded-full border border-black/10 text-[#2a2118] hover:bg-[var(--accent-soft)] transition-colors"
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
            <nav className={navPanelClass}>
              <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9a9189]">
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
            <div className="sticky top-24 space-y-4">
              {sidebarTop}

              <nav className={navPanelClass}>
                <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9a9189]">
                  메뉴
                </p>
                {renderMenu()}
              </nav>
            </div>
          </aside>

          {/* ============ NỘI DUNG CỦA TỪNG PAGE ============ */}
          <Outlet context={{ refreshProfile: loadProfile }} />
        </div>
      </div>
    </ThemeScope>
  );
}
