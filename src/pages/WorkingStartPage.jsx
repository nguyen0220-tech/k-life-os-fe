// pages/WorkingStartPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { Icon } from "../components/icons";
import AnimatedNumber from "../components/AnimatedNumber";
import TimePicker from "../components/TimePicker";
import {
  fetchWorkingContract,
  createWorkRecord,
  updateWorkRecord,
  deleteWorkRecord,
} from "../api/workingApi";
import { fetchHolidays } from "../api/holidayApi";

/**
 * WorkStartPage.jsx
 * -----------------------------------------------------------------------
 * "근무 시작" — JobsPage의 근무지 카드에서 진입하는 페이지.
 *
 * Page này render qua <Outlet /> của AppShell (layout route) nên KHÔNG
 * bọc AppShell nữa — chỉ trả về <main>.
 *
 * 상단: 근무지/메모/기본급/급여형태 등 핵심 정보
 * 더보기: 나머지 계약 정보 (false/null 항목은 숨김)
 *   - 주휴수당 대상(eligibleForWeeklyHolidayAllowance), 계약 근무 요일(contractualWorkingDays) 포함
 *   - 급여 형태가 일급/월급이면 "주휴수당이 별도로 계산되지 않습니다." 안내 문구 표시
 * 중앙: 달력 (월요일 시작, ?date=YYYY-MM-DD 로 진입하면 해당 날짜 선택)
 *   - 우측 상단: 이번 달 총 근무시간 + 총 급여 (서버 값)
 *   - 공휴일 표시
 *       · holidayMap: 앞/뒤 달 셀까지 포함해 날짜별 공휴일명 조회용
 *       · monthHolidays: 달력 아래 목록용 (보고 있는 달의 공휴일만)
 *   - 앞/뒤 달 날짜는 흐리게(opacity) 표시
 *   - 근무 기록이 있는 날짜: 셀에 시간(H:MM)/금액 표시, 클릭 시 하단에 상세
 *     · 각 기록마다 복사/수정/삭제 가능
 *   - 근무 기록이 없는 날짜: 클릭 시 근무 시간 입력 폼(POST /working/record)
 *   - 복사/붙여넣기: 기록의 "복사"를 누르면 그 근무가 클립보드(state)에 저장되고,
 *     다른 날짜를 선택하면 "붙여넣기" 버튼이 나타난다.
 *     · 하루에 한 근무만 존재하므로, 기록이 없는 날짜 → 새로 생성(create)
 *       이미 기록이 있는 날짜 → 기존 기록을 덮어쓰기(update)
 *
 * Số chạy (<AnimatedNumber>): lương cơ bản (baseWage), tổng giờ + tổng lương
 * của tháng, tổng giờ + lương của ngày đang chọn. Ô lịch từng ngày và từng
 * bản ghi giữ nguyên (không chạy). Chỉ là hiệu ứng hiển thị, không đổi dữ liệu BE.
 * -----------------------------------------------------------------------
 */

const KRW = new Intl.NumberFormat("ko-KR");

const PAY_CYCLE_LABEL = { DAILY: "일급", WEEKLY: "주급", MONTHLY: "월급" };
const PAY_TYPE_LABEL = { HOURLY: "시급", DAILY: "일급", MONTHLY: "월급" };
// 키 순서 = 월 → 일 (formatWorkingDays에서 정렬 기준으로 사용)
const DAY_OF_WEEK_LABEL = {
  MONDAY: "월요일",
  TUESDAY: "화요일",
  WEDNESDAY: "수요일",
  THURSDAY: "목요일",
  FRIDAY: "금요일",
  SATURDAY: "토요일",
  SUNDAY: "일요일",
};
// Date.getDay() 기준 (일요일 = 0) — 선택한 날짜의 요일 표시용
const WEEK_DAYS = ["일", "월", "화", "수", "목", "금", "토"];
// 달력 헤더 (월요일 시작)
const CALENDAR_HEADER = ["월", "화", "수", "목", "금", "토", "일"];

