import React from "react";
import { Link } from "react-router-dom";

// Trang để người dùng bổ sung visa / TOPIK / GPA
const PROFILE_SETTING_PATH = "/profile-setting";

/**
 * WeeklyWorkHoursCard.jsx
 * -----------------------------------------------------------------------
 * Vòng tròn giờ làm thêm trong tuần: hoàn thành + dự kiến so với giờ được phép.
 *
 * Props:
 *   summary   : { allowedWorkMinutes, completedWorkMinutes, plannedWorkMinutes } | null
 *               (week.workSummary, đơn vị PHÚT)
 *   isLoading : boolean
 *
 * Mức sử dụng = (completed + planned) / allowed
 *   < 80%        : 여유 (xanh)
 *   80% – 100%   : 주의 (cam)
 *   > 100%       : 초과 (đỏ)
 * -----------------------------------------------------------------------
 */

const COLOR_TRACK = "#EFE8D5";

const TONES = {
  ok: {
    label: "여유",
    badgeBg: "#DDEBE5",
    badgeText: "#4E7C6E",
    done: "#1F2A44",
    planned: "#AAC7BE",
  },
  warn: {
    label: "주의",
    badgeBg: "#F8EBD3",
    badgeText: "#9A6A1E",
    done: "#1F2A44",
    planned: "#E8C38A",
  },
  over: {
    label: "초과",
    badgeBg: "#FBEAE3",
    badgeText: "#A24A2C",
    done: "#A24A2C",
    planned: "#E3A793",
  },
};

