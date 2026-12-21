// pages/AllWorksPage.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/icons";
import AnimatedNumber from "../components/AnimatedNumber";
import { ui, headingFontStyle } from "../components/theme";
import { fetchTotalWorks } from "../api/workingApi";
import { fetchHolidays } from "../api/holidayApi";

/**
 * AllWorksPage.jsx — "전체보기"
 * -----------------------------------------------------------------------
 * Page này render qua <Outlet /> của AppShell (layout route) nên KHÔNG
 * bọc AppShell nữa — chỉ trả về nội dung chính (+ modal) trong Fragment.
 * AppShell đã có ThemeScope nên ở đây dùng thẳng var(--accent) và `ui.*`.
 *
 * 모든 근무지의 근무 기록을 월간 달력으로 보여준다.
 * - 상단 칩으로 근무지를 켜고 끄면 해당 근무지의 근무일만 달력에 표시
 * - 각 날짜: 근무지별 근무시간 바(시:분) + 하루 급여 합계
 * - 우측 요약: 선택된 근무지들의 이번 달 총 근무시간 / 총 급여
 * - 공휴일: 날짜 빨간색 표시 + 달력 하단 목록 + 선택한 날짜 배지
 * - 근무 기록이 있는 날짜 클릭 → WorkStartPage와 동일한 형식으로 근무 상세 표시
 *   (출퇴근 시각 · 근무/휴게/연장/야간 시간 · 메모 · 급여)
 * - 근무 기록이 없는 날짜 클릭 → 근무지 선택 모달
 *   근무지를 고르면 /jobs/:id/start?date=YYYY-MM-DD (WorkStartPage)로 이동
 * - 앞/뒤 달의 날짜는 흐리게 표시
 *
 * Số chạy (<AnimatedNumber>): tổng giờ + tổng lương của tháng (góc phải) và
 * tổng giờ + lương của ngày đang chọn. Ô lịch từng ngày giữ nguyên (không chạy)
 * để lịch không bị rối. Chỉ là hiệu ứng hiển thị, không đổi dữ liệu BE.
 * -----------------------------------------------------------------------
 */

// Màu từng nơi làm — cùng thứ tự và cùng bảng màu với JobsPage:
// cam (theme) → xanh lá → xanh dương → vàng.
const ACCENTS = [
  {
    border: "var(--accent)",
    chip: "var(--accent-soft)",
    chipText: "var(--accent)",
    bar: "var(--accent)",
  },
  {
    border: "#16a34a",
    chip: "rgba(34, 197, 94, 0.12)",
    chipText: "#15803d",
    bar: "#16a34a",
  },
  {
    border: "#3b82f6",
    chip: "rgba(59, 130, 246, 0.12)",
    chipText: "#1d4ed8",
    bar: "#3b82f6",
  },
  {
    border: "#d97706",
    chip: "rgba(245, 158, 11, 0.15)",
    chipText: "#b45309",
    bar: "#d97706",
  },
];

const KRW = new Intl.NumberFormat("ko-KR");
// 달력 헤더 (월요일 시작)
const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];
// Date.getDay() 기준 (일요일 = 0)
const WEEK_DAYS = ["일", "월", "화", "수", "목", "금", "토"];

// Màu ngày trong lịch: Chủ nhật/lễ = đỏ, Thứ bảy = xanh dương
const COLOR_SUNDAY = "#dc2626";
const COLOR_SATURDAY = "#3b82f6";
const COLOR_WEEKDAY_HEAD = "#4a4239";
const COLOR_WEEKDAY_NUM = "#17110b";

const pad = (n) => String(n).padStart(2, "0");

