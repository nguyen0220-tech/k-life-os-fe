// pages/TimetablePage.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/icons";

/**
 * TimetablePage (LMS · 시간표)
 * -----------------------------------------------------------------------
 * Page nằm trong AppShell nên chỉ render phần nội dung (<main>).
 * Route: /timetable
 *
 * RESPONSIVE:
 *   - >= md (768px): lưới thời khóa biểu tuần (giờ theo trục dọc, thứ theo cột).
 *   - <  md: chuyển sang dạng "agenda": thanh chọn thứ (월~금) + danh sách
 *     các tiết trong ngày đang chọn. Không cần cuộn ngang.
 *
 * Hiện tại CHƯA có API lấy dữ liệu: hàm `loadTimetable` đang trả dữ liệu mẫu (USE_MOCK).
 * Khi có API, thêm hàm fetch vào src/api/timetableApi.js rồi thay phần TODO trong `loadTimetable`.
 *
 * TẠO THỜI KHÓA BIỂU: nút "시간표 만들기" ở header chuyển sang page riêng
 * TimetableManagePage (route /timetable/manage). Form tạo + danh sách học kỳ
 * đã đăng ký nằm ở đó.
 *
 * Dạng dữ liệu một tiết học (course) mà page mong đợi:
 *   {
 *     id: number | string,
 *     name: string,          // tên môn / lớp
 *     dayOfWeek: 1..5,       // theo JS getDay(): 1=월 ... 5=금
 *     startTime: "09:00",
 *     endTime: "12:50",
 *     room?: string,
 *     teacher?: string,
 *   }
 * Muốn thêm thứ 7 / chủ nhật: thêm vào mảng DAYS (dayOfWeek 6 / 0)
 * và đổi số cột của thanh chọn thứ (grid-cols-5) cho khớp.
 * -----------------------------------------------------------------------
 */

// ---------------- Cấu hình hiển thị ----------------
const DAYS = [
  { label: "월", dayOfWeek: 1 },
  { label: "화", dayOfWeek: 2 },
  { label: "수", dayOfWeek: 3 },
  { label: "목", dayOfWeek: 4 },
  { label: "금", dayOfWeek: 5 },
];
const HOUR_START = 8; // 08:00
const HOUR_END = 19; // 19:00
const HOUR_H = 56; // chiều cao mỗi giờ (px) — chỉ dùng cho lưới desktop
const GRID_COLS = `3.5rem repeat(${DAYS.length}, minmax(0, 1fr))`;

const PALETTE = [
  { bg: "bg-[#DDEBE6]", border: "border-[#6E9C8F]", text: "text-[#2F5A4E]" },
  { bg: "bg-[#E4E8F3]", border: "border-[#1F2A44]", text: "text-[#1F2A44]" },
  { bg: "bg-[#F6E1D8]", border: "border-[#C1502E]", text: "text-[#8A3318]" },
  { bg: "bg-[#EFE8D5]", border: "border-[#9A927C]", text: "text-[#5E573F]" },
];

// ---------------- Dữ liệu mẫu (xoá khi có API) ----------------
const USE_MOCK = true;
const MOCK_COURSES = [
  {
    id: 1,
    name: "한국어 정독",
    dayOfWeek: 1,
    startTime: "09:00",
    endTime: "11:50",
    room: "301호",
    teacher: "김민지",
  },
  {
    id: 2,
    name: "한국어 말하기",
    dayOfWeek: 2,
    startTime: "09:00",
    endTime: "11:50",
    room: "302호",
    teacher: "이서준",
  },
  {
    id: 3,
    name: "한국어 쓰기",
    dayOfWeek: 3,
    startTime: "09:00",
    endTime: "11:50",
    room: "301호",
    teacher: "김민지",
  },
  {
    id: 4,
    name: "한국 문화",
    dayOfWeek: 4,
    startTime: "13:00",
    endTime: "14:50",
    room: "405호",
    teacher: "박지후",
  },
  {
    id: 5,
    name: "TOPIK 대비",
    dayOfWeek: 5,
    startTime: "13:00",
    endTime: "15:50",
    room: "303호",
    teacher: "최유나",
  },
  {
    id: 6,
    name: "한국어 듣기",
    dayOfWeek: 1,
    startTime: "13:00",
    endTime: "14:50",
    room: "302호",
    teacher: "이서준",
  },
];