function ChevronIcon({ dir = "down", className = "" }) {
  const rotate = { down: 0, left: 90, right: -90, up: 180 }[dir];
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      style={{
        transform: `rotate(${rotate}deg)`,
        transition: "transform 150ms",
      }}
    >
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatRate(rate) {
  if (rate === null || rate === undefined) return null;
  const n = Number(rate);
  if (!n) return null;
  return `${n}%`;
}

/** ["WEDNESDAY","MONDAY"] -> "월요일, 수요일" (항상 월 → 일 순서로 정렬). 비어 있으면 null */
function formatWorkingDays(days) {
  if (!Array.isArray(days) || days.length === 0) return null;
  return Object.keys(DAY_OF_WEEK_LABEL)
    .filter((d) => days.includes(d))
    .map((d) => DAY_OF_WEEK_LABEL[d])
    .join(", ");
}

function getPayType(target) {
  return target?.payType
    ? (PAY_TYPE_LABEL[target.payType] ?? target.payType)
    : null;
}

/**
 * 급여 형태가 일급(DAILY) 또는 월급(MONTHLY)인지 여부.
 * 일당(payCycle=DAILY) 계약은 payType이 일급으로 고정이므로 함께 포함한다.
 */
function isDailyOrMonthlyPay(contract) {
  if (!contract) return false;
  const rawPayType = contract.target?.payType;
  return (
    rawPayType === "DAILY" ||
    rawPayType === "MONTHLY" ||
    contract.payCycle === "DAILY"
  );
}

/** 계약의 "더보기" 항목들을 만든다. false/null/0 인 항목은 표시하지 않는다. */
function buildExtraFields(contract) {
  if (!contract) return [];
  const { target } = contract;
  const fields = [];

  if (contract.payCycle) {
    fields.push({
      label: "급여 주기",
      value: PAY_CYCLE_LABEL[contract.payCycle] ?? contract.payCycle,
    });
  }
  if (contract.paidBreak)
    fields.push({ label: "유급 휴게시간", value: "포함" });
  if (contract.nationalPension)
    fields.push({ label: "국민연금", value: "가입" });
  if (contract.healthInsurance)
    fields.push({ label: "건강보험", value: "가입" });
  if (contract.employmentInsurance)
    fields.push({ label: "고용보험", value: "가입" });
  if (contract.accidentInsurance)
    fields.push({ label: "산재보험", value: "가입" });
  if (contract.hasIncomeTax)
    fields.push({ label: "소득세", value: "원천징수" });
  if (contract.hasLocalIncomeTax)
    fields.push({ label: "지방소득세", value: "원천징수" });
  if (contract.manualEntry) {
    fields.push({
      label: "수동 입력 금액",
      value: `${KRW.format(contract.manualEntry)}원${
        contract.manualEntryDesc ? ` (${contract.manualEntryDesc})` : ""
      }`,
    });
  }

  if (
    target?.__typename === "WeeklyWorking" ||
    target?.__typename === "MonthlyWorking"
  ) {
    if (target.__typename === "WeeklyWorking" && target.payDayOfWeek) {
      fields.push({
        label: "급여 지급 요일",
        value: DAY_OF_WEEK_LABEL[target.payDayOfWeek] ?? target.payDayOfWeek,
      });
    }
    if (target.__typename === "MonthlyWorking") {
      if (target.isEndOfMonthPay)
        fields.push({
          label: "지급일",
          // 서버가 내려주는 payDayOfMonth(예: 30)를 말일 옆에 함께 표시
          value: target.payDayOfMonth
            ? `매월 말일 (${target.payDayOfMonth}일)`
            : "매월 말일",
        });
      else if (target.payDayOfMonth)
        fields.push({
          label: "지급일",
          value: `매월 ${target.payDayOfMonth}일`,
        });
    }
    const weekend = formatRate(target.weekendRate);
    if (weekend) fields.push({ label: "주말 가산율", value: weekend });
    const holiday = formatRate(target.holidayRate);
    if (holiday) fields.push({ label: "휴일 가산율", value: holiday });
    const night = formatRate(target.nightShiftRate);
    if (night) fields.push({ label: "야간 가산율", value: night });
    const overtime = formatRate(target.overtimeRate);
    if (overtime) fields.push({ label: "연장 가산율", value: overtime });
    if (target.eligibleForWeeklyHolidayAllowance) {
      fields.push({ label: "주휴수당", value: "지급 대상" });
    }
    // 계약 근무 요일 (Set이라 순서가 보장되지 않으므로 월 → 일로 정렬해서 표시)
    const workingDays = formatWorkingDays(target.contractualWorkingDays);
    if (workingDays) {
      fields.push({
        label:
          "계약 근무 요일 (최소 주 15시간 근무 시 발생, 하루 최대 8시간 적용)",
        value: workingDays,
        wide: true, // 문자열이 길어서 2칸 전체 사용
      });
    }
  }

  return fields;
}

/**
 * 달력에 표시할 셀 배열 생성 (월요일 시작).
 * 해당 월을 덮는 데 필요한 주 수만큼만 만든다 —
 * 앞/뒤 달 날짜는 각각 최대 6일이라 BE가 내려주는 앞뒤 7일 범위 안에 들어온다.
 */
function buildCalendarCells(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7; // 월요일 = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const rows = Math.ceil((startOffset + daysInMonth) / 7);
  const gridStart = new Date(year, month, 1 - startOffset);

  return Array.from({ length: rows * 7 }, (_, i) => {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + i);
    return cellDate;
  });
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Date -> "YYYY-MM-DD" (LocalDate) */
function toLocalDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Date -> "YYYY-MM" */
function toYearMonthString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/** "HH:mm" (input[type=time]) -> "HH:mm:ss" (LocalTime). 값이 없으면 null */
function toLocalTimeString(hhmm) {
  if (!hhmm) return null;
  return hhmm.length === 5 ? `${hhmm}:00` : hhmm;
}

/** "HH:mm:ss" (LocalTime) -> "HH:mm" (input[type=time] 값). 값이 없으면 "" */
function toTimeInputValue(timeStr) {
  if (!timeStr) return "";
  return timeStr.slice(0, 5);
}

/** 서버가 주는 분(minutes) -> "H:MM" (배지용, 짧은 표기) */
function minutesToHM(totalMinutes) {
  const m = Number(totalMinutes) || 0;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h}:${String(mm).padStart(2, "0")}`;
}

/** 서버가 주는 분(minutes) -> "9시간 30분" / "9시간" / "30분" (상세용, 긴 표기) */
function minutesToLabel(totalMinutes) {
  const m = Number(totalMinutes) || 0;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h > 0 && mm > 0) return `${h}시간 ${mm}분`;
  if (h > 0) return `${h}시간`;
  return `${mm}분`;
}

// Định dạng cho <AnimatedNumber> (nhận số đang chạy, làm tròn rồi mới format)
const formatLabelAnimated = (v) => minutesToLabel(Math.round(v));
const formatWonAnimated = (v) => `${KRW.format(Math.round(v))}원`;
const formatPlainAnimated = (v) => KRW.format(Math.round(v));

/** "HH:mm:ss" (LocalTime) -> "오전/오후 h:mm" */
function formatTimeKorean(timeStr) {
  if (!timeStr) return "";
  const [hStr, mStr] = timeStr.split(":");
  let h = Number(hStr);
  const m = Number(mStr);
  const period = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${period} ${h12}:${String(m).padStart(2, "0")}`;
}

