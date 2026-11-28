// src/pages/HomePage.jsx

import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMyDashboard } from "../api/dashboardApi";
import { fetchHolidays } from "../api/holidayApi";
import { Icon } from "../components/icons";
import WeeklyWorkHoursCard from "../components/WeeklyWorkHoursCard";
import ExpiryMeter from "../components/ExpiryMeter";

/**
 * Page này được render qua <Outlet /> của AppShell (layout route), nên
 * KHÔNG tự bọc AppShell nữa. Navbar + sidebar trái (avatar + menu) do
 * AppShell lo. HomePage chỉ trả về:
 *   - <main>  : 오늘의 수업 + Lịch/Memo (+ thông tin visa/giờ làm/học vấn ở < xl)
 *   - <aside> : Visa, giờ làm thêm, học vấn (>= xl)
 * Dùng Fragment để <main>/<aside> là con trực tiếp của container flex trong AppShell.
 *
 * HomePage tự gọi profileApi.fetchMyDashboard() (GraphQL `myDashboard`)
 * khi mount để lấy trong 1 request:
 *   visa, visaExpire, topikLevel, topikExpire, gpa,
 *   weeklyWorkHours { allowedWorkMinutes, totalWorkMinutes, timeStatus },
 *   todayCourses [{ id, courseName, credits, type, courseTimes[] }]
 *
 * HomePage cũng gọi fetchHolidays theo tháng đang xem để:
 *   - Tô đỏ ngày lễ trong lịch (hiện tên ngày lễ khi hover / trong danh sách dưới lịch)
 *   - Chủ nhật luôn được tô đỏ
 * Backend có thể trả về ngày lễ của cả năm (cache theo năm), nên FE luôn lọc
 * lại theo tháng đang xem (`monthHolidays`) trước khi hiển thị.
 *
 * Lịch hiển thị theo thứ tự Thứ Hai -> Chủ Nhật (cột cuối = Chủ Nhật).
 * Phần memo lịch vẫn là state cục bộ (chưa có API) — xem TODO bên dưới.
 *
 * RESPONSIVE (thông tin bên phải):
 *   - >= xl: cột sidebar phải cố định.
 *   - < xl: cột phải ẩn, nội dung render lại DƯỚI phần lịch/memo (`renderProfileInfo`).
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

// BE trả UNKNOW (hoặc null/undefined) khi user chưa có kết quả TOPIK
const NO_TOPIK_VALUES = new Set(["UNKNOW", null, undefined]);
function isNoTopik(level) {
  return NO_TOPIK_VALUES.has(level);
}

// Nhãn hiển thị cho enum CourseType. Chưa biết các giá trị BE trả về nên để
// trống: giá trị không có trong map sẽ hiện nguyên chuỗi enum.
// Ví dụ: { MAJOR: "전공", ELECTIVE: "교양" }
const COURSE_TYPE_LABELS = {};

// Nhãn thứ cho CourseTime.dayOfWeek (DayOfWeek: MONDAY..SUNDAY).
// Giá trị không khớp sẽ hiện nguyên chuỗi BE trả về.
const DAY_LABELS = {
  MONDAY: "월",
  TUESDAY: "화",
  WEDNESDAY: "수",
  THURSDAY: "목",
  FRIDAY: "금",
  SATURDAY: "토",
  SUNDAY: "일",
};

// ---------- Helpers ----------
// Thứ tự cột của lịch: Thứ Hai -> Chủ Nhật (cột cuối = Chủ Nhật)
const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];
const SUNDAY_COLUMN = 6;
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
/** (year, month:0-indexed) -> "YYYY-MM" (GraphQL 쿼리용) */
function toYearMonthString(year, month) {
  return `${year}-${pad(month + 1)}`;
}
function buildMonthGrid(year, month) {
  // Date.getDay(): CN = 0 ... T7 = 6  ->  đổi sang T2 = 0 ... CN = 6
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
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

/** "09:00:00" -> "09:00" (giữ nguyên nếu đã là HH:mm) */
function formatTime(t) {
  return t ? String(t).slice(0, 5) : "";
}

/** Giờ bắt đầu sớm nhất của 1 môn, dùng để sắp xếp danh sách (chuỗi rỗng nếu không có). */
function firstStartTime(course) {
  const times = (course.courseTimes ?? [])
    .map((t) => t.startTime)
    .filter(Boolean)
    .sort();
  return times[0] ?? "";
}

// ---------- 오늘의 수업 ----------
function TodayCoursesCard({ courses, isLoading }) {
  const sorted = useMemo(
    () =>
      [...(courses ?? [])].sort((a, b) =>
        firstStartTime(a).localeCompare(firstStartTime(b)),
      ),
    [courses],
  );

  return (
    <div className="mb-5 rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon.calendar className="h-4 w-4 text-[#6E9C8F]" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9A927C]">
            오늘의 수업
          </h4>
        </div>
        <Link
          to="/timetable"
          title="시간표"
          aria-label="시간표로 이동"
          className="grid h-8 w-8 place-items-center rounded-full border border-[#E3DAC4] text-[#6E9C8F] transition hover:bg-[#EFE8D5]"
        >
          <Icon.calendarPlus className="h-4 w-4" />
        </Link>
      </div>

      {isLoading ? (
        <p className="py-4 text-center text-sm text-[#9A927C]">
          불러오는 중...
        </p>
      ) : sorted.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#E3DAC4] px-4 py-6 text-center text-sm text-[#9A927C]">
          오늘은 수업이 없습니다.
        </p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((c) => (
            <li
              key={c.id}
              className="rounded-xl border border-[#E3DAC4] bg-[#FCFAF3] px-4 py-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-serif text-base text-[#1F2A44]">
                    {c.courseName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#9A927C]">
                    {c.credits}학점
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#E7F0EC] px-2 py-0.5 text-[10px] font-medium text-[#4E7C6E]">
                  {COURSE_TYPE_LABELS[c.type] ?? c.type}
                </span>
              </div>

              {c.courseTimes?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {c.courseTimes.map((t) => (
                    <span
                      key={t.id}
                      className="rounded-lg bg-[#F7F3EA] px-2 py-1 font-mono text-[11px] text-[#212A3B]"
                    >
                      {DAY_LABELS[t.dayOfWeek] ?? t.dayOfWeek}{" "}
                      {formatTime(t.startTime)}–{formatTime(t.endTime)}
                      {t.location && (
                        <span className="text-[#9A927C]"> · {t.location}</span>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// =========================================================================

export default function HomePage() {
  const today = new Date();

  const [dashboardData, setDashboardData] = useState(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    setIsLoadingDashboard(true);
    setDashboardError(null);

    fetchMyDashboard()
      .then((data) => {
        if (!cancelled) setDashboardData(data);
      })
      .catch((err) => {
        if (!cancelled)
          setDashboardError(err.message ?? "정보를 불러오지 못했습니다");
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDashboard(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const dashboard = dashboardData ?? {};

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

  // --- 공휴일 (보고 있는 달 기준으로 조회) ---
  const yearMonth = useMemo(
    () => toYearMonthString(viewYear, viewMonth),
    [viewYear, viewMonth],
  );
  const [holidays, setHolidays] = useState([]);
  const [isLoadingHolidays, setIsLoadingHolidays] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoadingHolidays(true);
    fetchHolidays(yearMonth)
      .then((data) => !cancelled && setHolidays(data ?? []))
      .catch(() => !cancelled && setHolidays([]))
      .finally(() => !cancelled && setIsLoadingHolidays(false));
    return () => {
      cancelled = true;
    };
  }, [yearMonth]);

  // BE có thể trả ngày lễ của cả năm -> chỉ giữ ngày lễ thuộc tháng đang xem
  // (date dạng "YYYY-MM-DD", yearMonth dạng "YYYY-MM"), sắp xếp theo ngày.
  const monthHolidays = useMemo(
    () =>
      holidays
        .filter((h) => h.date.startsWith(`${yearMonth}-`))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [holidays, yearMonth],
  );

  const holidayMap = useMemo(() => {
    const map = new Map();
    monthHolidays.forEach((h) => map.set(h.date, h.dateName));
    return map;
  }, [monthHolidays]);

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

  const isLanguageVisa = LANGUAGE_VISAS.has(dashboard.visa);
  const selectedHolidayName = holidayMap.get(selectedKey);
  const hasTopik = !isNoTopik(dashboard.topikLevel);

  // ---------------------------------------------------------------------
  // Khối thông tin 비자/근무시간/학업정보 — dùng chung cho bản desktop
  // (sidebar phải, >= xl) và bản mobile (dưới lịch, < xl).
  // ---------------------------------------------------------------------
  function renderProfileInfo() {
    return (
      <>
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
              {isLoadingDashboard
                ? "불러오는 중..."
                : (VISA_LABELS[dashboard.visa] ??
                  dashboard.visa ??
                  "데이터 없음")}
            </span>
            {isLanguageVisa && (
              <span className="rounded-full bg-[#E7F0EC] px-2 py-0.5 text-[10px] font-medium text-[#4E7C6E]">
                어학연수 비자
              </span>
            )}
          </div>

          <ExpiryMeter label="비자 만료일" expireDate={dashboard.visaExpire} />
        </div>

        {/* --- Weekly work hours (chart) --- */}
        <WeeklyWorkHoursCard
          data={dashboard.weeklyWorkHours}
          isLoading={isLoadingDashboard}
        />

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
            <span
              className={
                hasTopik
                  ? "font-serif text-sm text-[#1F2A44]"
                  : "font-serif text-sm text-[#9A927C]"
              }
            >
              {isLoadingDashboard
                ? "불러오는 중..."
                : hasTopik
                  ? (TOPIK_LABELS[dashboard.topikLevel] ?? dashboard.topikLevel)
                  : "없음"}
            </span>
          </div>

          {hasTopik && dashboard.topikExpire && (
            <ExpiryMeter
              label="자격 만료일"
              expireDate={dashboard.topikExpire}
              windowDays={730}
            />
          )}

          <div className="mt-4 flex items-center justify-between border-t border-[#E3DAC4] pt-4">
            <span className="text-sm text-[#3C4557]">평점 (GPA)</span>
            <span className="font-serif text-2xl text-[#1F2A44]">
              {dashboard.gpa?.toFixed(2) ?? "—"}
            </span>
          </div>
        </div>

        <Link
          to="/profile-setting"
          className="block w-full rounded-2xl border border-dashed border-[#C9BE9E] px-4 py-3 text-center text-xs font-medium text-[#9A927C] hover:bg-white/60"
        >
          프로필 편집
        </Link>
      </>
    );
  }

  return (
    <>
      {/* ============ CENTER: 오늘의 수업 + 개인 일정 / 메모 ============ */}
      <main className="min-w-0 flex-1">
        {dashboardError && (
          <div className="mb-4 rounded-2xl border border-[#E9C1B2] bg-[#FBEAE3] px-4 py-3 text-sm text-[#A24A2C]">
            {dashboardError}
          </div>
        )}

        {/* --- 오늘의 수업 --- */}
        <TodayCoursesCard
          courses={dashboard.todayCourses}
          isLoading={isLoadingDashboard}
        />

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

          {/* Weekday row (월 → 일) */}
          <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-[#9A927C]">
            {WEEKDAYS.map((w, i) => (
              <div
                key={w}
                className={
                  i === SUNDAY_COLUMN ? "py-1.5 text-[#C1502E]" : "py-1.5"
                }
              >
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
              const columnIndex = idx % 7; // 0 = 월요일 ... 6 = 일요일
              const isSunday = columnIndex === SUNDAY_COLUMN;
              const holidayName = cell.inMonth ? holidayMap.get(key) : null;
              const isHoliday = Boolean(holidayName);
              const isRedDay = cell.inMonth && (isSunday || isHoliday);

              return (
                <button
                  key={idx}
                  onClick={() => selectDay(cell.day, cell.inMonth)}
                  disabled={!cell.inMonth}
                  title={holidayName || undefined}
                  className={`relative aspect-square rounded-xl text-sm transition
                    ${!cell.inMonth ? "text-[#D8CFB6]" : "text-[#212A3B] hover:bg-[#EFE8D5]"}
                    ${isRedDay && !isSelected ? "font-semibold text-[#C1502E]" : ""}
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

          {/* Holiday list (해당 달) */}
          {!isLoadingHolidays && monthHolidays.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-dashed border-[#E3DAC4] pt-3 text-xs text-[#9A927C]">
              {monthHolidays.map((h) => (
                <span key={h.date} className="flex items-center gap-1">
                  <Icon.calendar className="h-3 w-3 text-[#C1502E]" />
                  {Number(h.date.split("-")[2])}일 · {h.dateName}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Memo panel for selected day */}
        <div className="mt-5 rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-serif text-lg text-[#1F2A44]">
              메모 · {selectedKey}
              {selectedHolidayName && (
                <span className="rounded-full bg-[#FBEAE3] px-2 py-0.5 text-xs font-medium text-[#A24A2C]">
                  {selectedHolidayName}
                </span>
              )}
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

        {/* ============ MOBILE/TABLET (< xl): 학생 정보 dưới lịch ============ */}
        <div className="mt-5 space-y-4 xl:hidden">{renderProfileInfo()}</div>
      </main>

      {/* ============ RIGHT (>= xl): 학생 정보 (카드형) ============ */}
      <aside className="hidden w-80 shrink-0 xl:block">
        <div className="sticky top-24 space-y-4">{renderProfileInfo()}</div>
      </aside>
    </>
  );
}
