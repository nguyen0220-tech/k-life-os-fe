// pages/TimetablePage.jsx — LMS · 시간표 (route /timetable, bên trong AppShell).
// >= md: lưới tuần; < md: chọn thứ + danh sách. 토/일 và khung giờ tự mở rộng theo dữ liệu.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/icons";
import { fetchCurrentTimetable, SEMESTERS } from "../api/timetableApi";
import {
  ThemeScope,
  useTheme,
  ui,
  headingFontStyle,
} from "../components/theme";

const ALL_DAYS = [
  ["MONDAY", "월", 1],
  ["TUESDAY", "화", 2],
  ["WEDNESDAY", "수", 3],
  ["THURSDAY", "목", 4],
  ["FRIDAY", "금", 5],
  ["SATURDAY", "토", 6],
  ["SUNDAY", "일", 0],
].map(([value, label, jsDay]) => ({
  value,
  label,
  full: `${label}요일`,
  jsDay,
}));
const DEFAULT_HOUR_START = 8;
const DEFAULT_HOUR_END = 19;
const HOUR_H = 56;

const PALETTE = [
  {
    bg: "bg-[var(--accent-soft)]",
    border: "border-[var(--accent)]",
    text: "text-[#2a2118]",
    dot: "bg-[var(--accent)]",
  },
  {
    bg: "bg-[#eee8df]",
    border: "border-[#2a2118]",
    text: "text-[#2a2118]",
    dot: "bg-[#2a2118]",
  },
  {
    bg: "bg-[#e3eee9]",
    border: "border-[#6e9c8f]",
    text: "text-[#2f5a4e]",
    dot: "bg-[#6e9c8f]",
  },
  {
    bg: "bg-[#f5ecd3]",
    border: "border-[#c9a24b]",
    text: "text-[#6b551c]",
    dot: "bg-[#c9a24b]",
  },
];
const roundBtn =
  "grid h-9 w-9 place-items-center rounded-full border border-black/10 bg-white text-[#2a2118] hover:bg-[var(--accent-soft)]";
const pill =
  "flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[#4a4239]";

