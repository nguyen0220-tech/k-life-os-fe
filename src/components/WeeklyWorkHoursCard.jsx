import React from "react";
import { Link } from "react-router-dom";

/**
 * WeeklyWorkHoursCard.jsx
 * -----------------------------------------------------------------------
 * Hiển thị thời gian làm thêm trong tuần của du học sinh dưới dạng
 * biểu đồ vòng (ring gauge) + thanh thông tin.
 *
 * Props:
 *   data      : { allowedWorkMinutes, totalWorkMinutes, timeStatus } | null
 *   isLoading : boolean
 *
 * BE trả về đơn vị PHÚT -> component tự đổi sang GIỜ để hiển thị.
 * Màu theo mức sử dụng:
 *   < 80%        : xanh ngọc  (an toàn)
 *   80% – 100%   : cam        (sắp chạm giới hạn)
 *   > 100%       : đỏ         (vượt giới hạn)
 *
 * Các trạng thái hiển thị:
 *   1. isLoading                      -> "불러오는 중..."
 *   2. data == null                   -> "근무 시간 정보가 없습니다."
 *   3. allowedWorkMinutes == null     -> (MỚI) chưa đủ thông tin để tính giờ
 *                                        được phép: vẫn hiện số giờ đã làm +
 *                                        yêu cầu nhập thêm thông tin
 *                                        (link tới PROFILE_SETTING_PATH)
 *   4. còn lại                        -> ring gauge như cũ
 * -----------------------------------------------------------------------
 */

const COLOR_OK = "#6E9C8F";
const COLOR_WARN = "#D89B4A";
const COLOR_OVER = "#C1502E";
const COLOR_TRACK = "#EFE8D5";

// Trang để người dùng bổ sung visa / TOPIK / GPA
const PROFILE_SETTING_PATH = "/profile-setting";

// ---------- Helpers ----------
/** 750 phút -> "12시간 30분" | 720 -> "12시간" | 45 -> "45분" */
function formatDuration(minutes) {
  if (minutes == null) return "—";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}분`;
  if (m === 0) return `${h}시간`;
  return `${h}시간 ${m}분`;
}

/** 750 phút -> "12.5" (dùng cho số lớn ở giữa vòng tròn) */
function toHoursText(minutes) {
  if (minutes == null) return "—";
  const hours = minutes / 60;
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

function getTone(ratio) {
  if (ratio > 1) return { color: COLOR_OVER, label: "초과" };
  if (ratio >= 0.8) return { color: COLOR_WARN, label: "주의" };
  return { color: COLOR_OK, label: "여유" };
}

// ---------- Ring gauge (SVG thuần, không cần thư viện) ----------
function Ring({ ratio, color, centerTop, centerBottom }) {
  const size = 148;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(Math.max(ratio, 0), 1);

  return (
    <div className="relative mx-auto h-[148px] w-[148px]">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={`주간 근무 ${Math.round(ratio * 100)}%`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={COLOR_TRACK}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-3xl leading-none text-[#1F2A44]">
          {centerTop}
        </span>
        <span className="mt-1 text-[11px] text-[#9A927C]">{centerBottom}</span>
      </div>
    </div>
  );
}

// ---------- Trạng thái: chưa đủ thông tin để tính giờ được phép ----------
function MissingInfoBody({ worked }) {
  return (
    <>
      {/* Vòng tròn rỗng + số giờ đã làm ở giữa (không có % vì thiếu mẫu số) */}
      <Ring
        ratio={0}
        color={COLOR_TRACK}
        centerTop={toHoursText(worked ?? 0)}
        centerBottom="시간 근무"
      />

      <dl className="mt-5 space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <dt className="flex items-center gap-2 text-[#3C4557]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: COLOR_OK }}
            />
            근무한 시간
          </dt>
          <dd className="font-serif text-[#1F2A44]">
            {formatDuration(worked ?? 0)}
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="flex items-center gap-2 text-[#3C4557]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: COLOR_TRACK }}
            />
            주간 허용 시간 (주말 제외)
          </dt>
          <dd className="font-serif text-[#9A927C]">—</dd>
        </div>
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

export default function WeeklyWorkHoursCard({ data, isLoading }) {
  const allowed = data?.allowedWorkMinutes ?? null;
  const worked = data?.totalWorkMinutes ?? null;
  const message = data?.timeStatus?.trim();

  // Có object data nhưng BE chưa xác định được giờ được phép (visa/TOPIK/GPA...)
  const isMissingInfo = data != null && allowed === null;

  const hasData = allowed !== null && worked !== null;
  // allowed = 0 (chưa được phép làm thêm) -> tránh chia cho 0
  const ratio = hasData
    ? allowed > 0
      ? worked / allowed
      : worked > 0
        ? 2
        : 0
    : 0;
  const tone = getTone(ratio);

  const remaining = hasData ? Math.max(allowed - worked, 0) : null;
  const over = hasData ? Math.max(worked - allowed, 0) : 0;

  return (
    <div className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h4 className="text-xs font-semibold tracking-wider text-[#9A927C]">
          이번 주 근무 시간
        </h4>
        {!isLoading && hasData && (
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
            style={{ backgroundColor: tone.color }}
          >
            {tone.label}
          </span>
        )}
        {!isLoading && isMissingInfo && (
          <span className="rounded-full bg-[#FBEAE3] px-2 py-0.5 text-[10px] font-medium text-[#A24A2C]">
            정보 필요
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="grid h-[148px] place-items-center text-sm text-[#9A927C]">
          불러오는 중...
        </div>
      ) : isMissingInfo ? (
        <MissingInfoBody worked={worked} />
      ) : !hasData ? (
        <div className="rounded-xl border border-dashed border-[#E3DAC4] px-4 py-6 text-center text-sm text-[#9A927C]">
          근무 시간 정보가 없습니다.
        </div>
      ) : (
        <>
          <Ring
            ratio={ratio}
            color={tone.color}
            centerTop={`${Math.round(ratio * 100)}%`}
            centerBottom={`${toHoursText(worked)} / ${toHoursText(allowed)}시간`}
          />

          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-[#3C4557]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: tone.color }}
                />
                근무한 시간
              </dt>
              <dd className="font-serif text-[#1F2A44]">
                {formatDuration(worked)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-[#3C4557]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: COLOR_TRACK }}
                />
                주간 허용 시간 (주말 제외)
              </dt>
              <dd className="font-serif text-[#1F2A44]">
                {formatDuration(allowed)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-[#E3DAC4] pt-2">
              <dt className="text-[#3C4557]">
                {over > 0 ? "초과 시간" : "남은 시간"}
              </dt>
              <dd
                className="font-serif"
                style={{ color: over > 0 ? COLOR_OVER : "#1F2A44" }}
              >
                {formatDuration(over > 0 ? over : remaining)}
              </dd>
            </div>
          </dl>

          {message && (
            <p
              className="mt-4 rounded-xl px-3 py-2 text-xs leading-relaxed"
              style={{
                backgroundColor: `${tone.color}1A`, // ~10% opacity
                color: tone.color,
              }}
            >
              {message}
            </p>
          )}
        </>
      )}
    </div>
  );
}
