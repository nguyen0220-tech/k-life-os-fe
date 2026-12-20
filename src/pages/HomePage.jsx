// src/pages/HomePage.jsx

import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMyDashboard } from "../api/dashboardApi";
import { Icon } from "../components/icons";
import WeeklyWorkHoursCard, {
  formatDuration,
} from "../components/WeeklyWorkHoursCard";
import ExpiryMeter from "../components/ExpiryMeter";

/**
 * Page này được render qua <Outlet /> của AppShell (layout route), nên
 * KHÔNG tự bọc AppShell. Navbar + sidebar trái (학생증 + menu) do AppShell lo.
 * HomePage chỉ trả về:
 *   - <main>  : Lịch tuần (이번 주) + 지금 해야 할 일 (+ visa/giờ làm/học vấn ở < xl)
 *   - <aside> : Visa, giờ làm thêm, học vấn (>= xl)
 *
 * Dữ liệu: fetchMyDashboard() -> GraphQL `myDashboard` (1 request):
 *   visa, visaExpire, visaRemainingDays,
 *   topikLevel, topikExpire, topikRemainingDays, gpa,
 *   week { today, weekStart, weekEnd, workSummary, days[7], alerts[] }
 *
 * Server đã tính sẵn số ngày còn lại, trùng lịch (conflictCourse/conflictShift)
 * và cảnh báo (alerts) nên FE chỉ hiển thị.
 * -----------------------------------------------------------------------
 */

// ---------- Đường dẫn (sửa cho khớp router của bạn) ----------
const TIMETABLE_PATH = "/timetable";
const JOBS_PATH = "/jobs";
const PROFILE_SETTING_PATH = "/profile-setting";

// ---------- Nhãn ----------
const VISA_LABELS = {
  D_4_1: "D-4-1 · 어학연수",
  D_2_1: "D-2-1 · 전문학사",
  D_2_2: "D-2-2 · 학사유학",
  D_2_3: "D-2-3 · 석사",
  D_2_4: "D-2-4 · 박사",
  OTHER: "기타",
};

const LANGUAGE_VISAS = new Set(["D_4_1"]);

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

const DAY_LABELS = {
  MONDAY: "월",
  TUESDAY: "화",
  WEDNESDAY: "수",
  THURSDAY: "목",
  FRIDAY: "금",
  SATURDAY: "토",
  SUNDAY: "일",
};

// Màu chấm theo mức độ cảnh báo
const SEVERITY_DOT = {
  CRITICAL: "#C1502E",
  WARNING: "#B87A1E",
  INFO: "#6E9C8F",
};
const SEVERITY_ORDER = { CRITICAL: 0, WARNING: 1, INFO: 2 };

/** Trang chi tiết công việc (route: /jobs/:id/start), id = contractId */
const jobStartPath = (contractId) => `/jobs/${contractId}/start`;

// Nút hành động theo loại cảnh báo.
//   byContract: true -> nếu alert có contractId thì chuyển tới trang chi tiết
//               công việc đó; không có contractId thì dùng `to` (danh sách).
const ALERT_ACTIONS = {
  SHIFT_COURSE_CONFLICT: {
    label: "시간 조정",
    to: JOBS_PATH,
    byContract: true,
  },
  SHIFT_CONFLICT: { label: "시간 조정", to: JOBS_PATH, byContract: true },
  NEAR_WORK_LIMIT: { label: "확인", to: JOBS_PATH, byContract: true },
  OVER_WORK_LIMIT: { label: "확인", to: JOBS_PATH, byContract: true },
  VISA_EXPIRING: { label: "확인", to: PROFILE_SETTING_PATH },
  TOPIK_EXPIRING: { label: "확인", to: PROFILE_SETTING_PATH },
};

function resolveAlertPath(alert, action) {
  if (action.byContract && alert.contractId) {
    return jobStartPath(alert.contractId);
  }
  return action.to;
}

const ALERTS_COLLAPSED_COUNT = 4;

// ---------- Helpers ----------
/** "2026-12-14" -> "12.14" (cắt chuỗi, không dùng Date để tránh lệch múi giờ) */
function formatMonthDay(dateStr) {
  if (!dateStr) return "";
  const [, m, d] = dateStr.split("-").map(Number);
  return `${m}.${d}`;
}

