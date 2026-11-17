// pages/TimetablePage.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/icons";
import { fetchCurrentTimetable, SEMESTERS } from "../api/timetableApi";

/**
 * TimetablePage (LMS · 시간표)
 * -----------------------------------------------------------------------
 * Page nằm trong AppShell nên chỉ render phần nội dung (<main>).
 * Route: /timetable
 *
 * Dữ liệu: `fetchCurrentTimetable` (GraphQL `currentTimetable`) -> học kỳ hiện tại
 * kèm courses -> courseTimes. Page "làm phẳng" mỗi (môn × giờ học) thành một
 * "tiết" (session) để vẽ lên lưới:
 *   { id, courseId, name, credits, type, day, startTime, endTime, room }
 *   - day: enum DayOfWeek của backend ("MONDAY"…"SUNDAY")
 *   - startTime / endTime: "HH:mm"
 *
 * RESPONSIVE:
 *   - >= md (768px): lưới thời khóa biểu tuần (giờ theo trục dọc, thứ theo cột).
 *   - <  md: dạng "agenda": thanh chọn thứ + danh sách các tiết trong ngày.
 *
 * Tự điều chỉnh theo dữ liệu:
 *   - Mặc định hiện 월~금; chỉ thêm 토 / 일 khi có tiết vào những ngày đó.
 *   - Khung giờ mặc định 08:00–19:00, tự mở rộng nếu có tiết ngoài khoảng này.
 *
 * TẠO THỜI KHÓA BIỂU / THÊM MÔN: nút "시간표 만들기" chuyển sang
 * TimetableManagePage (route /timetable/manage).
 * -----------------------------------------------------------------------
 */

// ---------------- Cấu hình hiển thị ----------------
// value khớp enum java.time.DayOfWeek; jsDay khớp Date.getDay()
const ALL_DAYS = [
  { value: "MONDAY", label: "월", full: "월요일", jsDay: 1 },
  { value: "TUESDAY", label: "화", full: "화요일", jsDay: 2 },
  { value: "WEDNESDAY", label: "수", full: "수요일", jsDay: 3 },
  { value: "THURSDAY", label: "목", full: "목요일", jsDay: 4 },
  { value: "FRIDAY", label: "금", full: "금요일", jsDay: 5 },
  { value: "SATURDAY", label: "토", full: "토요일", jsDay: 6 },
  { value: "SUNDAY", label: "일", full: "일요일", jsDay: 0 },
];
const DEFAULT_HOUR_START = 8; // 08:00
const DEFAULT_HOUR_END = 19; // 19:00
const HOUR_H = 56; // chiều cao mỗi giờ (px) — chỉ dùng cho lưới desktop

const PALETTE = [
  {
    bg: "bg-[#DDEBE6]",
    border: "border-[#6E9C8F]",
    text: "text-[#2F5A4E]",
    dot: "bg-[#6E9C8F]",
  },
  {
    bg: "bg-[#E4E8F3]",
    border: "border-[#1F2A44]",
    text: "text-[#1F2A44]",
    dot: "bg-[#1F2A44]",
  },
  {
    bg: "bg-[#F6E1D8]",
    border: "border-[#C1502E]",
    text: "text-[#8A3318]",
    dot: "bg-[#C1502E]",
  },
  {
    bg: "bg-[#EFE8D5]",
    border: "border-[#9A927C]",
    text: "text-[#5E573F]",
    dot: "bg-[#9A927C]",
  },
];

// ---------------- Helpers ----------------
function startOfWeek(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // về thứ Hai
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + (m || 0);
}

function pad(n) {
  return String(n).padStart(2, "0");
}

// LocalTime từ server có thể là "09:00:00" -> chỉ lấy "09:00"
function formatTime(value) {
  return typeof value === "string" ? value.slice(0, 5) : "";
}