// ---------- Helpers ----------
/** 750 -> "12시간 30분" | 720 -> "12시간" | 45 -> "45분" */
export function formatDuration(minutes) {
  if (minutes == null) return "—";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}분`;
  if (m === 0) return `${h}시간`;
  return `${h}시간 ${m}분`;
}

/** 750 -> "12.5" | 720 -> "12" */
function toHoursText(minutes) {
  const hours = (minutes ?? 0) / 60;
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

function getToneKey(ratio) {
  if (ratio > 1) return "over";
  if (ratio >= 0.8) return "warn";
  return "ok";
}

// ---------- Donut (SVG thuần) ----------
function Donut({ completed, planned, base, tone, centerTop, centerBottom }) {
  const size = 190;
  const stroke = 26;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  const completedLen = base > 0 ? (completed / base) * c : 0;
  const plannedLen = base > 0 ? (planned / base) * c : 0;

  return (
    <div className="relative mx-auto h-[190px] w-[190px]">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={`완료 ${toHoursText(completed)}시간, 예정 ${toHoursText(planned)}시간`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={COLOR_TRACK}
          strokeWidth={stroke}
        />
        {/* Phần dự kiến: bắt đầu ngay sau phần hoàn thành */}
        {plannedLen > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={tone.planned}
            strokeWidth={stroke}
            strokeDasharray={`${plannedLen} ${c - plannedLen}`}
            strokeDashoffset={-completedLen}
            className="transition-[stroke-dasharray,stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
          />
        )}
        {/* Phần hoàn thành */}
        {completedLen > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={tone.done}
            strokeWidth={stroke}
            strokeDasharray={`${completedLen} ${c - completedLen}`}
            className="transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none"
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-3xl font-semibold leading-none text-[#1F2A44]">
          {centerTop}
        </span>
        <span className="mt-1.5 text-[11px] text-[#6B6450]">
          {centerBottom}
        </span>
      </div>
    </div>
  );
}

function LegendRow({ color, label, value, valueColor }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="flex items-center gap-2 text-[#3C4557]">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        {label}
      </dt>
      <dd
        className="font-semibold text-[#1F2A44]"
        style={valueColor ? { color: valueColor } : undefined}
      >
        {value}
      </dd>
    </div>
  );
}

// ---------- Trạng thái: chưa đủ thông tin để tính giờ được phép ----------
function MissingInfoBody({ worked }) {
  return (
    <>
      {/* Vòng tròn rỗng + số giờ đã làm ở giữa (không có mẫu số) */}
      <Donut
        completed={0}
        planned={0}
        base={0}
        tone={TONES.ok}
        centerTop={`${toHoursText(worked)}h`}
        centerBottom="근무 완료"
      />

      <dl className="mt-5 space-y-2.5 text-sm">
        <LegendRow
          color={TONES.ok.done}
          label="근무한 시간"
          value={formatDuration(worked)}
        />
        <LegendRow
          color={COLOR_TRACK}
          label="주간 허용 시간"
          value="—"
          valueColor="#9A927C"
        />
      </dl>

      <div className="mt-4 rounded-xl border border-[#E9C1B2] bg-[#FBEAE3] px-4 py-3">
        <p className="text-xs leading-relaxed text-[#A24A2C]">
          허용 근무시간을 확인할 수 없습니다. 비자, TOPIK 등급, 평점(GPA) 등
          정보를 모두 입력해 주세요.
        </p>
        <Link
          to={PROFILE_SETTING_PATH}
          className="mt-2 inline-block rounded-full bg-[#1F2A44] px-3 py-1.5 text-xs font-medium text-[#F7F3EA] hover:bg-[#2C3A5C]"
        >
          정보 입력하러 가기
        </Link>
      </div>
    </>
  );
}

// =========================================================================

export default function WeeklyWorkHoursCard({ summary, isLoading }) {
  // summary null hoặc allowedWorkMinutes null: BE chưa xác định được giờ được phép
  const allowedRaw = summary?.allowedWorkMinutes ?? null;
  const isMissingInfo = allowedRaw === null;
  const allowed = allowedRaw ?? 0;
  const completed = summary?.completedWorkMinutes ?? 0;
  const planned = summary?.plannedWorkMinutes ?? 0;

  const used = completed + planned;
  // allowed = 0 (chưa được phép làm thêm) -> tránh chia cho 0
  const ratio = allowed > 0 ? used / allowed : used > 0 ? 2 : 0;
  const tone = TONES[getToneKey(ratio)];

  const remaining = allowed - used;
  const isOver = remaining < 0;

  // Vòng tròn đầy khi vượt giờ; nếu không thì thang = giờ được phép
  const base = Math.max(allowed, used);

  return (
    <div className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h4 className="text-xs font-semibold text-[#6B6450]">
          이번 주 근무 시간
        </h4>
        {!isLoading && !isMissingInfo && (
          <span
            className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
            style={{ backgroundColor: tone.badgeBg, color: tone.badgeText }}
          >
            {tone.label}
          </span>
        )}
        {!isLoading && isMissingInfo && (
          <span className="rounded-full bg-[#FBEAE3] px-2.5 py-0.5 text-[10px] font-medium text-[#A24A2C]">
            정보 필요
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="grid h-[190px] place-items-center text-sm text-[#9A927C]">
          불러오는 중...
        </div>
      ) : isMissingInfo ? (
        <MissingInfoBody worked={completed} />
      ) : (
        <>
          <Donut
            completed={completed}
            planned={planned}
            base={base}
            tone={tone}
            centerTop={`${toHoursText(used)} / ${toHoursText(allowed)}h`}
            centerBottom="완료 + 예정"
          />

          <dl className="mt-5 space-y-2.5 text-sm">
            <LegendRow
              color={tone.done}
              label="완료"
              value={formatDuration(completed)}
            />
            <LegendRow
              color={tone.planned}
              label="예정"
              value={formatDuration(planned)}
            />
            <div className="border-t border-[#E3DAC4] pt-2.5">
              <LegendRow
                color="transparent"
                label={isOver ? "초과 시간" : "남은 시간"}
                value={formatDuration(Math.abs(remaining))}
                valueColor={isOver ? "#A24A2C" : undefined}
              />
            </div>
          </dl>

          <p className="mt-3 text-[11px] leading-relaxed text-[#9A927C]">
            허용 시간은 프로필(비자·TOPIK·학년)로 자동 계산됩니다.
          </p>
        </>
      )}
    </div>
  );
}
