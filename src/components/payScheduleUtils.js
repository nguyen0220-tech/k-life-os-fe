// components/payScheduleUtils.js
/**
 * payDate: ngày lương GẦN NHẤT tính từ hôm nay, dựa vào payDayOfWeek /
 * payDayOfMonth mà BE trả trong target (PayDayTarget union).
 * period: kỳ chấm công hiện tại (tuần/tháng chứa hôm nay), chỉ để hiển thị.
 *
 *  - DAILY   : không có payDate/period — trả về null, UI hiển thị "일급" riêng.
 *  - WEEKLY  : payDate = ngày gần nhất (hôm nay .. +6 ngày) trùng payDayOfWeek.
 *  - MONTHLY : payDayOfMonth luôn có giá trị (Int!, không còn isEndOfMonthPay
 *              trong schema) → nếu ngày đó trong tháng này đã qua thì lấy
 *              ngày đó của tháng sau.
 *
 * ⚠️ Đây là suy luận từ dữ liệu client-side, cần đối chiếu với chính sách
 * trả lương thực tế của BE nếu có sai khác.
 */

const DOW_INDEX = {
  SUNDAY: 0,
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
};

function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function startOfWeekMonday(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

/**
 * @param {"DAILY"|"WEEKLY"|"MONTHLY"} payCycle
 * @param {object} target - WorkingContractOverview.target (PayDayDaily/PayDayWeekly/PayDayMonthly)
 * @param {Date} [referenceDate] - 테스트용. 기본값은 오늘.
 * @returns {{payDate: string|null, periodStart: string|null, periodEnd: string|null}}
 */
export function computePaySchedule(
  payCycle,
  target,
  referenceDate = new Date(),
) {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  if (payCycle === "DAILY") {
    return { payDate: null, periodStart: null, periodEnd: null };
  }

  if (payCycle === "WEEKLY") {
    const periodStart = startOfWeekMonday(today);
    const periodEnd = addDays(periodStart, 6);
    const targetDow = DOW_INDEX[target?.payDayOfWeek ?? "MONDAY"];
    const offset = (targetDow - today.getDay() + 7) % 7; // 오늘 포함, 최대 6일 뒤
    const payDate = addDays(today, offset);

    return {
      payDate: toISODate(payDate),
      periodStart: toISODate(periodStart),
      periodEnd: toISODate(periodEnd),
    };
  }

  if (payCycle === "MONTHLY") {
    const periodStart = startOfMonth(today);
    const periodEnd = endOfMonth(today);

    const day = target?.payDayOfMonth ?? 10;
    const candidate = new Date(today.getFullYear(), today.getMonth(), day);
    const payDate =
      candidate >= today
        ? candidate
        : new Date(today.getFullYear(), today.getMonth() + 1, day);

    return {
      payDate: toISODate(payDate),
      periodStart: toISODate(periodStart),
      periodEnd: toISODate(periodEnd),
    };
  }

  return { payDate: null, periodStart: null, periodEnd: null };
}
