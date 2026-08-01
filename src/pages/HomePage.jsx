import React, { useEffect, useMemo, useState } from "react";
import { fetchProfile } from "../api/profileApi";

/**
 * HomePage.jsx
 * -----------------------------------------------------------------------
 * Bố cục: Navbar (trên) — Sidebar chức năng (trái) — Lịch/Memo (giữa)
 *         — Thông tin học viên kiểu "thẻ sinh viên" (phải)
 *
 * Font gợi ý (thêm vào tailwind.config.js / global css nếu muốn đúng ý đồ):
 *   - Heading: "Noto Serif KR", serif   (cảm giác trang trọng, giống văn bản hành chính)
 *   - Body:    "Pretendard", sans-serif (font UI phổ biến cho tiếng Hàn)
 *   - Mono:    "JetBrains Mono", monospace (mã visa, ngày tháng, số hiệu)
 * Nếu chưa import các font trên, component vẫn chạy tốt với font hệ thống.
 *
 * HomePage tự gọi profileApi.fetchProfile() (GraphQL) khi mount để lấy:
 *   fullName, visa, visaExpire, topikLevel, topikExpire, gpa, avatarUrl
 * Phần memo lịch vẫn là state cục bộ (chưa có API lịch/memo) — xem TODO bên dưới.
 * Theo yêu cầu: KHÔNG hiển thị password, email, phone, role, isBlocked, enabled, createdAt.
 * -----------------------------------------------------------------------
 */

const VISA_LABELS = {
  D_4_1: "D-4-1 · 어학연수",
  D_4_2: "D-4-2 · 외국인유학생 사전교육",
  D_2: "D-2 · 유학",
  D_10: "D-10 · 구직",
};

const LANGUAGE_VISAS = new Set(["D_4_1", "D_4_2"]);

const TOPIK_LABELS = {
  LEVEL_1: "TOPIK I · 1급",
  LEVEL_2: "TOPIK I · 2급",
  LEVEL_3: "TOPIK II · 3급",
  LEVEL_4: "TOPIK II · 4급",
  LEVEL_5: "TOPIK II · 5급",
  LEVEL_6: "TOPIK II · 6급",
};

// ---------- Icons (inline SVG, không phụ thuộc thư viện ngoài) ----------
const Icon = {
  home: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M3 11.5 12 4l9 7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  book: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  visa: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" strokeLinecap="round" />
      <path d="M6.5 14h4" strokeLinecap="round" />
    </svg>
  ),
  chart: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4 20V10M12 20V4M20 20v-7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  calendar: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" strokeLinecap="round" />
    </svg>
  ),
  users: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="9" cy="8" r="3.2" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" strokeLinecap="round" />
      <path
        d="M16 4.5a3.2 3.2 0 0 1 0 6.4M21.5 20c0-3-2-5.3-4.8-5.9"
        strokeLinecap="round"
      />
    </svg>
  ),
  gear: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="12" cy="12" r="3.2" />
      <path
        d="M19 12a7 7 0 0 0-.14-1.4l2-1.5-2-3.4-2.36.8a7 7 0 0 0-2.4-1.4L13.6 3h-3.2l-.5 2.1a7 7 0 0 0-2.4 1.4l-2.36-.8-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .48.05.94.14 1.4l-2 1.5 2 3.4 2.36-.8a7 7 0 0 0 2.4 1.4l.5 2.1h3.2l.5-2.1a7 7 0 0 0 2.4-1.4l2.36.8 2-3.4-2-1.5c.09-.46.14-.92.14-1.4Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  bell: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9.7 18.5a2.3 2.3 0 0 0 4.6 0" strokeLinecap="round" />
    </svg>
  ),
  search: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-3.6-3.6" strokeLinecap="round" />
    </svg>
  ),
  chevronLeft: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path d="m14.5 5-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  chevronRight: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path d="m9.5 5 7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  plus: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  ),
};

// ---------- Sidebar menu (네비게이션) ----------
// href가 있으면 실제 이동 가능한 링크, 없으면 아직 미구현 기능(버튼)
const MENU_ITEMS = [
  { key: "home", label: "홈", icon: Icon.home, active: true },
  { key: "courses", label: "내 강좌", icon: Icon.book, note: "기능 1" },
  { key: "visa", label: "비자 관리", icon: Icon.visa, note: "기능 2" },
  { key: "topik", label: "TOPIK 성적", icon: Icon.chart, note: "기능 3" },
  { key: "schedule", label: "학사 일정", icon: Icon.calendar, note: "기능 4" },
  { key: "community", label: "커뮤니티", icon: Icon.users, note: "기능 5" },
  {
    key: "settings",
    label: "설정",
    icon: Icon.gear,
    note: "기능 6",
  },
];

