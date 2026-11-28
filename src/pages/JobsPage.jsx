// pages/JobsPage.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/icons";
import AnimatedNumber from "../components/AnimatedNumber";
import {
  fetchWorkplaces,
  updateWorkingContract,
  deleteWorkingContract,
} from "../api/workingApi";

/**
 * JobsPage.jsx
 * -----------------------------------------------------------------------
 * "일자리" — 급여 현황 대시보드. 근무지별 이번 달 실수령액(netSalary)과
 * 급여일(payDate, 클라이언트에서 payScheduleUtils로 추정) · 마지막 근무일
 * (thisMonthWorkLastDate)을 통장/명세서(passbook) 느낌으로 보여준다.
 *
 * Page này render qua <Outlet /> của AppShell (layout route) nên KHÔNG
 * bọc AppShell nữa — chỉ trả về nội dung chính.
 *
 * 변경: BE의 workingContracts 쿼리가 더 이상 yearMonth를 받지 않으므로
 * 월 이동 기능을 제거했다. 기준 월은 응답의 thisMonth(서버 기준)를 사용한다.
 * 수정(다이얼로그)/삭제 후에는 fetchWorkplaces()를 다시 호출해 목록을 새로고침한다.
 *
 * Các con số tiền (tổng lương, thực nhận từng nơi làm, số nơi làm) dùng
 * <AnimatedNumber> — số chạy từ 0 lên. Chỉ là hiệu ứng hiển thị, không đổi dữ liệu BE.
 * -----------------------------------------------------------------------
 */

const ACCENTS = [
  // nâu xám
  {
    border: "#8C6B63",
    bg: "#EDE6E3",
    chip: "#DCCFCB",
    chipText: "#6B4A43",
    bar: "#8C6B63",
    amount: "#6B4A43",
  },
  // cam
  {
    border: "#F2A650",
    bg: "#FFEFD9",
    chip: "#FFDDB0",
    chipText: "#B26A12",
    bar: "#F2A650",
    amount: "#C77A10",
  },
  // xanh dương
  {
    border: "#5BB5E8",
    bg: "#E4F4FD",
    chip: "#C4E6F9",
    chipText: "#2B7FB0",
    bar: "#5BB5E8",
    amount: "#2B8CC4",
  },
  // xanh lá
  {
    border: "#6DB86B",
    bg: "#E7F4E4",
    chip: "#CBE8C6",
    chipText: "#3D8A3B",
    bar: "#6DB86B",
    amount: "#3E8E3C",
  },
];

const KRW = new Intl.NumberFormat("ko-KR");

// Định dạng cho <AnimatedNumber> (nhận số đang chạy, trả về chuỗi hiển thị)
const formatTotalWon = (v) => `₩${KRW.format(Math.round(v))}`;
const formatAmountWon = (v) => `${KRW.format(Math.round(v))}원`;

// 백엔드 enum PayCycle { DAILY, WEEKLY, MONTHLY } 과 동일
const PAY_CYCLE = {
  DAILY: "DAILY",
  WEEKLY: "WEEKLY",
  MONTHLY: "MONTHLY",
};

function formatMD(dateStr) {
  const d = new Date(dateStr);
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
}

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

function ddayLabel(n) {
  if (n === null || n === undefined) return "";
  if (n === 0) return "오늘";
  if (n === 1) return "내일";
  return n > 0 ? `${n}일 남았습니다` : `${Math.abs(n)}일 지났습니다`;
}