/**
 * 시간 입력 버튼 — 누르면 TimePicker(시계 다이얼)가 열린다.
 * value: "HH:mm" (없으면 "시간 선택" 표시)
 */
function TimeField({ value, onClick, disabled = false, spaced = true }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${
        spaced ? "mt-1 " : ""
      }flex w-full items-center justify-between rounded-xl border border-[#E3DAC4] bg-white px-3 py-2 text-left text-sm text-[#1F2A44] focus:outline-none focus:ring-2 focus:ring-[#D89B4A] disabled:cursor-not-allowed disabled:bg-[#F5F1E6] disabled:text-[#C9C0A6]`}
    >
      {value ? (
        formatTimeKorean(value)
      ) : (
        <span className="text-[#C9C0A6]">시간 선택</span>
      )}
    </button>
  );
}

/** 퇴근 시간이 출근 시간보다 이르면(자정을 넘김) "익일" 여부 판단 */
function crossesMidnight(startTime, endTime) {
  if (!startTime || !endTime) return false;
  return endTime < startTime;
}

const EMPTY_FORM = {
  startTime: "",
  endTime: "",
  noBreak: true, // 기본값: 휴게시간 없음
  breakStartTime: "",
  breakEndTime: "",
  overtimeMinutes: "0",
  note: "",
};

/** 기존 근무 기록 -> 폼 초기값 */
function recordToForm(record) {
  const hasBreak = Boolean(record.breakStartTime && record.breakEndTime);
  return {
    startTime: toTimeInputValue(record.startTime),
    endTime: toTimeInputValue(record.endTime),
    noBreak: !hasBreak,
    breakStartTime: toTimeInputValue(record.breakStartTime),
    breakEndTime: toTimeInputValue(record.breakEndTime),
    overtimeMinutes: String(record.overtimeMinutes ?? 0),
    note: record.note ?? "",
  };
}

