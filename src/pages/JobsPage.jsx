// pages/JobsPage.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import AppShell from "../components/AppShell";
import { Icon } from "../components/icons";
import {
  fetchWorkplaces,
  updateWorkingContract,
  deleteWorkingContract,
} from "../api/workingApi";
import { Link } from "react-router-dom";

/**
 * JobsPage.jsx
 * -----------------------------------------------------------------------
 * "일자리" — 급여 현황 대시보드. 근무지별 이번 달 실수령액(netSalary)과
 * 급여일(payDate, 클라이언트에서 payScheduleUtils로 추정) · 마지막 근무일
 * (thisMonthWorkLastDate)을 통장/명세서(passbook) 느낌으로 보여준다.
 * 상단에서 이전/다음 달로 이동하며 각 월의 급여 현황을 조회할 수 있다.
 * 수정(다이얼로그)/삭제 후에는 fetchWorkplaces()를 다시 호출해 목록을 새로고침한다.
 * -----------------------------------------------------------------------
 */

const ACCENTS = [
  { border: "#D8CFB6", chip: "#EFE8D5", chipText: "#8B8471", bar: "#9A927C" },
  { border: "#BFE0D6", chip: "#E7F0EC", chipText: "#4E7C6E", bar: "#6E9C8F" },
  { border: "#EFD6A8", chip: "#FBF1DE", chipText: "#9A6B22", bar: "#D89B4A" },
  { border: "#E9C1B2", chip: "#FBEAE3", chipText: "#A24A2C", bar: "#C1502E" },
];

const KRW = new Intl.NumberFormat("ko-KR");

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

function shiftMonth(yearMonth, delta) {
  const [y, m] = yearMonth.split("-").map(Number);
  // day를 1로 고정해 말일 넘어가는 이슈(예: 31일 + 1달) 방지
  const d = new Date(y, m - 1 + delta, 1);
  return toYearMonth(d);
}

function formatYearMonthLabel(yearMonth) {
  const [y, m] = (yearMonth || "").split("-");
  return y && m ? `${y}년 ${Number(m)}월` : yearMonth;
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
  const [yearMonth, setYearMonth] = useState(() => toYearMonth(new Date()));
  const [workplaces, setWorkplaces] = useState([]);
  const [jobsCount, setJobsCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // 수정 모달에 띄울 대상 근무지 (null이면 모달 닫힘)
  const [editingWorkplace, setEditingWorkplace] = useState(null);
  // 삭제 진행 중인 id (버튼 비활성화용)
  const [deletingId, setDeletingId] = useState(null);

  const loadWorkplaces = useCallback(async (ym) => {
    setIsLoading(true);
    setError(null);
    try {
      const overview = await fetchWorkplaces(ym);
      setWorkplaces(overview.workplaces);
      setJobsCount(overview.jobs);
    } catch (e) {
      setError(e.message ?? "불러오지 못했습니다");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const overview = await fetchWorkplaces(yearMonth);
        if (cancelled) return;
        setWorkplaces(overview.workplaces);
        setJobsCount(overview.jobs);
      } catch (e) {
        if (!cancelled) setError(e.message ?? "불러오지 못했습니다");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [yearMonth]);

  const totalPay = useMemo(
    () => workplaces.reduce((sum, w) => sum + (w.amount || 0), 0),
    [workplaces],
  );

  const periodLabel = useMemo(
    () => formatYearMonthLabel(yearMonth),
    [yearMonth],
  );

  const goPrevMonth = useCallback(
    () => setYearMonth((ym) => shiftMonth(ym, -1)),
    [],
  );
  const goNextMonth = useCallback(
    () => setYearMonth((ym) => shiftMonth(ym, 1)),
    [],
  );
  const goToday = useCallback(() => setYearMonth(toYearMonth(new Date())), []);

  const handleDelete = useCallback(
    async (workplace) => {
      if (!confirm(`"${workplace.name}"을(를) 삭제하시겠습니까?`)) return;
      setDeletingId(workplace.id);
      try {
        await deleteWorkingContract(workplace.id);
        await loadWorkplaces(yearMonth); // 삭제 후 목록 새로고침
      } catch (e) {
        alert(e.message ?? "삭제에 실패했습니다.");
      } finally {
        setDeletingId(null);
      }
    },
    [loadWorkplaces, yearMonth],
  );

  const handleSaved = useCallback(
    () => loadWorkplaces(yearMonth),
    [loadWorkplaces, yearMonth],
  );

  return (
    <AppShell active="jobs">
      <main className="min-w-0 flex-1">
        {/* --- 월 이동 컨트롤 --- */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="이전 달"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E3DAC4] bg-white/70 text-[#3C4557] hover:bg-white"
          >
            <Icon.chevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="font-serif text-base text-[#1F2A44] hover:underline"
          >
            {periodLabel}
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="다음 달"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E3DAC4] bg-white/70 text-[#3C4557] hover:bg-white"
          >
            <Icon.chevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* --- 이번 달 총 급여 요약 (통장 표지 느낌) --- */}
        <div className="mt-3 overflow-hidden rounded-2xl border border-[#E3DAC4] bg-gradient-to-br from-[#F3E4C4] to-[#EAD8AE] p-6">
          <p className="text-sm font-medium text-[#5C5136]">
            총 급여{" "}
            <span className="font-mono text-xs text-[#8B8471]">
              (근무지 {jobsCount}개)
            </span>
          </p>
          <p className="mt-2 font-mono text-4xl font-bold tracking-tight text-[#1F2A44]">
            ₩{KRW.format(totalPay)}
          </p>
          <p className="mt-4 text-right font-serif text-sm text-[#5C5136]">
            {periodLabel}
          </p>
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
          <a
            href="/jobs/new"
            className="flex items-center justify-center gap-2 rounded-2xl border border-[#E3DAC4] bg-white/70 py-3 text-sm font-medium text-[#3C4557] hover:bg-white"
          >
            <Icon.building className="h-4 w-4 text-[#6E9C8F]" />새 근무지
          </a>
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
              {periodLabel}에 등록된 근무지가 없습니다. &ldquo;새
              근무지&rdquo;를 눌러 추가해보세요.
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
                  className="overflow-hidden rounded-2xl border bg-white/80"
                  style={{ borderColor: accent.border }}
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
                        <p className="font-mono text-2xl font-bold text-[#1F2A44]">
                          {KRW.format(w.amount)}원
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
    </AppShell>
  );
}
