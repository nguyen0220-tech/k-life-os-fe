import React, { useEffect, useMemo, useState } from "react";
import { fetchProfile } from "../api/profileApi";
import { Icon } from "../components/icons";
import AppShell from "../components/AppShell";

/**
 * HomePage.jsx
 * -----------------------------------------------------------------------
 * Bố cục dùng chung (Navbar + Sidebar) giờ nằm trong AppShell.
 * HomePage chỉ còn chịu trách nhiệm cho phần nội dung riêng của trang "홈":
 *   - Center: Lịch/Memo
 *   - Right: Thông tin học viên kiểu "thẻ sinh viên"
 *
 * Font gợi ý (thêm vào tailwind.config.js / global css nếu muốn đúng ý đồ):
 *   - Heading: "Noto Serif KR", serif
 *   - Body:    "Pretendard", sans-serif
 *   - Mono:    "JetBrains Mono", monospace
 *
 * HomePage tự gọi profileApi.fetchProfile() (GraphQL) khi mount để lấy:
 *   fullName, visa, visaExpire, topikLevel, topikExpire, gpa, avatarUrl
 * (Navbar trong AppShell cũng tự fetch profile riêng cho tên/avatar hiển thị ở đó.)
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
    <AppShell active="home">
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
    </AppShell>
  );
}