// ---------- Helpers ----------
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const MONTH_NAMES = [
  "1월",
  "2월",
  "3월",
  "4월",
  "5월",
  "6월",
  "7월",
  "8월",
  "9월",
  "10월",
  "11월",
  "12월",
];

function pad(n) {
  return String(n).padStart(2, "0");
}
function toKey(y, m, d) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}
function buildMonthGrid(year, month) {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = firstWeekday - 1; i >= 0; i--) {
    cells.push({ day: daysInPrevMonth - i, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const nextDay = cells.length - (firstWeekday + daysInMonth) + 1;
    cells.push({ day: nextDay, inMonth: false });
  }
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

// =========================================================================

export default function HomePage() {
  const today = new Date();

  const [profile, setProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    setIsLoadingProfile(true);
    setProfileError(null);

    fetchProfile()
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((err) => {
        if (!cancelled)
          setProfileError(err.message ?? "정보를 불러오지 못했습니다");
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProfile(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const user = profile ?? {};

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(
    toKey(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const [draftMemo, setDraftMemo] = useState("");
  // TODO: 실제 메모 API 연동 시 이 부분을 교체 (user + 조회 중인 월 기준으로 fetch)
  const [memosByDay, setMemosByDay] = useState({});

  const weeks = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );
  const selectedMemos = memosByDay[selectedKey] || [];

  function goMonth(delta) {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    }
    if (m > 11) {
      m = 0;
      y += 1;
    }
    setViewMonth(m);
    setViewYear(y);
  }

  function selectDay(day, inMonth) {
    if (!inMonth) return;
    setSelectedKey(toKey(viewYear, viewMonth, day));
  }

  // "메모 추가" — 아직 백엔드 미연동, 로컬 state 데모용
  function addMemo() {
    const text = draftMemo.trim();
    if (!text) return;
    setMemosByDay((prev) => {
      const list = prev[selectedKey] || [];
      return { ...prev, [selectedKey]: [...list, text] };
    });
    setDraftMemo("");
  }

  const isLanguageVisa = LANGUAGE_VISAS.has(user.visa);
  const visaDday = daysUntil(user.visaExpire);
  const topikDday = daysUntil(user.topikExpire);

  const nameParts = (user.fullName ?? "").trim().split(/\s+/).filter(Boolean);
  const initials =
    nameParts.length > 0
      ? (
          nameParts[0][0] + (nameParts[nameParts.length - 1]?.[0] ?? "")
        ).toUpperCase()
      : "?";

  return (
    <div className="min-h-screen bg-[#F7F3EA] text-[#212A3B] font-sans">
      {/* ---------------- NAVBAR ---------------- */}
      <header className="sticky top-0 z-20 border-b border-[#E3DAC4] bg-[#F7F3EA]/90 backdrop-blur">
        <div className="flex h-16 items-center gap-4 px-5">
          <a href="/" className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-md bg-[#1F2A44] text-[#F7F3EA]">
              <span className="font-serif text-sm tracking-wide">한</span>
            </div>
            <span className="font-serif text-lg tracking-tight text-[#1F2A44]">
              StudyPass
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
                  alt={user.fullName ?? "avatar"}
                  className="h-7 w-7 rounded-full object-cover"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <div className="grid h-7 w-7 place-items-center rounded-full bg-[#6E9C8F] text-xs font-semibold text-white">
                  {initials}
                </div>
              )}
              <span className="text-sm font-medium">
                {isLoadingProfile ? "불러오는 중..." : (user.fullName ?? "—")}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ---------------- BODY: sidebar / center / right ---------------- */}
      <div className="mx-auto flex max-w-[1400px] gap-5 px-5 py-6">
        {/* ============ LEFT: SIDEBAR 메뉴 ============ */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <nav className="sticky top-24 rounded-2xl border border-[#E3DAC4] bg-white/70 p-3">
            <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
              메뉴
            </p>
            <ul className="space-y-1">
              {MENU_ITEMS.map((item) => {
                const ItemIcon = item.icon;
                const content = (
                  <>
                    <ItemIcon
                      className={`h-4.5 w-4.5 shrink-0 ${item.active ? "text-[#EFE8D5]" : "text-[#6E9C8F]"}`}
                    />
                    <span className="flex-1 font-medium">{item.label}</span>
                    {item.note && !item.active && (
                      <span className="rounded-full bg-[#EFE8D5] px-2 py-0.5 text-[10px] font-mono text-[#9A927C] group-hover:bg-white">
                        {item.note}
                      </span>
                    )}
                  </>
                );
                const className = `group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition
                  ${
                    item.active
                      ? "bg-[#1F2A44] text-[#F7F3EA] shadow-sm"
                      : "text-[#3C4557] hover:bg-[#EFE8D5]"
                  }`;

                return (
                  <li key={item.key}>
                    {item.href ? (
                      <a href={item.href} className={className}>
                        {content}
                      </a>
                    ) : (
                      <button className={className}>{content}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        {/* ============ CENTER: 개인 일정 / 메모 ============ */}
        <main className="min-w-0 flex-1">
          <div className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
            {/* Calendar header */}
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-xl text-[#1F2A44]">
                {viewYear}년 {MONTH_NAMES[viewMonth]}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => goMonth(-1)}
                  className="grid h-8 w-8 place-items-center rounded-full border border-[#E3DAC4] text-[#1F2A44] hover:bg-[#EFE8D5]"
                >
                  <Icon.chevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setViewYear(today.getFullYear());
                    setViewMonth(today.getMonth());
                    setSelectedKey(
                      toKey(
                        today.getFullYear(),
                        today.getMonth(),
                        today.getDate(),
                      ),
                    );
                  }}
                  className="rounded-full border border-[#E3DAC4] px-3 py-1.5 text-xs font-medium text-[#3C4557] hover:bg-[#EFE8D5]"
                >
                  오늘
                </button>
                <button
                  onClick={() => goMonth(1)}
                  className="grid h-8 w-8 place-items-center rounded-full border border-[#E3DAC4] text-[#1F2A44] hover:bg-[#EFE8D5]"
                >
                  <Icon.chevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekday row */}
            <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-[#9A927C]">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1.5">
                  {w}
                </div>
              ))}
            </div>

            {/* Day grid */}
            <div className="grid grid-cols-7 gap-1">
              {weeks.flat().map((cell, idx) => {
                const key = toKey(viewYear, viewMonth, cell.day);
                const isSelected = cell.inMonth && key === selectedKey;
                const isToday =
                  cell.inMonth &&
                  cell.day === today.getDate() &&
                  viewMonth === today.getMonth() &&
                  viewYear === today.getFullYear();
                const hasMemo = cell.inMonth && memosByDay[key]?.length > 0;

                return (
                  <button
                    key={idx}
                    onClick={() => selectDay(cell.day, cell.inMonth)}
                    disabled={!cell.inMonth}
                    className={`relative aspect-square rounded-xl text-sm transition
                      ${!cell.inMonth ? "text-[#D8CFB6]" : "text-[#212A3B] hover:bg-[#EFE8D5]"}
                      ${isSelected ? "bg-[#1F2A44] text-white hover:bg-[#1F2A44]" : ""}
                      ${isToday && !isSelected ? "ring-1 ring-[#6E9C8F]" : ""}
                    `}
                  >
                    {cell.day}
                    {hasMemo && (
                      <span
                        className={`absolute bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full
                          ${isSelected ? "bg-[#F7F3EA]" : "bg-[#C1502E]"}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Memo panel for selected day */}
          <div className="mt-5 rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-serif text-lg text-[#1F2A44]">
                메모 · {selectedKey}
              </h3>
              <span className="rounded-full bg-[#EFE8D5] px-2.5 py-0.5 text-[11px] font-mono text-[#9A927C]">
                기능 7 — 메모 수정/삭제
              </span>
            </div>

            <ul className="mb-4 space-y-2">
              {selectedMemos.length === 0 && (
                <li className="rounded-xl border border-dashed border-[#E3DAC4] px-4 py-6 text-center text-sm text-[#9A927C]">
                  이 날짜에 등록된 메모가 없습니다.
                </li>
              )}
              {selectedMemos.map((m, i) => (
                <li
                  key={i}
                  className="flex items-center gap-3 rounded-xl border border-[#E3DAC4] bg-[#FCFAF3] px-4 py-2.5 text-sm"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#6E9C8F]" />
                  {m}
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-2">
              <input
                value={draftMemo}
                onChange={(e) => setDraftMemo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addMemo()}
                placeholder="이 날짜에 대한 메모를 입력하세요..."
                className="flex-1 rounded-xl border border-[#E3DAC4] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#6E9C8F]"
              />
              <button
                onClick={addMemo}
                className="flex items-center gap-1.5 rounded-xl bg-[#1F2A44] px-4 py-2.5 text-sm font-medium text-[#F7F3EA] hover:bg-[#2C3A5C]"
              >
                <Icon.plus className="h-4 w-4" />
                추가
              </button>
            </div>
          </div>
        </main>

        {/* ============ RIGHT: 학생 정보 (카드형) ============ */}
        <aside className="hidden w-80 shrink-0 xl:block">
          <div className="sticky top-24 space-y-4">
            {/* --- Student card --- */}
            <div className="overflow-hidden rounded-2xl border border-[#E3DAC4] bg-[#1F2A44] text-[#F7F3EA] shadow-sm">
              <div className="flex items-center justify-between px-5 pt-4 text-[11px] font-mono uppercase tracking-widest text-[#B7C4D9]">
                <span>학생증</span>
                {profileError && (
                  <span className="text-[#E39B7B]">불러오기 오류</span>
                )}
              </div>

              <div className="flex items-center gap-4 px-5 pb-4 pt-3">
                {user.avatarUrl && !avatarFailed ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName ?? "avatar"}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-[#3C4B6E]"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#6E9C8F] font-serif text-xl text-white">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-serif text-lg leading-tight">
                    {isLoadingProfile
                      ? "불러오는 중..."
                      : profileError
                        ? "불러오지 못함"
                        : (user.fullName ?? "데이터 없음")}
                  </p>
                  {profileError && (
                    <p className="truncate font-mono text-xs text-[#E39B7B]">
                      {profileError}
                    </p>
                  )}
                </div>
              </div>

              <div
                className={`h-1.5 w-full ${isLanguageVisa ? "bg-[#6E9C8F]" : "bg-[#D89B4A]"}`}
              />
            </div>

            {/* --- Visa info --- */}
            <div className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Icon.visa className="h-4 w-4 text-[#6E9C8F]" />
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9A927C]">
                  비자 정보
                </h4>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-serif text-base text-[#1F2A44]">
                  {isLoadingProfile
                    ? "불러오는 중..."
                    : (VISA_LABELS[user.visa] ?? user.visa ?? "데이터 없음")}
                </span>
                {isLanguageVisa && (
                  <span className="rounded-full bg-[#E7F0EC] px-2 py-0.5 text-[10px] font-medium text-[#4E7C6E]">
                    어학연수 비자
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F3EA] px-3 py-2">
                <span className="text-xs text-[#8B8471]">비자 만료일</span>
                <span className="font-mono text-sm text-[#212A3B]">
                  {user.visaExpire ?? "—"}
                </span>
              </div>

              {visaDday !== null && (
                <p
                  className={`mt-2 text-right text-xs font-medium ${
                    visaDday <= 30 ? "text-[#C1502E]" : "text-[#6E9C8F]"
                  }`}
                >
                  {visaDday >= 0
                    ? `${visaDday}일 남음`
                    : `${Math.abs(visaDday)}일 지남 (만료)`}
                </p>
              )}
            </div>

            {/* --- TOPIK & GPA info --- */}
            <div className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Icon.chart className="h-4 w-4 text-[#6E9C8F]" />
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9A927C]">
                  학업 정보
                </h4>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-[#3C4557]">TOPIK 등급</span>
                <span className="font-serif text-sm text-[#1F2A44]">
                  {TOPIK_LABELS[user.topikLevel] ?? user.topikLevel ?? "없음"}
                </span>
              </div>

              {user.topikExpire && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F3EA] px-3 py-2">
                  <span className="text-xs text-[#8B8471]">자격 만료일</span>
                  <span className="font-mono text-sm text-[#212A3B]">
                    {user.topikExpire}
                  </span>
                </div>
              )}
              {topikDday !== null && (
                <p
                  className={`mt-2 text-right text-xs font-medium ${
                    topikDday <= 30 ? "text-[#C1502E]" : "text-[#6E9C8F]"
                  }`}
                >
                  {topikDday >= 0
                    ? `${topikDday}일 남음`
                    : `${Math.abs(topikDday)}일 지남 (만료)`}
                </p>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-[#E3DAC4] pt-4">
                <span className="text-sm text-[#3C4557]">평점 (GPA)</span>
                <span className="font-serif text-2xl text-[#1F2A44]">
                  {user.gpa?.toFixed(2) ?? "—"}
                </span>
              </div>
            </div>

            <a
              href="/profile-setting"
              className="block w-full rounded-2xl border border-dashed border-[#C9BE9E] px-4 py-3 text-center text-xs font-medium text-[#9A927C] hover:bg-white/60"
            >
              프로필 편집
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