function toYearMonth(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function shiftMonth(yearMonth, delta) {
  const [y, m] = yearMonth.split("-").map(Number);
  return toYearMonth(new Date(y, m - 1 + delta, 1));
}

function formatYearMonthLabel(yearMonth) {
  const [y, m] = yearMonth.split("-");
  return `${y}년 ${Number(m)}월`;
}

function dateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM-DD" -> { month, day, dow }  (dow: 일요일 = 0) */
function describeDay(key) {
  const [y, m, d] = key.split("-").map(Number);
  return { month: m, day: d, dow: new Date(y, m - 1, d).getDay() };
}

/** 분 → "4:00" (달력 바용, 짧은 표기) */
function formatHM(minutes) {
  const m = Number(minutes) || 0;
  return `${Math.floor(m / 60)}:${pad(m % 60)}`;
}

/** 분 → "173시간 0분" (월 요약용) */
function formatHoursText(minutes) {
  const m = Number(minutes) || 0;
  return `${Math.floor(m / 60)}시간 ${m % 60}분`;
}

/** 분 → "9시간 30분" / "9시간" / "30분" (상세용, 긴 표기) */
function minutesToLabel(totalMinutes) {
  const m = Number(totalMinutes) || 0;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h > 0 && mm > 0) return `${h}시간 ${mm}분`;
  if (h > 0) return `${h}시간`;
  return `${mm}분`;
}

// Định dạng cho <AnimatedNumber> (nhận số đang chạy, làm tròn rồi mới format)
const formatHoursAnimated = (v) => formatHoursText(Math.round(v));
const formatLabelAnimated = (v) => minutesToLabel(Math.round(v));
const formatWonAnimated = (v) => `${KRW.format(Math.round(v))}원`;