/**
 * TODO: thay bằng API thật, ví dụ:
 *   import { fetchTimetable } from "../api/timetableApi";
 *   return await fetchTimetable({ weekStart: toISODate(weekStart) });
 */
async function loadTimetable(/* weekStart */) {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return MOCK_COURSES;
  }
  return [];
}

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

function colorOf(id) {
  const s = String(id);
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

function byStartTime(a, b) {
  return toMinutes(a.startTime) - toMinutes(b.startTime);
}

// ---------------- Page ----------------
export default function TimetablePage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [now, setNow] = useState(() => new Date());

  // Ngày đang chọn ở chế độ mobile (mặc định: hôm nay, nếu hôm nay không có cột thì thứ đầu tiên)
  const [activeDay, setActiveDay] = useState(() => {
    const today = new Date().getDay();
    return DAYS.some((d) => d.dayOfWeek === today) ? today : DAYS[0].dayOfWeek;
  });

  // Cập nhật "bây giờ" mỗi phút (cho đường kẻ giờ hiện tại)
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const weekStart = useMemo(() => {
    const base = startOfWeek(new Date());
    base.setDate(base.getDate() + weekOffset * 7);
    return base;
  }, [weekOffset]);

  const weekDays = useMemo(
    () =>
      DAYS.map((d, i) => {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + i);
        return { ...d, date, isToday: isSameDay(date, now) };
      }),
    [weekStart, now],
  );

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loadTimetable(weekStart);
      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message ?? "시간표를 불러오지 못했습니다");
    } finally {
      setIsLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalHeight = (HOUR_END - HOUR_START) * HOUR_H;
  const hours = Array.from(
    { length: HOUR_END - HOUR_START + 1 },
    (_, i) => HOUR_START + i,
  );

  const first = weekDays[0].date;
  const last = weekDays[weekDays.length - 1].date;
  const rangeLabel = `${first.getFullYear()}.${pad(first.getMonth() + 1)}.${pad(first.getDate())} – ${pad(last.getMonth() + 1)}.${pad(last.getDate())}`;

  const todayCourses = useMemo(
    () => courses.filter((c) => c.dayOfWeek === now.getDay()).sort(byStartTime),
    [courses, now],
  );

  // Danh sách tiết của ngày đang chọn (chế độ mobile)
  const activeDayCourses = useMemo(
    () => courses.filter((c) => c.dayOfWeek === activeDay).sort(byStartTime),
    [courses, activeDay],
  );

  const selected = courses.find((c) => c.id === selectedId) ?? null;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine =
    nowMinutes >= HOUR_START * 60 && nowMinutes <= HOUR_END * 60;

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
            <span aria-hidden="true" className="text-base leading-none">
              +
            </span>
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
              const today = new Date().getDay();
              if (DAYS.some((d) => d.dayOfWeek === today)) setActiveDay(today);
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

      {/* ---------- Today's classes ---------- */}
      <section className="rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 sm:p-5">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
          오늘의 수업
        </p>
        {isLoading ? (
          <p className="text-sm text-[#9A927C]">불러오는 중...</p>
        ) : todayCourses.length === 0 ? (
          <p className="text-sm text-[#9A927C]">오늘은 수업이 없습니다.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {todayCourses.map((c) => {
              const color = colorOf(c.id);
              return (
                <li key={c.id} className="max-w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(c.id);
                      setActiveDay(c.dayOfWeek);
                    }}
                    className={`flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${color.bg} ${color.border} ${color.text}`}
                  >
                    <Icon.clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="shrink-0 font-mono text-xs">
                      {c.startTime}–{c.endTime}
                    </span>
                    <span className="truncate font-medium">{c.name}</span>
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
            <Icon.alert className="h-8 w-8 text-[#C1502E]" />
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
        ) : courses.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <Icon.inbox className="h-9 w-9 text-[#9A927C]" />
            <p className="text-sm font-medium text-[#3C4557]">
              등록된 시간표가 없습니다
            </p>
            <p className="text-xs text-[#9A927C]">
              수업이 등록되면 이곳에 표시됩니다.
            </p>
          </div>
        ) : (
          <>
            {/* ============ MOBILE (< md): chọn thứ + danh sách tiết ============ */}
            <div className="md:hidden">
              <div
                role="tablist"
                aria-label="요일 선택"
                className="grid grid-cols-5 gap-1.5"
              >
                {weekDays.map((d) => {
                  const isActive = d.dayOfWeek === activeDay;
                  const hasClass = courses.some(
                    (c) => c.dayOfWeek === d.dayOfWeek,
                  );
                  return (
                    <button
                      key={d.dayOfWeek}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveDay(d.dayOfWeek)}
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
                {activeDayCourses.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-10 text-center">
                    <Icon.inbox className="h-8 w-8 text-[#9A927C]" />
                    <p className="text-sm text-[#9A927C]">
                      이 날은 수업이 없습니다.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {activeDayCourses.map((c) => {
                      const color = colorOf(c.id);
                      return (
                        <li
                          key={c.id}
                          className={`rounded-xl border-l-4 p-3 ${color.bg} ${color.border} ${color.text}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="min-w-0 break-words text-sm font-semibold">
                              {c.name}
                            </p>
                            <span className="shrink-0 font-mono text-xs">
                              {c.startTime}–{c.endTime}
                            </span>
                          </div>
                          {(c.room || c.teacher) && (
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-80">
                              {c.room && (
                                <span className="flex items-center gap-1.5">
                                  <Icon.building className="h-3.5 w-3.5" />
                                  {c.room}
                                </span>
                              )}
                              {c.teacher && (
                                <span className="flex items-center gap-1.5">
                                  <Icon.user className="h-3.5 w-3.5" />
                                  {c.teacher}
                                </span>
                              )}
                            </div>
                          )}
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
                <div
                  className="grid"
                  style={{ gridTemplateColumns: GRID_COLS }}
                >
                  <div />
                  {weekDays.map((d) => (
                    <div
                      key={d.dayOfWeek}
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
                  style={{ gridTemplateColumns: GRID_COLS }}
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
                    const dayCourses = courses.filter(
                      (c) => c.dayOfWeek === d.dayOfWeek,
                    );
                    return (
                      <div
                        key={d.dayOfWeek}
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
                        {dayCourses.map((c) => {
                          const startMin = Math.max(
                            toMinutes(c.startTime),
                            HOUR_START * 60,
                          );
                          const endMin = Math.min(
                            toMinutes(c.endTime),
                            HOUR_END * 60,
                          );
                          if (endMin <= startMin) return null;
                          const top =
                            ((startMin - HOUR_START * 60) / 60) * HOUR_H;
                          const height = ((endMin - startMin) / 60) * HOUR_H;
                          const color = colorOf(c.id);
                          const isSelected = c.id === selectedId;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() =>
                                setSelectedId(isSelected ? null : c.id)
                              }
                              className={`absolute inset-x-1 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs transition hover:shadow-md ${color.bg} ${color.border} ${color.text} ${isSelected ? "ring-2 ring-[#1F2A44]" : ""}`}
                              style={{ top: top + 1, height: height - 2 }}
                            >
                              <p className="truncate font-semibold">{c.name}</p>
                              <p className="truncate font-mono text-[10px] opacity-80">
                                {c.startTime}–{c.endTime}
                              </p>
                              {c.room && (
                                <p className="truncate text-[10px] opacity-80">
                                  {c.room}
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
                                ((nowMinutes - HOUR_START * 60) / 60) * HOUR_H,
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

      {/* ---------- Chi tiết tiết học đang chọn (chỉ desktop; mobile đã hiện đủ trong danh sách) ---------- */}
      {selected && (
        <section className="hidden rounded-2xl border border-[#E3DAC4] bg-white/70 p-5 md:block">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
                수업 정보
              </p>
              <h2 className="mt-1 text-base font-semibold text-[#1F2A44]">
                {selected.name}
              </h2>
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
                {DAYS.find((d) => d.dayOfWeek === selected.dayOfWeek)?.label}{" "}
                <span className="font-mono">
                  {selected.startTime}–{selected.endTime}
                </span>
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <Icon.building className="h-4 w-4 text-[#6E9C8F]" />
              <dd>{selected.room || "—"}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Icon.user className="h-4 w-4 text-[#6E9C8F]" />
              <dd>{selected.teacher || "—"}</dd>
            </div>
          </dl>
        </section>
      )}
    </main>
  );
}