// Màu theo môn học: các tiết của cùng một môn luôn cùng màu
function colorOf(id) {
  const s = String(id);
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

function byStartTime(a, b) {
  return toMinutes(a.startTime) - toMinutes(b.startTime);
}

function normalizeSemester(value) {
  const found = SEMESTERS.find((s) => s.value === value || s.label === value);
  return found ? found.value : value;
}

function semesterLabel(value) {
  const key = normalizeSemester(value);
  return SEMESTERS.find((s) => s.value === key)?.label ?? value;
}

// currentTimetable -> mảng "tiết" phẳng để vẽ
function flattenSessions(timetable) {
  const out = [];
  for (const c of timetable?.courses ?? []) {
    if (!c) continue;
    for (const t of c.courseTimes ?? []) {
      if (!t) continue;
      out.push({
        id: `${c.id}-${t.id}`,
        courseId: c.id,
        name: c.courseName,
        credits: c.credits,
        type: c.type,
        day: t.dayOfWeek,
        startTime: formatTime(t.startTime),
        endTime: formatTime(t.endTime),
        room: t.location,
      });
    }
  }
  return out;
}

// Nhãn loại lớp + icon
function TypeBadge({ type, className = "" }) {
  const online = type === "ONLINE";
  const Cmp = online ? Icon.monitor : Icon.building;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
        online ? "bg-[#DDEBE6] text-[#2F5A4E]" : "bg-[#E4E8F3] text-[#1F2A44]"
      } ${className}`}
    >
      <Cmp className="h-3 w-3" />
      {online ? "온라인" : "대면"}
    </span>
  );
}

// ---------------- Page ----------------
export default function TimetablePage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [timetable, setTimetable] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [now, setNow] = useState(() => new Date());

  // Ngày đang chọn ở chế độ mobile (enum DayOfWeek); mặc định: hôm nay
  const [activeDay, setActiveDay] = useState(
    () => ALL_DAYS.find((d) => d.jsDay === new Date().getDay())?.value,
  );

  // Cập nhật "bây giờ" mỗi phút (cho đường kẻ giờ hiện tại)
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setTimetable(await fetchCurrentTimetable());
    } catch (err) {
      setError(err.message ?? "시간표를 불러오지 못했습니다");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const sessions = useMemo(() => flattenSessions(timetable), [timetable]);
  const courses = useMemo(
    () => (timetable?.courses ?? []).filter(Boolean),
    [timetable],
  );
  const totalCredits = useMemo(
    () => courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0),
    [courses],
  );

  // Các cột hiển thị: 월~금, thêm 토/일 nếu có tiết
  const visibleDays = useMemo(() => {
    const has = (v) => sessions.some((s) => s.day === v);
    const count = has("SUNDAY") ? 7 : has("SATURDAY") ? 6 : 5;
    return ALL_DAYS.slice(0, count);
  }, [sessions]);

  // Khung giờ: mặc định 8–19, mở rộng nếu cần
  const { hourStart, hourEnd } = useMemo(() => {
    let start = DEFAULT_HOUR_START;
    let end = DEFAULT_HOUR_END;
    for (const s of sessions) {
      start = Math.min(start, Math.floor(toMinutes(s.startTime) / 60));
      end = Math.max(end, Math.ceil(toMinutes(s.endTime) / 60));
    }
    return { hourStart: Math.max(0, start), hourEnd: Math.min(24, end) };
  }, [sessions]);

  const weekStart = useMemo(() => {
    const base = startOfWeek(new Date());
    base.setDate(base.getDate() + weekOffset * 7);
    return base;
  }, [weekOffset]);

  const weekDays = useMemo(
    () =>
      visibleDays.map((d, i) => {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + i);
        return { ...d, date, isToday: isSameDay(date, now) };
      }),
    [visibleDays, weekStart, now],
  );

  // Ngày đang chọn hợp lệ (nếu cột bị ẩn thì lùi về cột đầu)
  const currentDay = visibleDays.some((d) => d.value === activeDay)
    ? activeDay
    : visibleDays[0].value;

  const gridCols = `3.5rem repeat(${visibleDays.length}, minmax(0, 1fr))`;
  const totalHeight = (hourEnd - hourStart) * HOUR_H;
  const hours = Array.from(
    { length: hourEnd - hourStart + 1 },
    (_, i) => hourStart + i,
  );

  const first = weekDays[0].date;
  const last = weekDays[weekDays.length - 1].date;
  const rangeLabel = `${first.getFullYear()}.${pad(first.getMonth() + 1)}.${pad(first.getDate())} – ${pad(last.getMonth() + 1)}.${pad(last.getDate())}`;

  const todayValue = ALL_DAYS.find((d) => d.jsDay === now.getDay())?.value;
  const todaySessions = useMemo(
    () => sessions.filter((s) => s.day === todayValue).sort(byStartTime),
    [sessions, todayValue],
  );
  const activeDaySessions = useMemo(
    () => sessions.filter((s) => s.day === currentDay).sort(byStartTime),
    [sessions, currentDay],
  );

  const selected = sessions.find((s) => s.id === selectedId) ?? null;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine =
    nowMinutes >= hourStart * 60 && nowMinutes <= hourEnd * 60;

  const hasTimetable = !!timetable;
  const hasSessions = sessions.length > 0;

  return (
    <main className="min-w-0 flex-1 space-y-4 sm:space-y-5">
      {/* ---------- Header ---------- */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#1F2A44] text-[#EFE8D5]">
            <Icon.calendar className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#1F2A44]">시간표</h1>
            <p className="font-mono text-xs text-[#9A927C]">{rangeLabel}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/timetable/manage"
            className="flex h-9 items-center gap-1.5 rounded-full bg-[#1F2A44] px-3.5 text-sm font-medium text-[#F7F3EA] hover:opacity-90"
          >
            <Icon.calendarPlus className="h-4 w-4" />
            시간표 만들기
          </Link>

          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            aria-label="이전 주"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E3DAC4] bg-white text-[#1F2A44] hover:bg-[#EFE8D5]"
          >
            <Icon.chevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setWeekOffset(0);
              const today = ALL_DAYS.find(
                (d) => d.jsDay === new Date().getDay(),
              );
              if (today) setActiveDay(today.value);
            }}
            disabled={weekOffset === 0}
            className="flex h-9 items-center gap-1.5 rounded-full border border-[#E3DAC4] bg-white px-3.5 text-sm font-medium text-[#1F2A44] hover:bg-[#EFE8D5] disabled:cursor-default disabled:opacity-50 disabled:hover:bg-white"
          >
            <Icon.today className="h-4 w-4 text-[#6E9C8F]" />
            오늘
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            aria-label="다음 주"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E3DAC4] bg-white text-[#1F2A44] hover:bg-[#EFE8D5]"
          >
            <Icon.chevronRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* ---------- Học kỳ hiện tại ---------- */}
      {hasTimetable && !error && (
        <section className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <div
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                timetable.ongoing
                  ? "bg-[#DDEBE6] text-[#2F5A4E]"
                  : "bg-[#EFE8D5] text-[#5E573F]"
              }`}
            >
              <Icon.graduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[#1F2A44]">
                  {timetable.year}학년도 {semesterLabel(timetable.semester)}
                </p>
                {timetable.ongoing && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDEBE6] px-2 py-0.5 text-[11px] font-medium text-[#2F5A4E]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2F5A4E]" />
                    진행 중
                  </span>
                )}
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-[#9A927C]">
                <Icon.clock className="h-3.5 w-3.5 shrink-0" />
                {timetable.startDate} – {timetable.endDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#3C4557] sm:ml-auto">
            <span className="flex items-center gap-1.5 rounded-full bg-[#EFE8D5] px-3 py-1 text-xs font-medium text-[#5E573F]">
              <Icon.book className="h-3.5 w-3.5" />
              과목 {courses.length}개
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-[#EFE8D5] px-3 py-1 text-xs font-medium text-[#5E573F]">
              <Icon.chart className="h-3.5 w-3.5" />
              {totalCredits}학점
            </span>
          </div>
        </section>
      )}

      {/* ---------- Today's classes ---------- */}
      <section className="rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 sm:p-5">
        <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
          <Icon.today className="h-4 w-4" />
          오늘의 수업
        </p>
        {isLoading ? (
          <p className="flex items-center gap-2 text-sm text-[#9A927C]">
            <Icon.spinner className="h-4 w-4 animate-spin text-[#6E9C8F]" />
            불러오는 중...
          </p>
        ) : error ? (
          <p className="text-sm text-[#9A927C]">
            수업 정보를 불러오지 못했습니다.
          </p>
        ) : todaySessions.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-[#9A927C]">
            <Icon.coffee className="h-4 w-4" />
            오늘은 수업이 없습니다.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {todaySessions.map((s) => {
              const color = colorOf(s.courseId);
              return (
                <li key={s.id} className="max-w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(s.id);
                      setActiveDay(s.day);
                    }}
                    className={`flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${color.bg} ${color.border} ${color.text}`}
                  >
                    <Icon.clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="shrink-0 font-mono text-xs">
                      {s.startTime}–{s.endTime}
                    </span>
                    <span className="truncate font-medium">{s.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ---------- Timetable ---------- */}
      <section className="rounded-2xl border border-[#E3DAC4] bg-white/70 p-3 sm:p-5">
        {error ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#F6E1D8]">
              <Icon.alert className="h-7 w-7 text-[#C1502E]" />
            </div>
            <p className="text-sm text-[#3C4557]">{error}</p>
            <button
              type="button"
              onClick={fetchData}
              className="rounded-full bg-[#1F2A44] px-4 py-2 text-sm font-medium text-[#F7F3EA] hover:opacity-90"
            >
              다시 시도
            </button>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#9A927C]">
            <Icon.spinner className="h-5 w-5 animate-spin text-[#6E9C8F]" />
            불러오는 중...
          </div>
        ) : !hasTimetable ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#EFE8D5]">
              <Icon.inbox className="h-7 w-7 text-[#9A927C]" />
            </div>
            <p className="mt-1 text-sm font-medium text-[#3C4557]">
              진행 중인 학기가 없습니다
            </p>
            <p className="text-xs text-[#9A927C]">
              시간표를 만들면 이곳에 수업이 표시됩니다.
            </p>
            <Link
              to="/timetable/manage"
              className="mt-2 flex h-9 items-center gap-1.5 rounded-full bg-[#1F2A44] px-4 text-sm font-medium text-[#F7F3EA] hover:opacity-90"
            >
              <Icon.calendarPlus className="h-4 w-4" />
              시간표 만들기
            </Link>
          </div>
        ) : !hasSessions ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#EFE8D5]">
              <Icon.book className="h-7 w-7 text-[#9A927C]" />
            </div>
            <p className="mt-1 text-sm font-medium text-[#3C4557]">
              등록된 과목이 없습니다
            </p>
            <p className="text-xs text-[#9A927C]">
              과목을 추가하면 이곳에 수업이 표시됩니다.
            </p>
            <Link
              to="/timetable/manage"
              className="mt-2 flex h-9 items-center gap-1.5 rounded-full bg-[#1F2A44] px-4 text-sm font-medium text-[#F7F3EA] hover:opacity-90"
            >
              <Icon.bookPlus className="h-4 w-4" />
              과목 추가하기
            </Link>
          </div>
        ) : (
          <>
            {/* ============ MOBILE (< md): chọn thứ + danh sách tiết ============ */}
            <div className="md:hidden">
              <div
                role="tablist"
                aria-label="요일 선택"
                className="grid gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(${weekDays.length}, minmax(0, 1fr))`,
                }}
              >
                {weekDays.map((d) => {
                  const isActive = d.value === currentDay;
                  const hasClass = sessions.some((s) => s.day === d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveDay(d.value)}
                      className={`flex flex-col items-center gap-0.5 rounded-xl border py-2 transition ${
                        isActive
                          ? "border-[#1F2A44] bg-[#1F2A44] text-[#F7F3EA] shadow-sm"
                          : "border-[#E3DAC4] bg-white text-[#3C4557] hover:bg-[#EFE8D5]"
                      }`}
                    >
                      <span
                        className={`text-xs font-medium ${
                          isActive
                            ? "text-[#EFE8D5]"
                            : d.isToday
                              ? "text-[#C1502E]"
                              : "text-[#9A927C]"
                        }`}
                      >
                        {d.label}
                      </span>
                      <span className="text-base font-semibold">
                        {d.date.getDate()}
                      </span>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          hasClass
                            ? isActive
                              ? "bg-[#EFE8D5]"
                              : "bg-[#6E9C8F]"
                            : "bg-transparent"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                {activeDaySessions.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-10 text-center">
                    <Icon.coffee className="h-8 w-8 text-[#9A927C]" />
                    <p className="text-sm text-[#9A927C]">
                      이 날은 수업이 없습니다.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {activeDaySessions.map((s) => {
                      const color = colorOf(s.courseId);
                      const LocIcon =
                        s.type === "ONLINE" ? Icon.monitor : Icon.mapPin;
                      return (
                        <li
                          key={s.id}
                          className={`rounded-xl border-l-4 p-3 ${color.bg} ${color.border} ${color.text}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="min-w-0 break-words text-sm font-semibold">
                              {s.name}
                            </p>
                            <span className="shrink-0 font-mono text-xs">
                              {s.startTime}–{s.endTime}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                            {s.room && (
                              <span className="flex items-center gap-1.5 opacity-80">
                                <LocIcon className="h-3.5 w-3.5" />
                                {s.room}
                              </span>
                            )}
                            <span className="flex items-center gap-1.5 opacity-80">
                              <Icon.chart className="h-3.5 w-3.5" />
                              {s.credits}학점
                            </span>
                            <TypeBadge type={s.type} className="bg-white/60" />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* ============ DESKTOP (>= md): lưới tuần ============ */}
            <div className="hidden overflow-x-auto md:block">
              <div className="min-w-[560px]">
                {/* Hàng tiêu đề thứ / ngày */}
                <div className="grid" style={{ gridTemplateColumns: gridCols }}>
                  <div />
                  {weekDays.map((d) => (
                    <div
                      key={d.value}
                      className="flex flex-col items-center gap-0.5 pb-2"
                    >
                      <span
                        className={`text-xs font-medium ${d.isToday ? "text-[#C1502E]" : "text-[#9A927C]"}`}
                      >
                        {d.label}
                      </span>
                      <span
                        className={`grid h-7 min-w-7 place-items-center rounded-full px-1.5 text-sm font-semibold ${
                          d.isToday
                            ? "bg-[#1F2A44] text-[#F7F3EA]"
                            : "text-[#1F2A44]"
                        }`}
                      >
                        {d.date.getDate()}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Thân lưới */}
                <div
                  className="grid pt-3"
                  style={{ gridTemplateColumns: gridCols }}
                >
                  {/* Cột giờ */}
                  <div className="relative" style={{ height: totalHeight }}>
                    {hours.map((h, i) => (
                      <span
                        key={h}
                        className="absolute right-2 -translate-y-1/2 font-mono text-[10px] text-[#9A927C]"
                        style={{ top: i * HOUR_H }}
                      >
                        {pad(h)}:00
                      </span>
                    ))}
                  </div>

                  {/* Các cột ngày */}
                  {weekDays.map((d) => {
                    const daySessions = sessions.filter(
                      (s) => s.day === d.value,
                    );
                    return (
                      <div
                        key={d.value}
                        className={`relative border-l border-[#E3DAC4] ${d.isToday ? "bg-[#6E9C8F]/5" : ""}`}
                        style={{ height: totalHeight }}
                      >
                        {/* Đường kẻ giờ */}
                        {hours.map((h, i) => (
                          <div
                            key={h}
                            className="absolute inset-x-0 border-t border-[#EFE8D5]"
                            style={{ top: i * HOUR_H }}
                          />
                        ))}

                        {/* Các tiết học */}
                        {daySessions.map((s) => {
                          const startMin = Math.max(
                            toMinutes(s.startTime),
                            hourStart * 60,
                          );
                          const endMin = Math.min(
                            toMinutes(s.endTime),
                            hourEnd * 60,
                          );
                          if (endMin <= startMin) return null;
                          const top =
                            ((startMin - hourStart * 60) / 60) * HOUR_H;
                          const height = ((endMin - startMin) / 60) * HOUR_H;
                          const color = colorOf(s.courseId);
                          const isSelected = s.id === selectedId;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() =>
                                setSelectedId(isSelected ? null : s.id)
                              }
                              className={`absolute inset-x-1 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs transition hover:shadow-md ${color.bg} ${color.border} ${color.text} ${isSelected ? "ring-2 ring-[#1F2A44]" : ""}`}
                              style={{ top: top + 1, height: height - 2 }}
                            >
                              <p className="truncate font-semibold">{s.name}</p>
                              <p className="truncate font-mono text-[10px] opacity-80">
                                {s.startTime}–{s.endTime}
                              </p>
                              {s.room && (
                                <p className="truncate text-[10px] opacity-80">
                                  {s.room}
                                </p>
                              )}
                            </button>
                          );
                        })}

                        {/* Đường kẻ thời gian hiện tại */}
                        {d.isToday && showNowLine && (
                          <div
                            className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                            style={{
                              top:
                                ((nowMinutes - hourStart * 60) / 60) * HOUR_H,
                            }}
                          >
                            <span className="h-2 w-2 -translate-x-1 rounded-full bg-[#C1502E]" />
                            <span className="h-px flex-1 bg-[#C1502E]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {/* ---------- Chi tiết tiết học đang chọn (chỉ desktop) ---------- */}
      {selected && !isLoading && !error && (
        <section className="hidden rounded-2xl border border-[#E3DAC4] bg-white/70 p-5 md:block">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
                <Icon.book className="h-4 w-4" />
                수업 정보
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[#1F2A44]">
                  {selected.name}
                </h2>
                <TypeBadge type={selected.type} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="닫기"
              className="grid h-8 w-8 place-items-center rounded-full border border-[#E3DAC4] text-[#1F2A44] hover:bg-[#EFE8D5]"
            >
              <Icon.close className="h-4 w-4" />
            </button>
          </div>

          <dl className="mt-4 grid gap-3 text-sm text-[#3C4557] sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Icon.clock className="h-4 w-4 text-[#6E9C8F]" />
              <dd>
                {ALL_DAYS.find((d) => d.value === selected.day)?.full}{" "}
                <span className="font-mono">
                  {selected.startTime}–{selected.endTime}
                </span>
              </dd>
            </div>
            <div className="flex items-center gap-2">
              {selected.type === "ONLINE" ? (
                <Icon.monitor className="h-4 w-4 text-[#6E9C8F]" />
              ) : (
                <Icon.mapPin className="h-4 w-4 text-[#6E9C8F]" />
              )}
              <dd>{selected.room || "—"}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Icon.chart className="h-4 w-4 text-[#6E9C8F]" />
              <dd>{selected.credits}학점</dd>
            </div>
          </dl>
        </section>
      )}

      {/* ---------- Danh sách môn học (chú thích màu) ---------- */}
      {!isLoading && !error && courses.length > 0 && (
        <section className="rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 sm:p-5">
          <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
            <Icon.grid className="h-4 w-4" />
            과목 목록
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {courses.map((c) => {
              const color = colorOf(c.id);
              return (
                <li
                  key={c.id}
                  className="flex items-center gap-3 rounded-xl border border-[#E3DAC4] bg-white p-3"
                >
                  <span
                    className={`h-8 w-1.5 shrink-0 rounded-full ${color.dot}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1F2A44]">
                      {c.courseName}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#9A927C]">
                      <Icon.chart className="h-3 w-3" />
                      {c.credits}학점
                      <span aria-hidden="true">·</span>
                      <Icon.clock className="h-3 w-3" />주{" "}
                      {(c.courseTimes ?? []).filter(Boolean).length}회
                    </p>
                  </div>
                  <TypeBadge type={c.type} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