/** "HH:mm:ss" (LocalTime) -> "오전/오후 h:mm" */
function formatTimeKorean(timeStr) {
  if (!timeStr) return "";
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  const period = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${h12}:${pad(m)}`;
}

/** 퇴근 시간이 출근 시간보다 이르면(자정을 넘김) "익일" 여부 판단 */
function crossesMidnight(startTime, endTime) {
  if (!startTime || !endTime) return false;
  return endTime < startTime;
}

// Khối không padding (lịch cần overflow-hidden để bo góc đẹp)
const calendarPanelClass = `${ui.panel.replace("p-5", "p-0")} overflow-hidden`;

// Nút tròn nhỏ ở header
const roundBtnClass =
  "border border-black/10 bg-white/70 text-[#4a4239] hover:bg-white transition-colors";

export default function AllWorksPage() {
  const [yearMonth, setYearMonth] = useState(() => toYearMonth(new Date()));
  // 기본값: 모든 근무지 선택. 끈 근무지 id만 저장한다.
  const [hiddenIds, setHiddenIds] = useState(() => new Set());
  const [selectedDay, setSelectedDay] = useState(null);
  // 근무지 선택 모달을 띄울 날짜 ("YYYY-MM-DD", null이면 닫힘)
  const [pickerDay, setPickerDay] = useState(null);

  // 이번 달 근무 기록 조회 (BE가 앞/뒤 7일까지 함께 내려줌)
  const [currentList, setCurrentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // --- 공휴일 ---
  const [holidays, setHolidays] = useState([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchTotalWorks(yearMonth)
      .then((data) => {
        if (!cancelled) setCurrentList(data);
      })
      .catch((e) => {
        if (!cancelled) setError(e);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [yearMonth]);

  // 보고 있는 달 + 앞/뒤 달의 공휴일 조회 (실패해도 달력은 정상 표시)
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      [-1, 0, 1].map((delta) =>
        fetchHolidays(shiftMonth(yearMonth, delta)).catch(() => []),
      ),
    ).then((results) => {
      if (cancelled) return;
      setHolidays(results.flatMap((r) => (Array.isArray(r) ? r : [])));
    });
    return () => {
      cancelled = true;
    };
  }, [yearMonth]);

  // 모달이 열려 있으면 ESC로 닫기
  useEffect(() => {
    if (!pickerDay) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setPickerDay(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pickerDay]);

  /** "YYYY-MM-DD" -> 공휴일 이름 */
  const holidayMap = useMemo(() => {
    const map = new Map();
    holidays.forEach((h) => map.set(h.date, h.dateName));
    return map;
  }, [holidays]);

  /** 보고 있는 달의 공휴일만 (하단 목록용) */
  const monthHolidays = useMemo(
    () => holidays.filter((h) => h.date?.startsWith(yearMonth)),
    [holidays, yearMonth],
  );

  // 근무지 목록 (이번 달 응답 기준) + 색상
  const jobs = useMemo(
    () =>
      (currentList ?? []).filter(Boolean).map((c, i) => ({
        id: c.id,
        name: c.workingPlace,
        accent: ACCENTS[i % ACCENTS.length],
      })),
    [currentList],
  );

  // "YYYY-MM-DD" → [{ job, rec }]  (꺼진 근무지 제외)
  const byDay = useMemo(() => {
    const jobById = new Map(jobs.map((j) => [j.id, j]));
    const map = new Map();
    (currentList ?? []).forEach((c) => {
      if (!c || hiddenIds.has(c.id)) return;
      const job = jobById.get(c.id);
      if (!job) return;
      (c.workRecords ?? []).forEach((rec) => {
        if (!rec) return;
        const arr = map.get(rec.workDay) ?? [];
        arr.push({ job, rec });
        map.set(rec.workDay, arr);
      });
    });
    return map;
  }, [currentList, jobs, hiddenIds]);

  // 이번 달 요약 (앞/뒤 달 날짜는 제외)
  const summary = useMemo(() => {
    let minutes = 0;
    let wage = 0;
    byDay.forEach((items, key) => {
      if (!key.startsWith(yearMonth)) return;
      items.forEach(({ rec }) => {
        minutes += rec.totalMinutes || 0;
        wage += Number(rec.wage) || 0;
      });
    });
    return { minutes, wage };
  }, [byDay, yearMonth]);

  // 월요일 시작 달력 (필요한 주 수만큼)
  const weeks = useMemo(() => {
    const [y, m] = yearMonth.split("-").map(Number);
    const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(y, m, 0).getDate();
    const rows = Math.ceil((offset + daysInMonth) / 7);
    return Array.from({ length: rows }, (_, r) =>
      Array.from(
        { length: 7 },
        (_, c) => new Date(y, m - 1, 1 - offset + r * 7 + c),
      ),
    );
  }, [yearMonth]);

  const toggleJob = useCallback((id) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const goPrev = () => setYearMonth((ym) => shiftMonth(ym, -1));
  const goNext = () => setYearMonth((ym) => shiftMonth(ym, 1));
  const goToday = () => {
    setYearMonth(toYearMonth(new Date()));
    setSelectedDay(dateKey(new Date()));
  };

  /**
   * 날짜 클릭
   * - 근무 기록이 있으면: 하단 상세 토글
   * - 근무 기록이 없으면: 날짜 선택 + 근무지 선택 모달
   */
  const handleDayClick = (key, hasItems) => {
    if (hasItems) {
      setSelectedDay((prev) => (prev === key ? null : key));
    } else {
      setSelectedDay(key);
      setPickerDay(key);
    }
  };

  const todayKey = dateKey(new Date());
  const currentMonthIdx = Number(yearMonth.split("-")[1]) - 1;

  // --- 선택한 날짜 상세 ---
  const selectedItems = selectedDay ? (byDay.get(selectedDay) ?? []) : [];
  const hasSelectedItems = selectedItems.length > 0;
  const selectedHolidayName = selectedDay ? holidayMap.get(selectedDay) : null;
  const selected = selectedDay ? describeDay(selectedDay) : null;
  const selectedSummary = selectedItems.reduce(
    (acc, { rec }) => {
      acc.minutes += Number(rec.totalMinutes) || 0;
      acc.wage += Number(rec.wage) || 0;
      return acc;
    },
    { minutes: 0, wage: 0 },
  );

  // --- 근무지 선택 모달 ---
  const picker = pickerDay ? describeDay(pickerDay) : null;

  return (
    <>
      <main className="min-w-0 flex-1">
        {/* --- 헤더 --- */}
        <div className="flex items-center justify-between px-1">
          <Link
            to="/jobs"
            aria-label="일자리로 돌아가기"
            className={`grid h-9 w-9 place-items-center rounded-full ${roundBtnClass}`}
          >
            <Icon.chevronLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-lg text-[#17110b]" style={headingFontStyle}>
            전체보기
          </h1>
          <button
            type="button"
            onClick={goToday}
            className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium ${roundBtnClass}`}
          >
            <Icon.today className={`h-3.5 w-3.5 ${ui.accentText}`} />
            오늘
          </button>
        </div>

        {/* --- 근무지 필터 칩 --- */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {jobs.map((j) => {
            const active = !hiddenIds.has(j.id);
            return (
              <button
                key={j.id}
                type="button"
                onClick={() => toggleJob(j.id)}
                aria-pressed={active}
                className="flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: j.accent.bar,
                        borderColor: j.accent.bar,
                        color: "#fff",
                      }
                    : {
                        backgroundColor: "transparent",
                        borderColor: j.accent.border,
                        color: j.accent.chipText,
                      }
                }
              >
                <Icon.building className="h-3.5 w-3.5" />
                {j.name}
              </button>
            );
          })}
          {!loading && jobs.length === 0 && !error && (
            <span className="flex items-center gap-1.5 py-1.5 text-sm text-[#9a9189]">
              <Icon.briefcase className="h-4 w-4" />
              등록된 근무지가 없습니다.
            </span>
          )}
        </div>

        {/* --- 월 이동 + 요약 --- */}
        <div className="mt-3 flex items-end justify-between gap-3 px-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goPrev}
              aria-label="이전 달"
              className="grid h-8 w-8 place-items-center rounded-full text-[#4a4239] hover:bg-white/70 transition-colors"
            >
              <Icon.chevronLeft className="h-4 w-4" />
            </button>
            <span className="text-2xl text-[#17110b]" style={headingFontStyle}>
              {formatYearMonthLabel(yearMonth)}
            </span>
            <button
              type="button"
              onClick={goNext}
              aria-label="다음 달"
              className="grid h-8 w-8 place-items-center rounded-full text-[#4a4239] hover:bg-white/70 transition-colors"
            >
              <Icon.chevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="rounded-xl border border-black/10 bg-white/70 px-3 py-2 text-right">
            <p className="flex items-center justify-end gap-1 text-xs text-[#6b625a]">
              <Icon.clock className="h-3 w-3 text-[#9a9189]" />
              <AnimatedNumber
                value={summary.minutes}
                format={formatHoursAnimated}
              />
            </p>
            <p className="flex items-center justify-end gap-1 font-mono text-base font-bold text-[#17110b]">
              <Icon.won className={`h-4 w-4 ${ui.accentText}`} />
              <AnimatedNumber value={summary.wage} format={formatWonAnimated} />
            </p>
          </div>
        </div>

        {error && (
          <div className={`mt-3 ${ui.error}`}>
            <Icon.alert className="h-4 w-4 shrink-0" />
            <span>{error.message ?? "불러오지 못했습니다"}</span>
          </div>
        )}

        {/* --- 달력 --- */}
        <div
          className={`mt-3 ${calendarPanelClass} transition-opacity ${
            loading ? "opacity-60" : ""
          }`}
        >
          <div className="grid grid-cols-7 border-b border-black/10 py-2 text-center text-xs font-medium">
            {WEEKDAYS.map((w, i) => (
              <span
                key={w}
                style={{
                  color:
                    i === 5
                      ? COLOR_SATURDAY
                      : i === 6
                        ? COLOR_SUNDAY
                        : COLOR_WEEKDAY_HEAD,
                }}
              >
                {w}
              </span>
            ))}
          </div>

          {weeks.map((week, r) => (
            <div
              key={r}
              className="grid grid-cols-7 border-b border-black/5 last:border-b-0"
            >
              {week.map((d) => {
                const key = dateKey(d);
                const items = byDay.get(key) ?? [];
                const inMonth = d.getMonth() === currentMonthIdx;
                const dow = d.getDay();
                const holidayName = holidayMap.get(key);
                const isHoliday = Boolean(holidayName);
                const isToday = key === todayKey;
                const isSelected = key === selectedDay;
                const dayWage = items.reduce(
                  (s, { rec }) => s + (Number(rec.wage) || 0),
                  0,
                );
                // 공휴일/일요일 = 빨강, 토요일 = 파랑
                const numColor =
                  isHoliday || dow === 0
                    ? COLOR_SUNDAY
                    : dow === 6
                      ? COLOR_SATURDAY
                      : COLOR_WEEKDAY_NUM;

                return (
                  <button
                    key={key}
                    type="button"
                    title={holidayName || undefined}
                    onClick={() => handleDayClick(key, items.length > 0)}
                    className={`flex min-h-[104px] flex-col items-stretch gap-0.5 rounded-lg border p-0.5 text-center ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-transparent"
                    } ${inMonth ? "" : "opacity-40"}`}
                  >
                    <span
                      className={`mx-auto mt-0.5 grid h-5 min-w-[20px] place-items-center rounded-full px-1 text-xs ${
                        isHoliday ? "font-semibold" : ""
                      }`}
                      style={{
                        color: numColor,
                        border: isToday
                          ? "1.5px solid var(--accent)"
                          : "1.5px solid transparent",
                      }}
                    >
                      {d.getDate()}
                    </span>

                    {items.map(({ job, rec }) => (
                      <span
                        key={rec.id}
                        className="block truncate rounded-[3px] border-l-[3px] py-px text-[10px] font-medium"
                        style={{
                          backgroundColor: job.accent.chip,
                          borderLeftColor: job.accent.bar,
                          color: job.accent.chipText,
                        }}
                      >
                        {formatHM(rec.totalMinutes)}
                      </span>
                    ))}

                    {items.length > 0 && (
                      <span className="mt-auto font-mono text-[9px] text-[#17110b]">
                        {KRW.format(dayWage)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* --- 공휴일 목록 (해당 달) --- */}
          {monthHolidays.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-dashed border-black/10 px-4 py-3 text-xs text-[#9a9189]">
              {monthHolidays.map((h) => (
                <span key={h.date} className="flex items-center gap-1">
                  <Icon.calendar className="h-3 w-3 text-red-600" />
                  {Number(h.date.split("-")[2])}일 · {h.dateName}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* --- 선택한 날짜 (WorkStartPage와 동일한 형식) --- */}
        {selectedDay && (
          <div className={`mt-4 ${ui.panel}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center text-sm text-[#4a4239]">
                <Icon.calendar className="mr-1.5 h-4 w-4 text-[#9a9189]" />
                <span className="font-mono font-semibold text-[#17110b]">
                  {selected.month}월 {selected.day}일
                </span>
                &nbsp;({WEEK_DAYS[selected.dow]})
                {selectedHolidayName && (
                  <span className="ml-2 rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-600">
                    {selectedHolidayName}
                  </span>
                )}
                {hasSelectedItems && (
                  <span className="ml-2 flex items-center gap-1 font-medium text-[#6b625a]">
                    <Icon.clock className="h-3.5 w-3.5" />
                    <AnimatedNumber
                      value={selectedSummary.minutes}
                      format={formatLabelAnimated}
                    />
                  </span>
                )}
              </div>

              {hasSelectedItems ? (
                <span className="flex shrink-0 items-center gap-1 font-mono text-sm font-bold text-[#17110b]">
                  <Icon.won className={`h-4 w-4 ${ui.accentText}`} />
                  <AnimatedNumber
                    value={selectedSummary.wage}
                    format={formatWonAnimated}
                  />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickerDay(selectedDay)}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition"
                >
                  <Icon.play className="h-3 w-3" />
                  근무 시간 입력
                </button>
              )}
            </div>

            {!hasSelectedItems && (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-[#9a9189]">
                <Icon.inbox className="h-4 w-4" />
                근무 기록이 없습니다.
              </p>
            )}

            {hasSelectedItems && (
              <div className="mt-3 space-y-2">
                {selectedItems.map(({ job, rec }) => {
                  const nextDay = crossesMidnight(rec.startTime, rec.endTime);
                  const workMinutes = Number(rec.normalMinutes) || 0;
                  const breakMinutes =
                    (Number(rec.breakNormalMinutes) || 0) +
                    (Number(rec.breakNightMinutes) || 0);

                  return (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-black/10 bg-white px-4 py-3"
                    >
                      {/* 근무지 */}
                      <Link
                        to={`/jobs/${job.id}/start?date=${selectedDay}`}
                        className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                        style={{ color: job.accent.chipText }}
                      >
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: job.accent.bar }}
                        />
                        {job.name}
                        <Icon.chevronRight className="h-3 w-3" />
                      </Link>

                      {/* 출퇴근 시각 */}
                      <p className="flex items-center gap-1.5 text-sm text-[#4a4239]">
                        <Icon.clock className="h-3.5 w-3.5 text-[#9a9189]" />
                        {formatTimeKorean(rec.startTime)} ~ {nextDay && "익일 "}
                        {formatTimeKorean(rec.endTime)}
                      </p>

                      {/* 근무 / 휴게 / 연장 / 야간 */}
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#9a9189]">
                        <span className="flex items-center gap-1">
                          <Icon.briefcase className="h-3 w-3" />
                          근무 {minutesToLabel(workMinutes)}
                        </span>
                        {breakMinutes > 0 && (
                          <span className="flex items-center gap-1">
                            <Icon.coffee className="h-3 w-3" />
                            휴게 {formatTimeKorean(rec.breakStartTime)} ~{" "}
                            {formatTimeKorean(rec.breakEndTime)} (
                            {minutesToLabel(breakMinutes)})
                          </span>
                        )}
                        {rec.overtimeMinutes > 0 && (
                          <span className="flex items-center gap-1">
                            <Icon.hourglass className="h-3 w-3" />
                            연장 {minutesToLabel(rec.overtimeMinutes)}
                          </span>
                        )}
                        {rec.nightMinutes > 0 && (
                          <span className="flex items-center gap-1">
                            <Icon.moon className="h-3 w-3" />
                            야간 {minutesToLabel(rec.nightMinutes)}
                          </span>
                        )}
                      </div>

                      {rec.note && (
                        <p className="mt-1 flex items-start gap-1 text-xs text-[#9a9189]">
                          <Icon.edit className="mt-0.5 h-3 w-3 shrink-0" />
                          <span>{rec.note}</span>
                        </p>
                      )}

                      <p className="mt-1.5 flex items-center gap-1 font-mono text-sm font-semibold text-[#17110b]">
                        <Icon.won className={`h-3.5 w-3.5 ${ui.accentText}`} />
                        {KRW.format(Number(rec.wage) || 0)}원
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* --- 근무지 선택 모달 (근무 기록이 없는 날짜) --- */}
      {pickerDay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17110b]/40 p-4"
          onClick={() => setPickerDay(null)}
          role="dialog"
          aria-modal="true"
          aria-label="근무지 선택"
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-black/5 bg-[#faf7f2] p-6 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.5)]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              className="flex items-center gap-2 text-lg text-[#17110b]"
              style={headingFontStyle}
            >
              <Icon.clock className={`h-5 w-5 ${ui.accentText}`} />
              근무 시간 입력
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#6b625a]">
              <Icon.calendar className="h-4 w-4 text-[#9a9189]" />
              <span className="font-mono font-semibold text-[#17110b]">
                {picker.month}월 {picker.day}일
              </span>
              ({WEEK_DAYS[picker.dow]})
            </p>
            <p className="mt-3 text-xs text-[#9a9189]">
              근무지를 선택하면 근무 시간을 입력할 수 있어요.
            </p>

            {jobs.length === 0 ? (
              <p
                className={`mt-3 flex flex-col items-center gap-2 ${ui.emptyBox}`}
              >
                <Icon.briefcase className="h-6 w-6" />
                등록된 근무지가 없습니다.
              </p>
            ) : (
              <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                {jobs.map((j) => (
                  <li key={j.id}>
                    <Link
                      to={`/jobs/${j.id}/start?date=${pickerDay}`}
                      className="flex items-center justify-between gap-3 rounded-xl border bg-white/70 px-4 py-3 text-sm font-medium text-[#17110b] hover:bg-[var(--accent-soft)] transition-colors"
                      style={{ borderColor: j.accent.border }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: j.accent.bar }}
                        />
                        <span className="truncate">{j.name}</span>
                      </span>
                      <Icon.chevronRight className="h-4 w-4 shrink-0 text-[#9a9189]" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setPickerDay(null)}
                className="flex items-center gap-1.5 rounded-xl border border-black/10 px-4 py-2 text-sm text-[#4a4239] hover:bg-black/5 transition-colors"
              >
                <Icon.close className="h-3.5 w-3.5" />
                취소
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