function startOfWeek(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  d.setHours(0, 0, 0, 0);
  return d;
}
const isSameDay = (a, b) => a.toDateString() === b.toDateString();
function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + (m || 0);
}
const pad = (n) => String(n).padStart(2, "0");
const formatTime = (v) => (typeof v === "string" ? v.slice(0, 5) : "");
function colorOf(id) {
  let hash = 0;
  for (const ch of String(id)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}
function semesterLabel(value) {
  const found = SEMESTERS.find((s) => s.value === value || s.label === value);
  return found?.label ?? value;
}
function flattenSessions(timetable) {
  return (timetable?.courses ?? []).filter(Boolean).flatMap((c) =>
    (c.courseTimes ?? []).filter(Boolean).map((t) => ({
      id: `${c.id}-${t.id}`,
      courseId: c.id,
      name: c.courseName,
      credits: c.credits,
      type: c.type,
      day: t.dayOfWeek,
      startTime: formatTime(t.startTime),
      endTime: formatTime(t.endTime),
      room: t.location,
    })),
  );
}

function TypeBadge({ type, className = "" }) {
  const online = type === "ONLINE";
  const Cmp = online ? Icon.monitor : Icon.building;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${online ? "bg-[#e3eee9] text-[#2f5a4e]" : "bg-[#eee8df] text-[#2a2118]"} ${className}`}
    >
      <Cmp className="h-3 w-3" />
      {online ? "온라인" : "대면"}
    </span>
  );
}

function EmptyState({
  icon: IconCmp,
  title,
  desc,
  action,
  actionIcon: ActionIcon,
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--accent-soft)]">
        <IconCmp className="h-7 w-7 text-[var(--accent)]" />
      </div>
      <p className="mt-1 text-sm font-medium text-[#4a4239]">{title}</p>
      <p className="text-xs text-[#7a7168]">{desc}</p>
      <Link
        to="/timetable/manage"
        className={`${ui.smallPrimaryBtn} mt-2 flex items-center gap-1.5`}
      >
        <ActionIcon className="h-4 w-4" />
        {action}
      </Link>
    </div>
  );
}

export default function TimetablePage() {
  const { themeKey } = useTheme(); // mặc định: cam
  const [weekOffset, setWeekOffset] = useState(0);
  const [timetable, setTimetable] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [activeDay, setActiveDay] = useState(
    () => ALL_DAYS.find((d) => d.jsDay === new Date().getDay())?.value,
  );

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
  const courses = (timetable?.courses ?? []).filter(Boolean);
  const totalCredits = courses.reduce(
    (sum, c) => sum + (Number(c.credits) || 0),
    0,
  );

  const has = (v) => sessions.some((s) => s.day === v);
  const visibleDays = ALL_DAYS.slice(
    0,
    has("SUNDAY") ? 7 : has("SATURDAY") ? 6 : 5,
  );

  const hourStart = Math.max(
    0,
    Math.min(
      DEFAULT_HOUR_START,
      ...sessions.map((s) => Math.floor(toMinutes(s.startTime) / 60)),
    ),
  );
  const hourEnd = Math.min(
    24,
    Math.max(
      DEFAULT_HOUR_END,
      ...sessions.map((s) => Math.ceil(toMinutes(s.endTime) / 60)),
    ),
  );

  const weekStart = startOfWeek(new Date());
  weekStart.setDate(weekStart.getDate() + weekOffset * 7);
  const weekDays = visibleDays.map((d, i) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    return { ...d, date, isToday: isSameDay(date, now) };
  });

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

  const activeDaySessions = sessions
    .filter((s) => s.day === currentDay)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
  const selected = sessions.find((s) => s.id === selectedId) ?? null;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine =
    nowMinutes >= hourStart * 60 && nowMinutes <= hourEnd * 60;

  function goToday() {
    setWeekOffset(0);
    const today = ALL_DAYS.find((d) => d.jsDay === new Date().getDay());
    if (today) setActiveDay(today.value);
  }

  return (
    <ThemeScope themeKey={themeKey}>
      <main className="min-w-0 flex-1 space-y-4 sm:space-y-5">
        <section
          className={`${ui.panel} flex flex-wrap items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent)] text-white">
              <Icon.calendar className="h-5 w-5" />
            </div>
            <div>
              <h1 style={headingFontStyle} className="text-lg text-[#17110b]">
                시간표
              </h1>
              <p className="font-mono text-xs text-[#7a7168]">{rangeLabel}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/timetable/manage"
              className={`${ui.smallPrimaryBtn} flex h-9 items-center gap-1.5`}
            >
              <Icon.calendarPlus className="h-4 w-4" />
              시간표 만들기
            </Link>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="이전 주"
              className={roundBtn}
            >
              <Icon.chevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              disabled={weekOffset === 0}
              className={`${ui.smallOutlineBtn} flex h-9 items-center gap-1.5 bg-white disabled:cursor-default disabled:opacity-50`}
            >
              <Icon.today className="h-4 w-4 text-[var(--accent)]" />
              오늘
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="다음 주"
              className={roundBtn}
            >
              <Icon.chevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {timetable && !error && (
          <section
            className={`${ui.panel} flex flex-wrap items-center gap-x-6 gap-y-3`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${timetable.ongoing ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[#eee8df] text-[#6b625a]"}`}
              >
                <Icon.graduationCap className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[#17110b]">
                    {timetable.year}학년도 {semesterLabel(timetable.semester)}
                  </p>
                  {timetable.ongoing && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
                      진행 중
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-[#7a7168]">
                  <Icon.clock className="h-3.5 w-3.5 shrink-0" />
                  {timetable.startDate} – {timetable.endDate}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:ml-auto">
              <span className={pill}>
                <Icon.book className="h-3.5 w-3.5" />
                과목 {courses.length}개
              </span>
              <span className={pill}>
                <Icon.chart className="h-3.5 w-3.5" />
                {totalCredits}학점
              </span>
            </div>
          </section>
        )}

        <section className={ui.panel}>
          {error ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className={ui.error}>
                <Icon.alert className="h-5 w-5 shrink-0" />
                {error}
              </p>
              <button
                type="button"
                onClick={fetchData}
                className={ui.smallPrimaryBtn}
              >
                다시 시도
              </button>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#7a7168]">
              <Icon.spinner className="h-5 w-5 animate-spin text-[var(--accent)]" />
              불러오는 중...
            </div>
          ) : !timetable ? (
            <EmptyState
              icon={Icon.inbox}
              title="진행 중인 학기가 없습니다"
              desc="시간표를 만들면 이곳에 수업이 표시됩니다."
              action="시간표 만들기"
              actionIcon={Icon.calendarPlus}
            />
          ) : sessions.length === 0 ? (
            <EmptyState
              icon={Icon.book}
              title="등록된 과목이 없습니다"
              desc="과목을 추가하면 이곳에 수업이 표시됩니다."
              action="과목 추가하기"
              actionIcon={Icon.bookPlus}
            />
          ) : (
            <>
              {/* MOBILE */}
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
                    return (
                      <button
                        key={d.value}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveDay(d.value)}
                        className={`flex flex-col items-center gap-0.5 rounded-xl border py-2 transition ${isActive ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm" : "border-black/10 bg-white text-[#4a4239] hover:bg-[var(--accent-soft)]"}`}
                      >
                        <span
                          className={`text-xs font-medium ${isActive ? "text-white/80" : d.isToday ? "text-[var(--accent)]" : "text-[#7a7168]"}`}
                        >
                          {d.label}
                        </span>
                        <span className="text-base font-semibold">
                          {d.date.getDate()}
                        </span>
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${has(d.value) ? (isActive ? "bg-white" : "bg-[var(--accent)]") : "bg-transparent"}`}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4">
                  {activeDaySessions.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-[#7a7168]">
                      <Icon.coffee className="h-8 w-8" />
                      <p>이 날은 수업이 없습니다.</p>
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
                              <TypeBadge
                                type={s.type}
                                className="bg-white/60"
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* DESKTOP */}
              <div className="hidden overflow-x-auto md:block">
                <div className="min-w-[560px]">
                  <div
                    className="grid"
                    style={{ gridTemplateColumns: gridCols }}
                  >
                    <div />
                    {weekDays.map((d) => (
                      <div
                        key={d.value}
                        className="flex flex-col items-center gap-0.5 pb-2"
                      >
                        <span
                          className={`text-xs font-medium ${d.isToday ? "text-[var(--accent)]" : "text-[#7a7168]"}`}
                        >
                          {d.label}
                        </span>
                        <span
                          className={`grid h-7 min-w-7 place-items-center rounded-full px-1.5 text-sm font-semibold ${d.isToday ? "bg-[var(--accent)] text-white" : "text-[#2a2118]"}`}
                        >
                          {d.date.getDate()}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div
                    className="grid pt-3"
                    style={{ gridTemplateColumns: gridCols }}
                  >
                    <div className="relative" style={{ height: totalHeight }}>
                      {hours.map((h, i) => (
                        <span
                          key={h}
                          className="absolute right-2 -translate-y-1/2 font-mono text-[10px] text-[#7a7168]"
                          style={{ top: i * HOUR_H }}
                        >
                          {pad(h)}:00
                        </span>
                      ))}
                    </div>
                    {weekDays.map((d) => (
                      <div
                        key={d.value}
                        className={`relative border-l border-black/10 ${d.isToday ? "bg-[var(--accent-soft)]" : ""}`}
                        style={{ height: totalHeight }}
                      >
                        {hours.map((h, i) => (
                          <div
                            key={h}
                            className="absolute inset-x-0 border-t border-black/5"
                            style={{ top: i * HOUR_H }}
                          />
                        ))}
                        {sessions
                          .filter((s) => s.day === d.value)
                          .map((s) => {
                            const startMin = Math.max(
                              toMinutes(s.startTime),
                              hourStart * 60,
                            );
                            const endMin = Math.min(
                              toMinutes(s.endTime),
                              hourEnd * 60,
                            );
                            if (endMin <= startMin) return null;
                            const color = colorOf(s.courseId);
                            const isSelected = s.id === selectedId;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() =>
                                  setSelectedId(isSelected ? null : s.id)
                                }
                                className={`absolute inset-x-1 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs transition hover:shadow-md ${color.bg} ${color.border} ${color.text} ${isSelected ? "ring-2 ring-[var(--accent)]" : ""}`}
                                style={{
                                  top:
                                    ((startMin - hourStart * 60) / 60) *
                                      HOUR_H +
                                    1,
                                  height:
                                    ((endMin - startMin) / 60) * HOUR_H - 2,
                                }}
                              >
                                <p className="truncate font-semibold">
                                  {s.name}
                                </p>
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
                        {d.isToday && showNowLine && (
                          <div
                            className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                            style={{
                              top:
                                ((nowMinutes - hourStart * 60) / 60) * HOUR_H,
                            }}
                          >
                            <span className="h-2 w-2 -translate-x-1 rounded-full bg-red-600" />
                            <span className="h-px flex-1 bg-red-600" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        {selected && !isLoading && !error && (
          <section className={`${ui.panel} hidden md:block`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#7a7168]">
                  <Icon.book className="h-4 w-4" />
                  수업 정보
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-[#17110b]">
                    {selected.name}
                  </h2>
                  <TypeBadge type={selected.type} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="닫기"
                className={roundBtn}
              >
                <Icon.close className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 grid gap-3 text-sm text-[#4a4239] sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <Icon.clock className="h-4 w-4 text-[var(--accent)]" />
                <dd>
                  {ALL_DAYS.find((d) => d.value === selected.day)?.full}{" "}
                  <span className="font-mono">
                    {selected.startTime}–{selected.endTime}
                  </span>
                </dd>
              </div>
              <div className="flex items-center gap-2">
                {selected.type === "ONLINE" ? (
                  <Icon.monitor className="h-4 w-4 text-[var(--accent)]" />
                ) : (
                  <Icon.mapPin className="h-4 w-4 text-[var(--accent)]" />
                )}
                <dd>{selected.room || "—"}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Icon.chart className="h-4 w-4 text-[var(--accent)]" />
                <dd>{selected.credits}학점</dd>
              </div>
            </dl>
          </section>
        )}

        {!isLoading && !error && courses.length > 0 && (
          <section className={ui.panel}>
            <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#7a7168]">
              <Icon.grid className="h-4 w-4" />
              과목 목록
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {courses.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-3 rounded-xl border border-black/10 bg-white p-3"
                >
                  <span
                    className={`h-8 w-1.5 shrink-0 rounded-full ${colorOf(c.id).dot}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#17110b]">
                      {c.courseName}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#7a7168]">
                      <Icon.chart className="h-3 w-3" />
                      {c.credits}학점
                      <span aria-hidden="true">·</span>
                      <Icon.clock className="h-3 w-3" />주{" "}
                      {(c.courseTimes ?? []).filter(Boolean).length}회
                    </p>
                  </div>
                  <TypeBadge type={c.type} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </ThemeScope>
  );
}