/** "2026-12-14" -> 14 */
function dayNumber(dateStr) {
  return Number(dateStr.split("-")[2]);
}

/** "13:28:00" -> phút trong ngày */
function toMinutes(t) {
  const [h, m] = String(t).split(":").map(Number);
  return h * 60 + (m || 0);
}

/** Số giờ của 1 ca (có xử lý ca qua đêm: 13:28 -> 01:28 = 12h) */
function shiftHours(shift) {
  let diff = toMinutes(shift.endTime) - toMinutes(shift.startTime);
  if (shift.endsNextDay || diff <= 0) diff += 24 * 60;
  const hours = diff / 60;
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

/** "09:00:00" -> "09:00" */
function formatTime(t) {
  return t ? String(t).slice(0, 5) : "";
}

// ---------- Chip trong lịch tuần ----------
function CourseChip({ course }) {
  const title = `${course.courseName} · ${formatTime(course.startTime)}–${formatTime(
    course.endTime,
  )}${course.location ? ` · ${course.location}` : ""}`;

  return (
    <div
      title={title}
      className="break-words rounded-md border-l-4 border-[#1F2A44] bg-[#E6E7F1] px-2 py-1.5 text-[11px] leading-snug text-[#1F2A44]"
    >
      {course.courseName}
    </div>
  );
}

function ShiftChip({ shift }) {
  const done = shift.status === "COMPLETED";
  const hours = shiftHours(shift);

  // Trùng giờ học: viền đỏ. Chỉ trùng ca làm khác: viền cam.
  let conflictRing = "";
  if (shift.conflictCourse) {
    conflictRing = "ring-2 ring-[#C1502E] ring-offset-1";
  } else if (shift.conflictShift) {
    conflictRing = "ring-2 ring-[#D89B4A] ring-offset-1";
  }

  const title = `${shift.workPlace} · ${formatTime(shift.startTime)}–${formatTime(
    shift.endTime,
  )}${shift.endsNextDay ? " (+1)" : ""}`;

  const hasConflict = shift.conflictCourse || shift.conflictShift;

  const className = `block truncate rounded-lg px-2 py-1.5 text-[11px] font-medium ${
    done
      ? "bg-[#6E9C8F] text-white"
      : "border border-dashed border-[#6E9C8F] bg-[#EAF2EE] text-[#3F6B5E]"
  } ${conflictRing}`;

  // Ca bị trùng lịch: bấm để vào trang công việc (/jobs/:id/start) và chỉnh giờ
  if (hasConflict && shift.contractId) {
    return (
      <Link
        to={jobStartPath(shift.contractId)}
        title={`${title} · 시간 조정`}
        className={`${className} hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F2A44]`}
      >
        {shift.workPlace} · {hours}h
      </Link>
    );
  }

  return (
    <div title={title} className={className}>
      {shift.workPlace} · {hours}h
    </div>
  );
}

function DayCell({ day, isToday }) {
  const isSunday = day.dayOfWeek === "SUNDAY";

  return (
    <div
      className={`min-h-[132px] rounded-2xl border p-2.5 ${
        isToday
          ? "border-2 border-[#1F2A44] bg-[#F7F3EA]"
          : "border-[#E9E0C9] bg-white/60"
      }`}
    >
      <p
        className={`text-xs ${isSunday ? "text-[#C1502E]" : "text-[#8B8471]"}`}
      >
        {DAY_LABELS[day.dayOfWeek] ?? day.dayOfWeek}
      </p>
      <p
        className={`font-serif text-xl font-semibold leading-tight ${
          isSunday ? "text-[#C1502E]" : "text-[#1F2A44]"
        }`}
      >
        {dayNumber(day.date)}
      </p>

      <div className="mt-2 space-y-1.5">
        {day.courses.map((c) => (
          <CourseChip key={`${c.timetableId}-${c.courseId}`} course={c} />
        ))}
        {day.shifts.map((s) => (
          <ShiftChip key={s.id} shift={s} />
        ))}
      </div>
    </div>
  );
}

function LegendItem({ children, swatch }) {
  return (
    <span className="flex items-center gap-1.5">
      {swatch}
      {children}
    </span>
  );
}

// ---------- 이번 주 (lịch tuần) ----------
function WeekScheduleCard({ week, isLoading }) {
  const summary = week?.workSummary;

  const summaryNode = useMemo(() => {
    if (!summary) return null;
    const { allowedWorkMinutes, completedWorkMinutes, plannedWorkMinutes } =
      summary;
    const remaining =
      allowedWorkMinutes - completedWorkMinutes - plannedWorkMinutes;

    if (remaining < 0) {
      return (
        <p className="rounded-xl bg-[#FBEAE3] px-4 py-3 text-sm text-[#A24A2C]">
          완료 {formatDuration(completedWorkMinutes)} · 예정{" "}
          {formatDuration(plannedWorkMinutes)} · 주간 허용 시간을{" "}
          <b>{formatDuration(-remaining)}</b> 초과했어요
        </p>
      );
    }
    return (
      <p className="rounded-xl bg-[#E8F0EC] px-4 py-3 text-sm text-[#2F4A42]">
        완료 {formatDuration(completedWorkMinutes)} · 예정{" "}
        {formatDuration(plannedWorkMinutes)} · 이번 주{" "}
        <b>{formatDuration(remaining)}</b> 더 근무할 수 있어요 (주말 제외)
      </p>
    );
  }, [summary]);

  return (
    <section className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[#6B6450]">
          이번 주
          {week && (
            <>
              {" · "}
              {formatMonthDay(week.weekStart)} – {formatMonthDay(week.weekEnd)}
            </>
          )}
        </h2>
        <div className="flex items-center gap-3">
          <Link
            to={TIMETABLE_PATH}
            className="text-xs text-[#3C4557] underline underline-offset-2 hover:text-[#1F2A44]"
          >
            시간표 전체 보기 →
          </Link>
          <Link
            to={JOBS_PATH}
            className="rounded-full bg-[#1F2A44] px-4 py-2 text-xs font-medium text-white hover:bg-[#2C3A5C]"
          >
            + 근무 추가
          </Link>
        </div>
      </div>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-[#9A927C]">
          불러오는 중...
        </p>
      ) : !week ? (
        <p className="rounded-xl border border-dashed border-[#E3DAC4] px-4 py-8 text-center text-sm text-[#9A927C]">
          이번 주 일정을 불러오지 못했습니다.
        </p>
      ) : (
        <>
          {/* 7 cột Thứ Hai -> Chủ Nhật; cuộn ngang trên màn hình hẹp */}
          <div className="overflow-x-auto">
            <div className="grid min-w-[640px] grid-cols-7 gap-2">
              {week.days.map((day) => (
                <DayCell
                  key={day.date}
                  day={day}
                  isToday={day.date === week.today}
                />
              ))}
            </div>
          </div>

          {/* Chú giải */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6450]">
            <LegendItem swatch={<span className="h-2.5 w-2.5 bg-[#1F2A44]" />}>
              수업
            </LegendItem>
            <LegendItem swatch={<span className="h-2.5 w-2.5 bg-[#6E9C8F]" />}>
              근무 완료
            </LegendItem>
            <LegendItem
              swatch={
                <span className="h-2.5 w-2.5 border border-dashed border-[#6E9C8F]" />
              }
            >
              근무 예정
            </LegendItem>
            <LegendItem
              swatch={<span className="h-2.5 w-2.5 border border-[#C1502E]" />}
            >
              수업과 겹침
            </LegendItem>
            <LegendItem
              swatch={<span className="h-2.5 w-2.5 border border-[#D89B4A]" />}
            >
              근무끼리 겹침
            </LegendItem>
          </div>

          <div className="mt-4">{summaryNode}</div>
        </>
      )}
    </section>
  );
}

// ---------- 지금 해야 할 일 (alerts) ----------
function TodoCard({ alerts, isLoading }) {
  const [expanded, setExpanded] = useState(false);

  const sorted = useMemo(
    () =>
      [...(alerts ?? [])].sort(
        (a, b) =>
          (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9),
      ),
    [alerts],
  );

  const visible = expanded ? sorted : sorted.slice(0, ALERTS_COLLAPSED_COUNT);
  const hiddenCount = sorted.length - visible.length;

  return (
    <section className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
      <h3 className="mb-3 text-sm font-semibold text-[#6B6450]">
        지금 해야 할 일
      </h3>

      {isLoading ? (
        <p className="py-4 text-center text-sm text-[#9A927C]">
          불러오는 중...
        </p>
      ) : sorted.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#E3DAC4] px-4 py-6 text-center text-sm text-[#9A927C]">
          지금 처리할 일이 없어요.
        </p>
      ) : (
        <ul className="divide-y divide-[#EFE8D5] border-t border-[#EFE8D5]">
          {visible.map((a, idx) => {
            const action = ALERT_ACTIONS[a.code];
            return (
              <li
                key={`${a.code}-${a.contractId ?? "x"}-${idx}`}
                className="flex items-center gap-3 py-3.5"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: SEVERITY_DOT[a.severity] ?? "#9A927C",
                  }}
                  aria-label={a.severity}
                />
                <p className="min-w-0 flex-1 text-sm leading-snug text-[#212A3B]">
                  {a.message}
                </p>
                {action && (
                  <Link
                    to={resolveAlertPath(a, action)}
                    className="shrink-0 rounded-full border border-[#E3DAC4] px-4 py-2 text-xs font-medium text-[#1F2A44] hover:bg-[#EFE8D5]"
                  >
                    {action.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {sorted.length > ALERTS_COLLAPSED_COUNT && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 w-full rounded-xl border border-dashed border-[#E3DAC4] py-2 text-xs font-medium text-[#6B6450] hover:bg-[#F7F3EA]"
        >
          {expanded ? "접기" : `${hiddenCount}개 더 보기`}
        </button>
      )}
    </section>
  );
}

// =========================================================================

export default function HomePage() {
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
  const week = dashboard.week ?? null;

  const isLanguageVisa = LANGUAGE_VISAS.has(dashboard.visa);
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
          <h4 className="mb-2 text-xs font-semibold text-[#6B6450]">
            비자 정보
          </h4>

          <div className="flex items-center justify-between">
            <span className="font-serif text-lg font-semibold text-[#1F2A44]">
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

          <ExpiryMeter
            label="비자 만료일"
            expireDate={dashboard.visaExpire}
            remainingDays={dashboard.visaRemainingDays}
          />
        </div>

        {/* --- Weekly work hours (donut) --- */}
        <WeeklyWorkHoursCard
          summary={week?.workSummary}
          isLoading={isLoadingDashboard}
        />

        {/* --- TOPIK & GPA info --- */}
        <div className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
          <div className="mb-3 flex items-center gap-2">
            <Icon.chart className="h-4 w-4 text-[#6E9C8F]" />
            <h4 className="text-xs font-semibold text-[#6B6450]">학업 정보</h4>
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
              remainingDays={dashboard.topikRemainingDays}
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
          to={PROFILE_SETTING_PATH}
          className="block w-full rounded-2xl border border-dashed border-[#C9BE9E] px-4 py-3 text-center text-xs font-medium text-[#9A927C] hover:bg-white/60"
        >
          프로필 편집
        </Link>
      </>
    );
  }

  return (
    <>
      {/* ============ CENTER: 이번 주 + 지금 해야 할 일 ============ */}
      <main className="min-w-0 flex-1 space-y-5">
        {dashboardError && (
          <div className="rounded-2xl border border-[#E9C1B2] bg-[#FBEAE3] px-4 py-3 text-sm text-[#A24A2C]">
            {dashboardError}
          </div>
        )}

        <WeekScheduleCard week={week} isLoading={isLoadingDashboard} />

        <TodoCard alerts={week?.alerts} isLoading={isLoadingDashboard} />

        {/* ============ MOBILE/TABLET (< xl): 학생 정보 dưới lịch ============ */}
        <div className="space-y-4 xl:hidden">{renderProfileInfo()}</div>
      </main>

      {/* ============ RIGHT (>= xl): 학생 정보 (카드형) ============ */}
      <aside className="hidden w-80 shrink-0 xl:block">
        <div className="sticky top-24 space-y-4">{renderProfileInfo()}</div>
      </aside>
    </>
  );
}