/** 쿼리스트링 ?date=YYYY-MM-DD -> Date. 형식이 맞지 않으면 null */
function parseDateParam(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 숫자만 남기고 나머지는 제거 (빈 값이면 "0") */
function sanitizeDigits(value) {
  const digitsOnly = value.replace(/[^0-9]/g, "");
  return digitsOnly === "" ? "0" : digitsOnly.replace(/^0+(?=\d)/, "");
}

export default function WorkStartPage() {
  const { id } = useParams();

  const [contract, setContract] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showMore, setShowMore] = useState(false);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  // 전체보기(AllWorksPage)에서 넘어온 ?date=YYYY-MM-DD 가 있으면 그 날짜로 시작
  const [searchParams] = useSearchParams();
  const [initialDate] = useState(
    () => parseDateParam(searchParams.get("date")) ?? today,
  );
  const [viewDate, setViewDate] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(initialDate);

  // --- 공휴일 ---
  const [holidays, setHolidays] = useState([]);

  // --- 근무 기록 입력/수정 폼 ---
  const [showForm, setShowForm] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState(null); // null이면 새 기록 작성
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState(null);
  // 열려 있는 시간 선택기: "startTime" | "endTime" | "breakStartTime" | "breakEndTime" | null
  const [pickerField, setPickerField] = useState(null);

  // --- 삭제 ---
  const [deletingRecordId, setDeletingRecordId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  // --- 복사/붙여넣기 ---
  // 복사한 근무의 스냅샷 (날짜를 바꿔도 유지된다)
  const [copiedRecord, setCopiedRecord] = useState(null);
  const [isPasting, setIsPasting] = useState(false);
  const [pasteError, setPasteError] = useState(null);

  const isEditing = editingRecordId !== null;

  const yearMonth = useMemo(() => toYearMonthString(viewDate), [viewDate]);

  // 계약 상세 + 이번 달 근무 기록을 한 번에 조회 (달을 넘기면 다시 조회)
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchWorkingContract(id, yearMonth)
      .then((data) => !cancelled && setContract(data))
      .catch((e) => !cancelled && setError(e.message ?? "불러오지 못했습니다"))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, yearMonth]);

  // 보고 있는 달의 공휴일 조회
  useEffect(() => {
    let cancelled = false;
    fetchHolidays(yearMonth)
      .then((data) => !cancelled && setHolidays(data ?? []))
      .catch(() => !cancelled && setHolidays([]));
    return () => {
      cancelled = true;
    };
  }, [yearMonth]);

  // 날짜를 바꾸면 입력 폼 상태 초기화 (copiedRecord는 유지)
  useEffect(() => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setSavedMessage(null);
    setDeleteError(null);
    setPasteError(null);
    setShowForm(false);
    setEditingRecordId(null);
  }, [selectedDate]);

  const extraFields = useMemo(() => buildExtraFields(contract), [contract]);
  const calendarCells = useMemo(() => buildCalendarCells(viewDate), [viewDate]);
  const payType = getPayType(contract?.target);

  // 일급/월급이면 더보기에 주휴수당 미계산 안내 문구 표시
  const showNoWeeklyHolidayNotice = isDailyOrMonthlyPay(contract);

  // 날짜별 공휴일명 조회용 (앞/뒤 달 셀의 공휴일도 tô đỏ được nên KHÔNG lọc theo tháng)
  const holidayMap = useMemo(() => {
    const map = new Map();
    holidays.forEach((h) => map.set(h.date, h.dateName));
    return map;
  }, [holidays]);

  // 달력 아래 목록용: 보고 있는 달의 공휴일만, 날짜순 정렬
  // (BE가 연 단위로 내려줘도 다른 달 공휴일이 목록에 나오지 않도록 FE에서 필터링)
  const monthHolidays = useMemo(
    () =>
      holidays
        .filter((h) => h.date.startsWith(`${yearMonth}-`))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [holidays, yearMonth],
  );

  const workRecords = contract?.thisMonthWorkRecords?.data ?? [];

  /** workDay("YYYY-MM-DD") -> 해당 날짜의 근무 기록 배열 */
  const recordsByDay = useMemo(() => {
    const map = new Map();
    workRecords.forEach((r) => {
      const list = map.get(r.workDay) ?? [];
      list.push(r);
      map.set(r.workDay, list);
    });
    return map;
  }, [workRecords]);

  /** 이번 달 총 근무시간 / 총 급여 — 둘 다 서버 값(totalWorkTimeMinutes, grossSalary) 사용 */
  const monthSummary = useMemo(() => {
    const totalMinutes = Number(
      contract?.thisMonthWorkRecords?.totalWorkTimeMinutes ?? 0,
    );
    const totalWage = Number(contract?.thisMonthWorkRecords?.grossSalary ?? 0);
    return { totalMinutes, totalWage };
  }, [contract]);

  const selectedDateKey = toLocalDateString(selectedDate);
  const selectedRecords = recordsByDay.get(selectedDateKey) ?? [];
  const hasSelectedRecords = selectedRecords.length > 0;
  const selectedHolidayName = holidayMap.get(selectedDateKey);
  const selectedDaySummary = selectedRecords.reduce(
    (acc, r) => {
      acc.totalMinutes += Number(r.totalMinutes) || 0;
      acc.wage += Number(r.wage) || 0;
      return acc;
    },
    { totalMinutes: 0, wage: 0 },
  );

  // 하루에 한 근무만 존재 → 선택한 날짜의 기존 기록(있으면 붙여넣기 시 덮어쓰기 대상)
  const existingRecord = selectedRecords[0] ?? null;
  // 복사한 기록 자신이 있는 날짜에는 붙여넣기 버튼을 숨긴다 (같은 내용이라 의미 없음)
  const isSourceOfCopy =
    Boolean(copiedRecord) && existingRecord?.id === copiedRecord.id;
  const canPaste = Boolean(copiedRecord) && !showForm && !isSourceOfCopy;

  function goToMonth(offset) {
    setViewDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1),
    );
  }

  function updateForm(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  /** "휴게시간 없음" 체크 토글 — 체크하면 입력값 비우고 비활성화 */
  function toggleNoBreak(checked) {
    setForm((prev) => ({
      ...prev,
      noBreak: checked,
      breakStartTime: checked ? "" : prev.breakStartTime,
      breakEndTime: checked ? "" : prev.breakEndTime,
    }));
  }

  /** 저장/수정/삭제 후 이번 달 데이터 다시 조회해서 달력·합계 갱신 */
  async function refreshContract() {
    const refreshed = await fetchWorkingContract(id, yearMonth);
    setContract(refreshed);
  }

  function startCreate() {
    setEditingRecordId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setSavedMessage(null);
    setShowForm(true);
  }

  function startEdit(record) {
    setEditingRecordId(record.id);
    setForm(recordToForm(record));
    setFormError(null);
    setSavedMessage(null);
    setDeleteError(null);
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingRecordId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  }

  /** 근무 기록 복사 — 붙여넣기에 필요한 값만 스냅샷으로 보관 */
  function handleCopy(record) {
    setCopiedRecord({
      id: record.id,
      startTime: record.startTime,
      endTime: record.endTime,
      breakStartTime: record.breakStartTime,
      breakEndTime: record.breakEndTime,
      overtimeMinutes: record.overtimeMinutes ?? 0,
      note: record.note ?? null,
    });
    setSavedMessage(null);
    setPasteError(null);
  }

  function clearCopied() {
    setCopiedRecord(null);
    setPasteError(null);
  }

  /**
   * 붙여넣기 — 선택한 날짜에
   *  - 기록이 없으면 새로 생성(create)
   *  - 이미 기록이 있으면(하루 한 근무) 확인 후 덮어쓰기(update)
   */
  async function handlePaste() {
    if (!copiedRecord) return;
    setPasteError(null);
    setSavedMessage(null);

    if (existingRecord) {
      const ok = window.confirm(
        `${selectedDate.getMonth() + 1}월 ${selectedDate.getDate()}일에 이미 근무 기록이 있습니다. 복사한 근무로 덮어쓸까요?`,
      );
      if (!ok) return;
    }

    const payload = {
      startTime: toLocalTimeString(copiedRecord.startTime),
      endTime: toLocalTimeString(copiedRecord.endTime),
      breakStartTime: toLocalTimeString(copiedRecord.breakStartTime),
      breakEndTime: toLocalTimeString(copiedRecord.breakEndTime),
      overtimeMinutes: Number(copiedRecord.overtimeMinutes || 0),
      note: copiedRecord.note || null,
    };

    setIsPasting(true);
    try {
      if (existingRecord) {
        await updateWorkRecord(existingRecord.id, payload);
        setSavedMessage("복사한 근무로 덮어썼습니다.");
      } else {
        await createWorkRecord({
          ...payload,
          workingContractId: id,
          workingDay: toLocalDateString(selectedDate),
        });
        setSavedMessage("근무 기록을 붙여넣었습니다.");
      }
      await refreshContract();
    } catch (err) {
      setPasteError(err.message ?? "붙여넣기에 실패했습니다.");
    } finally {
      setIsPasting(false);
    }
  }

  async function handleDelete(record) {
    setDeleteError(null);
    const ok = window.confirm(
      `${selectedDate.getMonth() + 1}월 ${selectedDate.getDate()}일 근무 기록을 삭제할까요? 삭제하면 되돌릴 수 없습니다.`,
    );
    if (!ok) return;

    setDeletingRecordId(record.id);
    try {
      await deleteWorkRecord(record.id);
      if (editingRecordId === record.id) cancelForm();
      // 삭제한 기록이 복사된 기록이어도 스냅샷은 그대로 붙여넣기 가능
      await refreshContract();
      setSavedMessage("근무 기록을 삭제했습니다.");
    } catch (err) {
      setDeleteError(err.message ?? "근무 기록 삭제에 실패했습니다.");
    } finally {
      setDeletingRecordId(null);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError(null);

    if (!form.startTime || !form.endTime) {
      setFormError("출근/퇴근 시간을 입력해주세요.");
      return;
    }

    if (!form.noBreak && (!form.breakStartTime || !form.breakEndTime)) {
      setFormError(
        "휴게 시작/종료 시간을 입력하거나 '휴게시간 없음'을 선택해주세요.",
      );
      return;
    }

    const commonPayload = {
      startTime: toLocalTimeString(form.startTime),
      endTime: toLocalTimeString(form.endTime),
      breakStartTime: form.noBreak
        ? null
        : toLocalTimeString(form.breakStartTime),
      breakEndTime: form.noBreak ? null : toLocalTimeString(form.breakEndTime),
      overtimeMinutes: Number(form.overtimeMinutes || 0),
      note: form.note || null,
    };

    setIsSaving(true);
    try {
      if (isEditing) {
        await updateWorkRecord(editingRecordId, commonPayload);
        setSavedMessage("근무 기록을 수정했습니다.");
      } else {
        await createWorkRecord({
          ...commonPayload,
          workingContractId: id,
          workingDay: toLocalDateString(selectedDate),
        });
        setSavedMessage("근무 기록을 저장했습니다.");
      }
      setForm(EMPTY_FORM);
      setShowForm(false);
      setEditingRecordId(null);
      await refreshContract();
    } catch (err) {
      setFormError(
        err.message ??
          (isEditing
            ? "근무 기록 수정에 실패했습니다."
            : "근무 기록 저장에 실패했습니다."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="min-w-0 flex-1">
      {/* --- 상단 바 --- */}
      <div className="mb-4 flex items-center gap-2">
        <Link
          to="/jobs"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#5C5136] hover:bg-white/70"
        >
          <Icon.chevronLeft className="h-4 w-4" />
        </Link>
        <h1 className="font-serif text-lg text-[#1F2A44]">근무 시작</h1>
      </div>

      {isLoading && (
        <div className="rounded-2xl border border-dashed border-[#E3DAC4] bg-white/50 px-4 py-10 text-center text-sm text-[#9A927C]">
          불러오는 중...
        </div>
      )}

      {error && !isLoading && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#E9C1B2] bg-[#FBEAE3] px-4 py-4 text-sm text-[#A24A2C]">
          <Icon.alert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!isLoading && !error && contract && (
        <>
          {/* --- 기본 정보 카드 --- */}
          <div className="overflow-hidden rounded-2xl border border-[#E3DAC4] bg-gradient-to-br from-[#F3E4C4] to-[#EAD8AE] p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#EFE8D5] text-[#8B8471]">
                    <Icon.building className="h-4 w-4" />
                  </span>
                  <h2 className="font-serif text-xl text-[#1F2A44]">
                    {contract.workingPlace}
                  </h2>
                </div>
                {contract.note && (
                  <p className="mt-2 flex items-start gap-1.5 text-sm text-[#5C5136]">
                    <Icon.edit className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B8471]" />
                    <span>{contract.note}</span>
                  </p>
                )}
              </div>
              {payType && (
                <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-white/70 px-3 py-1 text-xs font-medium text-[#5C5136]">
                  <Icon.clock className="h-3 w-3" />
                  {payType}
                </span>
              )}
            </div>

            <p className="mt-4 flex items-center gap-1.5 font-mono text-3xl font-bold tracking-tight text-[#1F2A44]">
              <Icon.won className="h-6 w-6 text-[#8B8471]" />
              <AnimatedNumber
                value={Number(contract.baseWage)}
                format={formatPlainAnimated}
              />
            </p>
          </div>

          {/* --- 더보기 --- */}
          {(extraFields.length > 0 || showNoWeeklyHolidayNotice) && (
            <div className="mt-4 overflow-hidden rounded-2xl border border-[#E3DAC4] bg-white/80">
              <button
                onClick={() => setShowMore((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-sm font-medium text-[#3C4557] hover:bg-white"
              >
                <span className="flex items-center gap-1.5">
                  <Icon.briefcase className="h-4 w-4 text-[#9A927C]" />
                  계약 정보 더보기
                </span>
                <ChevronIcon
                  dir={showMore ? "up" : "down"}
                  className="h-4 w-4 text-[#9A927C]"
                />
              </button>
              {showMore && (
                <div className="border-t border-dashed border-[#E3DAC4] px-5 py-4">
                  {extraFields.length > 0 && (
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                      {extraFields.map((f) => (
                        <div
                          key={f.label}
                          className={f.wide ? "col-span-2" : undefined}
                        >
                          <dt className="text-xs text-[#9A927C]">{f.label}</dt>
                          <dd className="mt-0.5 font-medium text-[#1F2A44]">
                            {f.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {/* 일급/월급 안내 */}
                  {showNoWeeklyHolidayNotice && (
                    <p
                      className={`flex items-start gap-1.5 rounded-xl bg-[#FFF8E8] px-3 py-2 text-xs text-[#8A6D3B] ${
                        extraFields.length > 0 ? "mt-4" : ""
                      }`}
                    >
                      <Icon.alert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        일급/월급 설정 시 주휴수당이 별도로 계산되지 않습니다.
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* --- 달력 --- */}
          <div className="mt-5 rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToMonth(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#5C5136] hover:bg-[#F3E4C4]"
                  aria-label="이전 달"
                >
                  <Icon.chevronLeft className="h-4 w-4" />
                </button>
                <p className="flex items-center gap-1.5 font-serif text-xl text-[#1F2A44]">
                  <Icon.calendar className="h-4.5 w-4.5 text-[#D89B4A]" />
                  {viewDate.getFullYear()}년 {viewDate.getMonth() + 1}월
                </p>
                <button
                  onClick={() => goToMonth(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#5C5136] hover:bg-[#F3E4C4]"
                  aria-label="다음 달"
                >
                  <Icon.chevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* 이번 달 총 근무시간 / 총 급여 */}
              <div className="rounded-xl bg-[#F5F1E6] px-3 py-2 text-right">
                <p className="flex items-center justify-end gap-1 text-xs text-[#9A927C]">
                  <Icon.clock className="h-3 w-3" />
                  <AnimatedNumber
                    value={monthSummary.totalMinutes}
                    format={formatLabelAnimated}
                  />
                </p>
                <p className="mt-0.5 flex items-center justify-end gap-1 font-mono text-sm font-bold text-[#1F2A44]">
                  <Icon.won className="h-3.5 w-3.5 text-[#D89B4A]" />
                  <AnimatedNumber
                    value={monthSummary.totalWage}
                    format={formatWonAnimated}
                  />
                </p>
                <p className="mt-1 text-[10px] leading-tight text-[#B8AF97]">
                  * 총 금액은 세전 금액이며,
                  <br />총 근무시간은 근무+휴게+연장 시간을 포함합니다.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 text-center text-xs text-[#9A927C]">
              {CALENDAR_HEADER.map((d, i) => (
                <div
                  key={d}
                  className={
                    i === 6 ? "py-1.5 font-medium text-[#C1502E]" : "py-1.5"
                  }
                >
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-sm">
              {calendarCells.map((cellDate) => {
                const inMonth = cellDate.getMonth() === viewDate.getMonth();
                const isToday = isSameDay(cellDate, today);
                const isSelected = isSameDay(cellDate, selectedDate);
                const dateKey = toLocalDateString(cellDate);
                const holidayName = holidayMap.get(dateKey);
                const isHoliday = Boolean(holidayName);
                const isSunday = cellDate.getDay() === 0;
                const isRedDay = isHoliday || isSunday;
                const dayRecords = recordsByDay.get(dateKey) ?? [];
                const hasRecords = dayRecords.length > 0;
                const dayTotals = dayRecords.reduce(
                  (acc, r) => {
                    acc.minutes += Number(r.totalMinutes) || 0;
                    acc.wage += Number(r.wage) || 0;
                    return acc;
                  },
                  { minutes: 0, wage: 0 },
                );

                return (
                  <button
                    key={cellDate.toISOString()}
                    onClick={() => setSelectedDate(cellDate)}
                    title={holidayName || undefined}
                    className={[
                      "flex h-[76px] flex-col items-center justify-start rounded-lg border py-1 transition-colors",
                      isSelected
                        ? "border-[#C1502E] bg-[#FBEAE3]"
                        : "border-transparent hover:bg-[#F3E4C4]",
                      !inMonth && "opacity-40",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <span
                      className={[
                        "flex h-6 w-6 items-center justify-center rounded-full text-xs",
                        isRedDay
                          ? "font-semibold text-[#C1502E]"
                          : "text-[#3C4557]",
                        isToday && "ring-1 ring-[#4E7C6E]",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {cellDate.getDate()}
                    </span>

                    {hasRecords && (
                      <div className="mt-1 flex w-full flex-col items-center gap-0.5">
                        <span className="flex items-center gap-0.5 rounded bg-[#D89B4A] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                          <Icon.clock className="h-2.5 w-2.5" />
                          {minutesToHM(dayTotals.minutes)}
                        </span>
                        <span className="font-mono text-[10px] font-medium text-[#5C5136]">
                          {KRW.format(dayTotals.wage)}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* --- 공휴일 목록 (해당 달) --- */}
            {monthHolidays.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-dashed border-[#E3DAC4] pt-3 text-xs text-[#9A927C]">
                {monthHolidays.map((h) => (
                  <span key={h.date} className="flex items-center gap-1">
                    <Icon.calendar className="h-3 w-3 text-[#C1502E]" />
                    {Number(h.date.split("-")[2])}일 · {h.dateName}
                  </span>
                ))}
              </div>
            )}

            {/* --- 선택한 날짜 헤더 --- */}
            <div className="mt-5 flex items-center justify-between border-t border-dashed border-[#E3DAC4] pt-4">
              <div className="flex items-center text-sm text-[#3C4557]">
                <Icon.calendar className="mr-1.5 h-4 w-4 text-[#9A927C]" />
                <span className="font-mono font-semibold text-[#1F2A44]">
                  {selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일
                </span>{" "}
                ({WEEK_DAYS[selectedDate.getDay()]})
                {selectedHolidayName && (
                  <span className="ml-2 rounded-full bg-[#FBEAE3] px-2 py-0.5 text-xs font-medium text-[#A24A2C]">
                    {selectedHolidayName}
                  </span>
                )}
                {hasSelectedRecords && (
                  <span className="ml-2 flex items-center gap-1 font-medium text-[#5C5136]">
                    <Icon.clock className="h-3.5 w-3.5" />
                    <AnimatedNumber
                      value={selectedDaySummary.totalMinutes}
                      format={formatLabelAnimated}
                    />
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* 붙여넣기: 복사한 근무가 있고, 폼이 닫혀 있고, 원본 날짜가 아닐 때 */}
                {canPaste && (
                  <button
                    type="button"
                    onClick={handlePaste}
                    disabled={isPasting}
                    title={
                      existingRecord
                        ? "이 날짜의 기존 근무를 덮어씁니다"
                        : "복사한 근무를 이 날짜에 붙여넣습니다"
                    }
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent)] hover:opacity-90 disabled:opacity-50"
                  >
                    <Icon.paste className="h-3.5 w-3.5" />
                    {isPasting
                      ? "붙여넣는 중..."
                      : existingRecord
                        ? "덮어쓰기"
                        : "붙여넣기"}
                  </button>
                )}

                {hasSelectedRecords ? (
                  <span className="flex items-center gap-1 font-mono text-sm font-bold text-[#1F2A44]">
                    <Icon.won className="h-4 w-4 text-[#D89B4A]" />
                    <AnimatedNumber
                      value={selectedDaySummary.wage}
                      format={formatWonAnimated}
                    />
                  </span>
                ) : (
                  !showForm && (
                    <button
                      onClick={startCreate}
                      className="flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <Icon.play className="h-3 w-3" />
                      근무 시간 입력
                    </button>
                  )
                )}
              </div>
            </div>

            {/* --- 복사 안내 배너 --- */}
            {copiedRecord && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#E7F0EC] px-3 py-2 text-xs text-[#4E7C6E]">
                <span className="flex items-start gap-1.5">
                  <Icon.copy className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    복사됨: {formatTimeKorean(copiedRecord.startTime)} ~{" "}
                    {formatTimeKorean(copiedRecord.endTime)} · 붙여넣을 날짜를
                    선택하세요
                    {existingRecord && !isSourceOfCopy && (
                      <> (이 날짜의 기존 기록은 덮어써집니다)</>
                    )}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={clearCopied}
                  className="shrink-0 font-medium hover:underline"
                >
                  복사 취소
                </button>
              </div>
            )}

            {pasteError && (
              <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-[#FBEAE3] px-3 py-2 text-xs text-[#A24A2C]">
                <Icon.alert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{pasteError}</span>
              </p>
            )}

            {/* --- 근무 기록 상세 (기록 있는 날짜) ---
                기록이 있는 날짜는 세부 항목을 나열하지 않고,
                시간/금액 요약 + 복사·수정·삭제 버튼만 보여준다. */}
            {hasSelectedRecords && (
              <div className="mt-3 space-y-2">
                {selectedRecords.map((r, idx) => {
                  const nextDay = crossesMidnight(r.startTime, r.endTime);
                  const isBeingEdited = editingRecordId === r.id;
                  const isBeingDeleted = deletingRecordId === r.id;
                  const isCopied = copiedRecord?.id === r.id;

                  return (
                    <div
                      key={r.id ?? idx}
                      className={[
                        "flex items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3",
                        isBeingEdited
                          ? "border-[#C1502E] ring-1 ring-[#C1502E]/30"
                          : "border-[#E3DAC4]",
                      ].join(" ")}
                    >
                      <div>
                        <p className="flex items-center gap-1.5 text-sm text-[#3C4557]">
                          <Icon.clock className="h-3.5 w-3.5 text-[#9A927C]" />
                          {formatTimeKorean(r.startTime)} ~ {nextDay && "익일 "}
                          {formatTimeKorean(r.endTime)}
                        </p>

                        {(() => {
                          const workMinutes = Number(r.normalMinutes) || 0;
                          const breakMinutes =
                            (Number(r.breakNormalMinutes) || 0) +
                            (Number(r.breakNightMinutes) || 0);
                          return (
                            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#9A927C]">
                              <span>근무 {minutesToLabel(workMinutes)}</span>
                              {breakMinutes > 0 && (
                                <span>
                                  휴게 {formatTimeKorean(r.breakStartTime)} ~{" "}
                                  {formatTimeKorean(r.breakEndTime)} (
                                  {minutesToLabel(breakMinutes)})
                                </span>
                              )}
                              {r.overtimeMinutes > 0 && (
                                <span>
                                  연장 {minutesToLabel(r.overtimeMinutes)}
                                </span>
                              )}
                              {r.nightMinutes > 0 && (
                                <span>
                                  야간 {minutesToLabel(r.nightMinutes)}
                                </span>
                              )}
                            </div>
                          );
                        })()}

                        {r.note && (
                          <p className="mt-1 text-xs text-[#9A927C]">
                            {r.note}
                          </p>
                        )}

                        <p className="mt-1.5 flex items-center gap-1 font-mono text-sm font-semibold text-[#1F2A44]">
                          <Icon.won className="h-3.5 w-3.5 text-[#D89B4A]" />
                          {KRW.format(r.wage)}원
                        </p>
                      </div>

                      {/* 복사 / 수정 / 삭제 */}
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(r)}
                          disabled={isBeingDeleted}
                          title="이 근무 복사"
                          className={[
                            "flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50",
                            isCopied
                              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "text-[#5C5136] hover:bg-[#F3E4C4]",
                          ].join(" ")}
                        >
                          <Icon.copy className="h-3.5 w-3.5" />
                          {isCopied ? "복사됨" : "복사"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            isBeingEdited ? cancelForm() : startEdit(r)
                          }
                          disabled={isBeingDeleted}
                          className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-[#5C5136] hover:bg-[#F3E4C4] disabled:opacity-50"
                        >
                          <Icon.edit className="h-3.5 w-3.5" />
                          {isBeingEdited ? "수정 취소" : "수정"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          disabled={isBeingDeleted}
                          className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-[#A24A2C] hover:bg-[#FBEAE3] disabled:opacity-50"
                        >
                          <Icon.trash className="h-3.5 w-3.5" />
                          {isBeingDeleted ? "삭제 중..." : "삭제"}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {deleteError && (
                  <p className="flex items-start gap-1.5 rounded-xl bg-[#FBEAE3] px-3 py-2 text-xs text-[#A24A2C]">
                    <Icon.alert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{deleteError}</span>
                  </p>
                )}
              </div>
            )}

            {/* --- 근무 기록 입력/수정 폼 --- */}
            {showForm && (
              <form
                onSubmit={handleSubmit}
                className="mt-4 space-y-4 border-t border-dashed border-[#E3DAC4] pt-4"
              >
                <p className="flex items-center gap-1.5 text-sm font-medium text-[#3C4557]">
                  {isEditing ? (
                    <Icon.edit className="h-4 w-4 text-[#C1502E]" />
                  ) : (
                    <Icon.plus className="h-4 w-4 text-[#C1502E]" />
                  )}
                  {isEditing ? "근무 기록 수정" : "근무 기록 입력"}
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs text-[#9A927C]">
                    <span className="flex items-center gap-1">
                      <Icon.clock className="h-3 w-3" />
                      출근 시간
                    </span>
                    <TimeField
                      value={form.startTime}
                      onClick={() => setPickerField("startTime")}
                    />
                  </label>

                  <label className="text-xs text-[#9A927C]">
                    <span className="flex items-center gap-1">
                      <Icon.clock className="h-3 w-3" />
                      퇴근 시간
                    </span>
                    <TimeField
                      value={form.endTime}
                      onClick={() => setPickerField("endTime")}
                    />
                  </label>

                  {/* 근로시간 안내 */}
                  <div className="col-span-2 flex items-start gap-1.5 rounded-xl bg-[#FFF8E8] px-3 py-2 text-xs text-[#8A6D3B]">
                    <Icon.alert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      <span className="font-medium">근로시간 안내:</span> 1일
                      소정근로시간은 8시간이며, 8시간을 초과하여 근무한 시간은
                      연장근로시간으로 규정됩니다.
                    </span>
                  </div>
                </div>

                {/* --- 휴게 시간 --- */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#9A927C]">휴게 시간</span>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-[#5C5136]">
                      <input
                        type="checkbox"
                        checked={form.noBreak}
                        onChange={(e) => toggleNoBreak(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-[#E3DAC4] text-[#C1502E] focus:ring-[#D89B4A]"
                      />
                      휴게시간 없음
                    </label>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-3">
                    <TimeField
                      spaced={false}
                      disabled={form.noBreak}
                      value={form.breakStartTime}
                      onClick={() => setPickerField("breakStartTime")}
                    />
                    <TimeField
                      spaced={false}
                      disabled={form.noBreak}
                      value={form.breakEndTime}
                      onClick={() => setPickerField("breakEndTime")}
                    />
                  </div>
                </div>

                {/* Lưu ý: input/textarea dùng text-base (16px) để iOS Safari không tự zoom khi focus. */}
                <label className="block text-xs text-[#9A927C]">
                  연장 근무(분)
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={form.overtimeMinutes}
                    onKeyDown={(e) => {
                      if (
                        !/[0-9]/.test(e.key) &&
                        ![
                          "Backspace",
                          "Delete",
                          "ArrowLeft",
                          "ArrowRight",
                          "Tab",
                        ].includes(e.key)
                      ) {
                        e.preventDefault();
                      }
                    }}
                    onChange={(e) =>
                      updateForm(
                        "overtimeMinutes",
                        sanitizeDigits(e.target.value),
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-[#E3DAC4] bg-white px-3 py-2 text-base text-[#1F2A44] focus:outline-none focus:ring-2 focus:ring-[#D89B4A]"
                  />
                </label>

                <label className="block text-xs text-[#9A927C]">
                  메모
                  <textarea
                    rows={2}
                    placeholder="특이사항이 있다면 적어주세요"
                    value={form.note}
                    onChange={(e) => updateForm("note", e.target.value)}
                    className="mt-1 w-full resize-none rounded-xl border border-[#E3DAC4] bg-white px-3 py-2 text-base text-[#1F2A44] focus:outline-none focus:ring-2 focus:ring-[#D89B4A]"
                  />
                </label>

                {formError && (
                  <p className="flex items-start gap-1.5 rounded-xl bg-[#FBEAE3] px-3 py-2 text-xs text-[#A24A2C]">
                    <Icon.alert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{formError}</span>
                  </p>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={cancelForm}
                    className="rounded-xl px-4 py-2 text-xs font-medium text-[#9A927C] hover:text-[#3C4557]"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {!isSaving &&
                      (isEditing ? (
                        <Icon.edit className="h-3.5 w-3.5" />
                      ) : (
                        <Icon.check className="h-3.5 w-3.5" />
                      ))}
                    {isSaving
                      ? isEditing
                        ? "수정 중..."
                        : "저장 중..."
                      : isEditing
                        ? "수정"
                        : "저장"}
                  </button>
                </div>
              </form>
            )}

            {savedMessage && !showForm && (
              <p className="mt-4 flex items-center gap-1.5 rounded-xl border border-[#BFE0D6] bg-[#E7F0EC] px-3 py-2 text-xs font-medium text-[#4E7C6E]">
                <Icon.check className="h-3.5 w-3.5" />
                {savedMessage}
              </p>
            )}
          </div>
        </>
      )}

      {/* --- 출근/퇴근/휴게 시간 선택기 --- */}
      <TimePicker
        open={pickerField !== null}
        value={pickerField ? form[pickerField] : undefined}
        onConfirm={(v) => {
          updateForm(pickerField, v);
          setPickerField(null);
        }}
        onCancel={() => setPickerField(null)}
      />
    </main>
  );
}
