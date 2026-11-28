// pages/AnalyticsPage.jsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon } from "../components/icons";
import AnimatedNumber from "../components/AnimatedNumber";
import { fetchIncomeAnalytics, getMonthRange } from "../api/analyticsApi";

/**
 * AnalyticsPage — phân tích thu nhập theo tháng.
 * Route: <Route path="/analytics" element={<AnalyticsPage />} /> (bên trong AppShell).
 * Chỉ render phần nội dung (<main>), AppShell lo navbar + sidebar.
 *
 * Dữ liệu: fetchIncomeAnalytics({ from, to }) -> query GraphQL `incomeAnalytics`.
 * - Đổi khoảng thời gian (3/6/12 tháng) -> gọi lại API.
 * - Lọc theo nơi làm việc -> xử lý ở client trên dữ liệu đã tải (API không có tham số này).
 * - changeRate (sau normalize ở analyticsApi) là TỈ LỆ: 0.12 = +12%.
 * Biểu đồ vẽ bằng SVG thuần, không cần thư viện.
 * Các con số KPI / tổng tháng / tỉ lệ thay đổi dùng <AnimatedNumber> (số chạy từ 0 lên).
 */

const RANGES = [3, 6, 9, 12];
// Màu gắn theo workplaceId (vị trí trong danh sách nơi làm), không đổi khi lọc.
const COLORS = ["#1F2A44", "#6E9C8F", "#C1502E", "#C9A24B", "#7A6FB0"];
const UP_COLOR = "#2F7D6B";
const DOWN_COLOR = "#C1502E";
const MAX_RATE_PERCENT = 999; // trên mức này hiển thị ">+999%"

// ---------------------------------------------------------------------------
// Helpers định dạng
// ---------------------------------------------------------------------------
const hoursOf = (minutes) => minutes / 60;
const monthShort = (ym) => `${ym.slice(2, 4)}.${ym.slice(5, 7)}`;
const monthLong = (ym) => `${ym.slice(0, 4)}년 ${Number(ym.slice(5, 7))}월`;

/** rate là tỉ lệ (0.12 = +12%). Giới hạn hiển thị để số quá lớn không làm vỡ giao diện. */
function formatRate(rate) {
  const pct = rate * 100;
  if (pct > MAX_RATE_PERCENT) return `>+${MAX_RATE_PERCENT}%`;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

/**
 * Định dạng tiền theo `currency` của API.
 * - KRW (hoặc "₩"/"won"): ₩1,234,000 ; nhãn ngắn dùng đơn vị 만 (10.000 won)
 * - USD (hoặc "$"): $1,234 ; nhãn ngắn kiểu $1.2k
 * - Mã khác: dùng chính chuỗi đó làm tiền tố
 */
function makeMoney(currency) {
  const c = String(currency ?? "").trim();
  if (!c || /^(krw|₩|won)$/i.test(c)) {
    return {
      full: (v) => `₩${Math.round(v ?? 0).toLocaleString("ko-KR")}`,
      short: (v) => `${Math.round((v ?? 0) / 10000).toLocaleString("ko-KR")}만`,
    };
  }
  const symbol = /^(usd|\$)$/i.test(c) ? "$" : c;
  const prefix = symbol.length > 1 ? `${symbol} ` : symbol;
  return {
    full: (v) =>
      `${prefix}${Number(v ?? 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`,
    short: (v) =>
      Math.abs(v ?? 0) >= 1000
        ? `${prefix}${(v / 1000).toFixed(1).replace(/\.0$/, "")}k`
        : `${prefix}${Math.round(v ?? 0)}`,
  };
}

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return m * p;
}

function incomeOf(month, workplaceId) {
  return (
    month.workplaces.find((w) => w.workplaceId === workplaceId)?.income ?? 0
  );
}

/**
 * Lọc dữ liệu theo một nơi làm việc và tính lại tổng, changeRate, summary.
 * Tháng đầu tiên của khoảng có changeRate = null vì không có tháng trước để so.
 */
