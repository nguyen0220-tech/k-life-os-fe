// api/analyticsApi.js
//
import { client } from "./apolloApi.js";
import { INCOME_ANALYTICS_QUERY } from "../graphql-queries/analyticsQueries";

// Backend trả changeRate dạng phần trăm đã nhân 100 (12.25 = +12.25%).
// normalize chia 100 để FE làm việc với tỉ lệ (0.1225).
const CHANGE_RATE_IS_PERCENT = true;

// BigDecimal có thể về dạng số hoặc chuỗi (kể cả có ký hiệu %) -> ép về number.
// Không parse được thì trả null thay vì NaN.
const num = (v) => {
  if (v == null) return null;
  const n =
    typeof v === "string" ? Number(v.replace("%", "").trim()) : Number(v);
  return Number.isNaN(n) ? null : n;
};

function normalizeIncomeAnalytics(raw) {
  return {
    currency: raw.currency,
    summary: {
      totalIncome: num(raw.summary?.totalIncome),
      averageMonthlyIncome: num(raw.summary?.averageMonthlyIncome),
      bestMonth: raw.summary?.bestMonth ?? null,
    },
    months: (raw.months ?? []).map((m) => {
      const rate = num(m.changeRate);
      return {
        yearMonth: m.yearMonth,
        totalIncome: num(m.totalIncome),
        totalWorkMinutes: m.totalWorkMinutes,
        changeRate: rate != null && CHANGE_RATE_IS_PERCENT ? rate / 100 : rate,
        isEstimated: m.isEstimated,
        workplaces: (m.workplaces ?? []).map((w) => ({
          workplaceId: String(w.workplaceId),
          workplaceName: w.workplaceName,
          income: num(w.income),
          workMinutes: w.workMinutes,
        })),
      };
    }),
  };
}

// Định dạng tháng gửi lên backend. Hiện giả định "YYYY-MM" (vd "2026-06").
const formatMonth = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/**
 * Khoảng `months` tháng gần nhất, tính cả tháng hiện tại.
 * @returns {{ from: string, to: string }}
 */
export function getMonthRange(months) {
  const end = new Date();
  end.setDate(1);
  const start = new Date(end);
  start.setMonth(start.getMonth() - (months - 1));
  return { from: formatMonth(start), to: formatMonth(end) };
}

/**
 * @param {{ from: string, to: string }} params  tháng bắt đầu / kết thúc ("YYYY-MM")
 * @returns {Promise<{
 *   currency: string,
 *   summary: { totalIncome: number|null, averageMonthlyIncome: number|null, bestMonth: string | null },
 *   months: Array<{
 *     yearMonth: string,
 *     totalIncome: number|null,
 *     totalWorkMinutes: number,
 *     changeRate: number | null,   // tỉ lệ so với tháng trước (0.12 = +12%), đã chia 100 từ BE
 *     isEstimated: boolean,
 *     workplaces: Array<{ workplaceId: string, workplaceName: string, income: number|null, workMinutes: number }>
 *   }>
 * }>}
 */
export async function fetchIncomeAnalytics({ from, to }) {
  // network-only: số liệu thay đổi mỗi khi thêm/sửa/xóa ca làm,
  // không nên lấy từ cache của Apollo.
  const { data } = await client.query({
    query: INCOME_ANALYTICS_QUERY,
    variables: { from, to },
    fetchPolicy: "network-only",
  });

  if (!data?.incomeAnalytics) {
    throw new Error("incomeAnalytics: server không trả dữ liệu");
  }
  return normalizeIncomeAnalytics(data.incomeAnalytics);
}