function toYearMonth(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

// "2026-11" -> "2026년 11월"
function formatYearMonthLabel(yearMonth) {
  const [y, m] = (yearMonth || "").split("-");
  return y && m ? `${y}년 ${Number(m)}월` : (yearMonth ?? "");
}

function CalendarIcon(props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...props}
    >
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3.5v3M16 3.5v3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 근무지 수정용 모달.
 * workingPlace / note만 수정 가능 (contractId는 URL path로만 전달).
 */
function EditWorkplaceModal({ workplace, onClose, onSaved }) {
  const [workingPlace, setWorkingPlace] = useState(workplace.name);
  const [note, setNote] = useState(workplace.note ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!workingPlace.trim()) {
      setError("근무지명을 입력해주세요.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await updateWorkingContract(workplace.id, {
        workingPlace: workingPlace.trim(),
        note: note.trim() || null,
      });
      await onSaved(); // 부모에서 fetchWorkplaces() 재호출
      onClose();
    } catch (err) {
      setError(err.message ?? "수정에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-serif text-lg text-[#1F2A44]">근무지 수정</h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5136]">
              근무지명
            </label>
            <input
              type="text"
              value={workingPlace}
              onChange={(e) => setWorkingPlace(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E3DAC4] px-3 py-2 text-sm text-[#1F2A44] outline-none focus:border-[#9A927C]"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5136]">
              메모
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-xl border border-[#E3DAC4] px-3 py-2 text-sm text-[#1F2A44] outline-none focus:border-[#9A927C]"
            />
          </div>

          {error && <p className="text-xs text-[#A24A2C]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-[#E3DAC4] px-4 py-2 text-sm text-[#3C4557] hover:bg-[#F7F3E8]"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-[#6E9C8F] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
            >
              {isSaving ? "저장 중..." : "저장"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function JobsPage() {
  const [workplaces, setWorkplaces] = useState([]);
  const [jobsCount, setJobsCount] = useState(0);
  // 서버가 내려주는 기준 월 ("YYYY-MM"). 없으면 클라이언트 현재 월로 대체.
  const [thisMonth, setThisMonth] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // 수정 모달에 띄울 대상 근무지 (null이면 모달 닫힘)
  const [editingWorkplace, setEditingWorkplace] = useState(null);
  // 삭제 진행 중인 id (버튼 비활성화용)
  const [deletingId, setDeletingId] = useState(null);

  const applyOverview = useCallback((overview) => {
    setWorkplaces(overview.workplaces);
    setJobsCount(overview.jobs);
    setThisMonth(overview.thisMonth ?? null);
  }, []);

  const loadWorkplaces = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const overview = await fetchWorkplaces();
      applyOverview(overview);
    } catch (e) {
      setError(e.message ?? "불러오지 못했습니다");
    } finally {
      setIsLoading(false);
    }
  }, [applyOverview]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const overview = await fetchWorkplaces();
        if (cancelled) return;
        applyOverview(overview);
      } catch (e) {
        if (!cancelled) setError(e.message ?? "불러오지 못했습니다");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyOverview]);

  const totalPay = useMemo(
    () => workplaces.reduce((sum, w) => sum + (w.amount || 0), 0),
    [workplaces],
  );

  const periodLabel = useMemo(
    () => formatYearMonthLabel(thisMonth || toYearMonth(new Date())),
    [thisMonth],
  );

  const handleDelete = useCallback(
    async (workplace) => {
      if (!confirm(`"${workplace.name}"을(를) 삭제하시겠습니까?`)) return;
      setDeletingId(workplace.id);
      try {
        await deleteWorkingContract(workplace.id);
        await loadWorkplaces(); // 삭제 후 목록 새로고침
      } catch (e) {
        alert(e.message ?? "삭제에 실패했습니다.");
      } finally {
        setDeletingId(null);
      }
    },
    [loadWorkplaces],
  );

  const handleSaved = useCallback(() => loadWorkplaces(), [loadWorkplaces]);

  return (
    <>
      <main className="min-w-0 flex-1">
        {/* --- 총 급여 요약 카드 --- */}
        <div className="overflow-hidden rounded-3xl border border-[#EFE8D5] bg-white px-5 pb-4 pt-5 shadow-sm">
          <p className="text-base font-semibold text-[#1F2A44]">총 급여</p>
          <p className="mt-1 font-mono text-4xl font-bold tracking-tight text-[#3F6B52]">
            <AnimatedNumber value={totalPay} format={formatTotalWon} />
          </p>

          <div className="mt-4 grid grid-cols-2 border-t border-[#EFE8D5]">
            <div className="flex items-center gap-3 border-r border-[#EFE8D5] py-3 pr-3">
              <Icon.building className="h-5 w-5 shrink-0 text-[#6B7280]" />
              <div className="min-w-0">
                <p className="text-[11px] text-[#9A927C]">근무지</p>
                <p className="text-base font-semibold text-[#1F2A44]">
                  <AnimatedNumber value={jobsCount} />
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 py-3 pl-4">
              <CalendarIcon className="h-5 w-5 shrink-0 text-[#6B7280]" />
              <div className="min-w-0">
                <p className="text-[11px] text-[#9A927C]">기준 월</p>
                <p className="truncate text-base font-semibold text-[#1F2A44]">
                  {periodLabel}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* --- 액션 버튼 --- */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Link
            to="/jobs/all"
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#E3DAC4] bg-white/70 py-3 text-sm font-medium text-[#3C4557] hover:bg-white"
          >
            <Icon.grid className="h-4 w-4 text-[#6E9C8F]" />
            전체보기
          </Link>
          <Link
            to="/jobs/new"
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#E3DAC4] bg-white/70 py-3 text-sm font-medium text-[#3C4557] hover:bg-white"
          >
            <Icon.building className="h-4 w-4 text-[#6E9C8F]" />새 근무지
          </Link>
        </div>

        {/* --- 근무지 카드 목록 --- */}
        <div className="mt-5 space-y-4">
          {isLoading && (
            <div className="rounded-2xl border border-dashed border-[#E3DAC4] bg-white/50 px-4 py-10 text-center text-sm text-[#9A927C]">
              불러오는 중...
            </div>
          )}

          {error && !isLoading && (
            <div className="rounded-2xl border border-[#E9C1B2] bg-[#FBEAE3] px-4 py-4 text-sm text-[#A24A2C]">
              {error}
            </div>
          )}

          {!isLoading && !error && workplaces.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#E3DAC4] bg-white/50 px-4 py-10 text-center text-sm text-[#9A927C]">
              등록된 근무지가 없습니다. &ldquo;새 근무지&rdquo;를 눌러
              추가해보세요.
            </div>
          )}

          {!isLoading &&
            workplaces.map((w, i) => {
              const accent = ACCENTS[i % ACCENTS.length];
              const isDailyPay = w.payCycle === PAY_CYCLE.DAILY;
              const isWeeklyDaily = w.payCycle === PAY_CYCLE.WEEKLY;
              const dday = !isDailyPay ? daysUntil(w.payDate) : null;
              const isDeleting = deletingId === w.id;

              // 카드 제목: 일급 → "일급 누적", 주급 → "주간 급여 합계", 그 외 → "이번 달 급여"
              const amountTitle = isDailyPay
                ? "일급 누적"
                : isWeeklyDaily
                  ? "주간 급여 합계"
                  : "이번 달 급여";

              return (
                <div
                  key={w.id}
                  className="overflow-hidden rounded-2xl border"
                  style={{
                    borderColor: accent.border,
                    backgroundColor: accent.bg,
                  }}
                >
                  <div
                    className="h-1.5 w-full"
                    style={{ backgroundColor: accent.bar }}
                  />
                  <div className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="grid h-8 w-8 place-items-center rounded-lg"
                          style={{
                            backgroundColor: accent.chip,
                            color: accent.chipText,
                          }}
                        >
                          <Icon.building className="h-4 w-4" />
                        </span>
                        <div>
                          <h3 className="font-serif text-lg text-[#1F2A44]">
                            {w.name}
                          </h3>
                          {w.note && (
                            <p className="text-xs text-[#9A927C]">{w.note}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-[#9A927C]">
                        <button
                          type="button"
                          onClick={() => setEditingWorkplace(w)}
                          className="flex items-center gap-1 hover:text-[#3C4557]"
                        >
                          <Icon.edit className="h-3.5 w-3.5" />
                          수정
                        </button>
                        <span>|</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(w)}
                          disabled={isDeleting}
                          className="flex items-center gap-1 hover:text-[#C1502E] disabled:opacity-50"
                        >
                          <Icon.trash className="h-3.5 w-3.5" />
                          {isDeleting ? "삭제 중..." : "삭제"}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                      <div className="text-sm text-[#3C4557]">
                        <p className="font-semibold text-[#1F2A44]">
                          {amountTitle}
                        </p>
                        {!isDailyPay && w.payDate && (
                          <p className="mt-0.5 text-xs text-[#9A927C]">
                            급여일{" "}
                            <span className="font-semibold text-[#1F2A44]">
                              {formatMD(w.payDate)}
                            </span>
                          </p>
                        )}
                        <p className="mt-1">
                          <span
                            className="rounded-full px-2 py-0.5 text-xs font-medium"
                            style={{
                              backgroundColor: accent.chip,
                              color: accent.chipText,
                            }}
                          >
                            {isDailyPay ? "근무일 당일 정산" : ddayLabel(dday)}
                          </span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className="font-mono text-2xl font-bold"
                          style={{ color: accent.amount }}
                        >
                          <AnimatedNumber
                            value={w.amount}
                            format={formatAmountWon}
                          />
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-[#9A927C]">
                          실수령액
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#E3DAC4] pt-3">
                      <div className="min-w-0 pr-3">
                        <p className="text-xs text-[#9A927C]">
                          {w.thisMonthWorkLastDate ? (
                            <>
                              마지막 근무일{" "}
                              <span className="font-semibold text-[#1F2A44]">
                                {formatMD(w.thisMonthWorkLastDate)}
                              </span>
                            </>
                          ) : (
                            "급여 기준 월의 근무 기록 없음"
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#B8AF97]">
                          * 위 급여가 계산된 달의 마지막 근무일입니다.
                          {w.thisMonthWorkLastDate &&
                            ` (${new Date(w.thisMonthWorkLastDate).getMonth() + 1}월 근무분)`}
                          <br />
                        </p>
                      </div>
                      <Link
                        to={`/jobs/${w.id}/start`}
                        className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                        style={{ backgroundColor: accent.bar }}
                      >
                        <Icon.play className="h-3 w-3" />
                        근무 시작
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </main>

      {editingWorkplace && (
        <EditWorkplaceModal
          workplace={editingWorkplace}
          onClose={() => setEditingWorkplace(null)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}