function applyWorkplaceFilter(raw, workplaceId) {
  if (!raw || !workplaceId) return raw;

  const months = [];
  raw.months.forEach((m, i) => {
    const workplaces = m.workplaces.filter(
      (w) => w.workplaceId === workplaceId,
    );
    const totalIncome = workplaces.reduce((s, w) => s + (w.income ?? 0), 0);
    const totalWorkMinutes = workplaces.reduce(
      (s, w) => s + (w.workMinutes ?? 0),
      0,
    );
    const prev = months[i - 1];
    months.push({
      ...m,
      workplaces,
      totalIncome,
      totalWorkMinutes,
      changeRate:
        prev && prev.totalIncome > 0
          ? totalIncome / prev.totalIncome - 1
          : null,
    });
  });

  const totalIncome = months.reduce((s, m) => s + m.totalIncome, 0);
  const best = months.reduce(
    (b, m) => (m.totalIncome > (b?.totalIncome ?? 0) ? m : b),
    null,
  );

  return {
    ...raw,
    months,
    summary: {
      totalIncome,
      averageMonthlyIncome: months.length ? totalIncome / months.length : 0,
      bestMonth: best ? best.yearMonth : null,
    },
  };
}

// ---------------------------------------------------------------------------
// Biểu đồ cột chồng: thu nhập mỗi tháng, chia theo nơi làm
// ---------------------------------------------------------------------------
function IncomeStackedChart({ months, series, colorOf, money }) {
  const W = 640;
  const H = 260;
  const L = 48;
  const R = 8;
  const T = 22;
  const B = 28;
  const plotW = W - L - R;
  const plotH = H - T - B;

  const maxTotal = Math.max(...months.map((m) => m.totalIncome ?? 0), 0);
  const yMax = niceMax(maxTotal);
  const ticks = [0, 1, 2, 3, 4].map((i) => (yMax / 4) * i);
  const y = (v) => T + plotH - (v / yMax) * plotH;
  const slot = plotW / months.length;
  const barW = Math.min(slot * 0.6, 44);

  const summary = months
    .map((m) => `${monthShort(m.yearMonth)} ${money.short(m.totalIncome)}`)
    .join(", ");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`월별 수입 막대 그래프: ${summary}`}
    >
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={L}
            x2={W - R}
            y1={y(t)}
            y2={y(t)}
            stroke="#E3DAC4"
            strokeWidth="1"
          />
          <text
            x={L - 6}
            y={y(t) + 4}
            textAnchor="end"
            fontSize="11"
            fill="#9A927C"
          >
            {money.short(t)}
          </text>
        </g>
      ))}

      {months.map((m, i) => {
        const x = L + slot * i + (slot - barW) / 2;
        let acc = 0;
        return (
          <g key={m.yearMonth} opacity={m.isEstimated ? 0.65 : 1}>
            {series.map((s) => {
              const inc = incomeOf(m, s.id);
              if (inc <= 0) return null;
              const yTop = y(acc + inc);
              const h = (inc / yMax) * plotH;
              acc += inc;
              return (
                <rect
                  key={s.id}
                  x={x}
                  y={yTop}
                  width={barW}
                  height={h}
                  rx="2"
                  fill={colorOf(s.id)}
                  stroke={m.isEstimated ? colorOf(s.id) : "#FDFBF6"}
                  strokeWidth={m.isEstimated ? 1.5 : 1}
                  strokeDasharray={m.isEstimated ? "4 3" : undefined}
                >
                  <title>{`${monthLong(m.yearMonth)}${m.isEstimated ? " (예상)" : ""} · ${s.name}: ${money.full(inc)}`}</title>
                </rect>
              );
            })}
            {months.length <= 6 && m.totalIncome > 0 && (
              <text
                x={x + barW / 2}
                y={y(m.totalIncome) - 6}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#3C4557"
              >
                {money.short(m.totalIncome)}
              </text>
            )}
            <text
              x={x + barW / 2}
              y={H - 8}
              textAnchor="middle"
              fontSize="11"
              fill="#9A927C"
            >
              {monthShort(m.yearMonth)}
              {m.isEstimated ? "*" : ""}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Biểu đồ đường: giờ làm mỗi tháng
// ---------------------------------------------------------------------------
function HoursChart({ months }) {
  const W = 640;
  const H = 150;
  const L = 48;
  const R = 14;
  const T = 20;
  const B = 26;
  const plotW = W - L - R;
  const plotH = H - T - B;

  const hours = months.map((m) => hoursOf(m.totalWorkMinutes ?? 0));
  const yMax = niceMax(Math.max(...hours, 0));
  const y = (v) => T + plotH - (v / yMax) * plotH;
  const x = (i) =>
    months.length === 1 ? L + plotW / 2 : L + (plotW * i) / (months.length - 1);
  const points = hours.map((h, i) => `${x(i)},${y(h)}`).join(" ");
  const summary = months
    .map((m, i) => `${monthShort(m.yearMonth)} ${Math.round(hours[i])}시간`)
    .join(", ");

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`월별 근무 시간 꺾은선 그래프: ${summary}`}
    >
      {[0, yMax / 2, yMax].map((t) => (
        <g key={t}>
          <line
            x1={L}
            x2={W - R}
            y1={y(t)}
            y2={y(t)}
            stroke="#E3DAC4"
            strokeWidth="1"
          />
          <text
            x={L - 6}
            y={y(t) + 4}
            textAnchor="end"
            fontSize="11"
            fill="#9A927C"
          >
            {Math.round(t)}h
          </text>
        </g>
      ))}

      <polyline
        points={points}
        fill="none"
        stroke="#6E9C8F"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {months.map((m, i) => (
        <g key={m.yearMonth}>
          <circle
            cx={x(i)}
            cy={y(hours[i])}
            r="3.5"
            fill="#6E9C8F"
            stroke="#FDFBF6"
            strokeWidth="1.5"
          >
            <title>{`${monthLong(m.yearMonth)}${m.isEstimated ? " (예상)" : ""}: ${Math.round(hours[i])}시간`}</title>
          </circle>
          {months.length <= 6 && (
            <text
              x={x(i)}
              y={y(hours[i]) - 9}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#3C4557"
            >
              {Math.round(hours[i])}h
            </text>
          )}
          <text
            x={x(i)}
            y={H - 7}
            textAnchor="middle"
            fontSize="11"
            fill="#9A927C"
          >
            {monthShort(m.yearMonth)}
            {m.isEstimated ? "*" : ""}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Mức thay đổi so với tháng trước
// ---------------------------------------------------------------------------
function ChangeBadge({ rate, estimated }) {
  if (rate == null) {
    return <span className="text-xs text-[#9A927C]">—</span>;
  }
  const up = rate >= 0;
  const Trend = up ? Icon.trendUp : Icon.trendDown;
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-semibold"
      style={{ color: up ? UP_COLOR : DOWN_COLOR }}
    >
      <Trend className="h-3.5 w-3.5" aria-hidden="true" />
      <AnimatedNumber value={rate} format={formatRate} />
      {estimated && (
        <span className="ml-1 font-normal text-[#9A927C]">예상</span>
      )}
    </span>
  );
}

const cardClass = "rounded-2xl border border-[#E3DAC4] bg-white/70 p-5";

function CardLabel({ icon: IconCmp, children }) {
  return (
    <p className="flex items-center gap-1.5 text-xs text-[#9A927C]">
      <IconCmp className="h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

function SectionTitle({ icon: IconCmp, children, className = "" }) {
  return (
    <h2
      className={`flex items-center gap-2 text-sm font-semibold text-[#1F2A44] ${className}`}
    >
      <IconCmp className="h-4 w-4 shrink-0 text-[#6E9C8F]" aria-hidden="true" />
      {children}
    </h2>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function AnalyticsPage() {
  const [monthsCount, setMonthsCount] = useState(6);
  const [selectedWorkplaceId, setSelectedWorkplaceId] = useState(""); // "" = tất cả
  const [rawData, setRawData] = useState(null); // dữ liệu nguyên bản từ API
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const requestId = useRef(0); // bỏ qua kết quả của request cũ khi đổi kỳ hạn nhanh

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const { from, to } = getMonthRange(monthsCount);
      const result = await fetchIncomeAnalytics({ from, to });
      if (id === requestId.current) setRawData(result);
    } catch (err) {
      if (id === requestId.current) {
        setError(err.message ?? "분석 데이터를 불러오지 못했습니다");
      }
    } finally {
      if (id === requestId.current) setIsLoading(false);
    }
  }, [monthsCount]);

  useEffect(() => {
    load();
    // Rời trang / đổi kỳ hạn: vô hiệu hóa request đang chạy
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  // Danh sách nơi làm việc xuất hiện trong khoảng thời gian đang xem
  const options = useMemo(() => {
    const seen = new Map();
    rawData?.months.forEach((m) =>
      m.workplaces.forEach((w) => seen.set(w.workplaceId, w.workplaceName)),
    );
    return Array.from(seen, ([id, name]) => ({ id, name })).sort((a, b) =>
      a.id.localeCompare(b.id, undefined, { numeric: true }),
    );
  }, [rawData]);

  // Nếu nơi làm đang chọn không còn trong khoảng mới -> quay về "tất cả"
  const workplaceId = options.some((o) => o.id === selectedWorkplaceId)
    ? selectedWorkplaceId
    : "";

  const data = useMemo(
    () => applyWorkplaceFilter(rawData, workplaceId),
    [rawData, workplaceId],
  );
  const money = useMemo(() => makeMoney(data?.currency), [data?.currency]);

  const colorOf = useCallback(
    (id) => {
      const idx = options.findIndex((o) => o.id === id);
      return COLORS[(idx < 0 ? 0 : idx) % COLORS.length];
    },
    [options],
  );

  // Chỉ giữ các nơi làm thực sự có thu nhập trong khoảng đang xem (cho cột + chú giải)
  const series = useMemo(() => {
    const base = workplaceId
      ? options.filter((o) => o.id === workplaceId)
      : options;
    return base.filter((o) => data?.months.some((m) => incomeOf(m, o.id) > 0));
  }, [options, workplaceId, data]);

  const hasData = data?.months.some((m) => m.totalIncome > 0);
  const bestMonthIsEstimated = data?.months.some(
    (m) => m.yearMonth === data.summary.bestMonth && m.isEstimated,
  );

  return (
    <main className="min-w-0 flex-1 space-y-5">
      {/* ---------- Tiêu đề + bộ lọc ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1F2A44] text-[#F7F3EA]"
            aria-hidden="true"
          >
            <Icon.analytics className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-[#1F2A44]">수입 분석</h1>
            <p className="mt-0.5 text-sm text-[#9A927C]">
              월별 수입과 근무 시간을 근무지별로 확인하세요.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex rounded-full border border-[#E3DAC4] bg-white/70 p-0.5"
            role="group"
            aria-label="기간"
          >
            {RANGES.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setMonthsCount(n)}
                aria-pressed={monthsCount === n}
                className={`rounded-full px-3 py-1.5 text-sm transition ${
                  monthsCount === n
                    ? "bg-[#1F2A44] text-[#F7F3EA]"
                    : "text-[#3C4557] hover:bg-[#EFE8D5]"
                }`}
              >
                {n}개월
              </button>
            ))}
          </div>

          <div className="relative">
            <Icon.briefcase
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A927C]"
              aria-hidden="true"
            />
            <select
              value={workplaceId}
              onChange={(e) => setSelectedWorkplaceId(e.target.value)}
              aria-label="근무지"
              className="rounded-full border border-[#E3DAC4] bg-white/70 py-2 pl-9 pr-3 text-sm text-[#3C4557] outline-none hover:bg-white"
            >
              <option value="">전체 근무지</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ---------- Trạng thái: lỗi / đang tải lần đầu ---------- */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 text-sm text-[#C1502E]"
        >
          <Icon.alert className="h-5 w-5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={load}
            className="rounded-full border border-[#E3DAC4] px-3 py-1 text-[#1F2A44] hover:bg-[#EFE8D5]"
          >
            다시 시도
          </button>
        </div>
      )}

      {!data && isLoading && (
        <div
          className={`${cardClass} flex items-center justify-center gap-2 py-16 text-sm text-[#9A927C]`}
        >
          <Icon.spinner className="h-5 w-5 animate-spin" />
          불러오는 중...
        </div>
      )}

      {data && !hasData && (
        <div
          className={`${cardClass} flex flex-col items-center gap-2 py-16 text-sm text-[#9A927C]`}
        >
          <Icon.inbox className="h-8 w-8" />
          표시할 수입 데이터가 없습니다
        </div>
      )}

      {data && hasData && (
        <div
          className={`space-y-5 transition-opacity ${isLoading ? "opacity-60" : "opacity-100"}`}
          aria-busy={isLoading}
        >
          {/* ---------- KPI ---------- */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className={cardClass}>
              <CardLabel icon={Icon.won}>
                총 수입 ({data.months.length}개월)
              </CardLabel>
              <p className="mt-1 text-2xl font-semibold text-[#1F2A44]">
                <AnimatedNumber
                  value={data.summary.totalIncome}
                  format={money.full}
                />
              </p>
            </div>
            <div className={cardClass}>
              <CardLabel icon={Icon.chart}>월 평균 수입</CardLabel>
              <p className="mt-1 text-2xl font-semibold text-[#1F2A44]">
                <AnimatedNumber
                  value={data.summary.averageMonthlyIncome}
                  format={money.full}
                />
              </p>
            </div>
            <div className={cardClass}>
              <CardLabel icon={Icon.trophy}>수입이 가장 높은 달</CardLabel>
              <p className="mt-1 text-2xl font-semibold text-[#1F2A44]">
                {data.summary.bestMonth
                  ? monthLong(data.summary.bestMonth)
                  : "—"}
                {bestMonthIsEstimated && (
                  <span className="ml-1 text-sm font-normal text-[#9A927C]">
                    (예상)
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* ---------- Biểu đồ thu nhập ---------- */}
          <section className={cardClass}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <SectionTitle icon={Icon.chart}>월별 수입</SectionTitle>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#3C4557]">
                {series.map((s) => (
                  <li key={s.id} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: colorOf(s.id) }}
                      aria-hidden="true"
                    />
                    {s.name}
                  </li>
                ))}
              </ul>
            </div>
            <IncomeStackedChart
              months={data.months}
              series={series}
              colorOf={colorOf}
              money={money}
            />
          </section>

          {/* ---------- Tổng mỗi tháng + thay đổi ---------- */}
          <section className={cardClass}>
            <SectionTitle icon={Icon.trendUp} className="mb-3">
              전월 대비
            </SectionTitle>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {data.months.map((m) => (
                <li
                  key={m.yearMonth}
                  className="rounded-xl bg-[#F7F3EA] px-3 py-2"
                >
                  <p className="text-[11px] text-[#9A927C]">
                    {monthLong(m.yearMonth)}
                    {m.isEstimated && " *"}
                  </p>
                  <p className="text-sm font-semibold text-[#1F2A44]">
                    <AnimatedNumber value={m.totalIncome} format={money.full} />
                  </p>
                  <ChangeBadge rate={m.changeRate} estimated={m.isEstimated} />
                </li>
              ))}
            </ul>
            {data.months.some((m) => m.isEstimated) && (
              <p className="mt-2 text-[11px] text-[#9A927C]">
                * 이번 달은 아직 확정되지 않은 예상 금액입니다
              </p>
            )}
          </section>

          {/* ---------- Giờ làm ---------- */}
          <section className={cardClass}>
            <SectionTitle icon={Icon.clock} className="mb-3">
              월별 근무 시간
            </SectionTitle>
            <HoursChart months={data.months} />
          </section>
        </div>
      )}
    </main>
  );
}
