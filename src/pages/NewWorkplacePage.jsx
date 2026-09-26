// pages/NewWorkplacePage.jsx
import React, { useState } from "react";
import AppShell from "../components/AppShell";
import { Icon } from "../components/icons";
import ToggleSwitch from "../components/ToggleSwitch";
import { createWorkingContract } from "../api/workingApi";

/**
 * NewWorkplacePage.jsx
 * -----------------------------------------------------------------------
 * "새 근무지" — WorkingContractCommand 폼.
 *
 * 표시 규칙:
 *  - payCycle = DAILY  : baseWage, paidBreak 만 표시. payType은 DAILY(일급)로 고정.
 *  - payCycle = WEEKLY : 안내문구 + payDayOfWeek + baseWage + paidBreak +
 *                        weekendRate/holidayRate/nightShiftRate/overtimeRate(필수) +
 *                        eligibleForWeeklyHolidayAllowance +
 *                        contractualWorkingDays(주휴수당 대상일 때만). payType은 HOURLY(시급)로 고정.
 *  - payCycle = MONTHLY: WEEKLY와 동일하나 payDayOfWeek 대신
 *                        payDayOfMonth(선택, null 가능) + isEndOfMonthPay.
 *                        payType은 시급/일급/월급 중 자유롭게 선택 가능.
 *  - 세금/보험 섹션은 토글로 열고 닫음 (꺼져 있으면 관련 필드 전부 숨김)
 *  - 주말/휴일/야간/연장 수당(rate)은 최저시급 대비 비율(%)이며 WEEKLY/MONTHLY에서
 *    100 이상 필수 입력 (백엔드 @NotNull + @DecimalMin(100)).
 *  - 계약 근무 요일(contractualWorkingDays)은 주휴수당 대상을 켰을 때만 체크박스로 표시.
 *    꺼져 있으면 payload에 null 전송.
 *  - "일급/월급 설정 시 주휴수당이 별도로 계산되지 않습니다." 문구는
 *    MONTHLY 주기에서 payType이 DAILY 또는 MONTHLY일 때만 표시.
 *
 * 백엔드 요청 DTO 구조 (WorkingContractRequest 상속):
 *  - DAILY  : 공통 필드만 (payType, rate류 없음)
 *  - WEEKLY : payDayOfWeek, eligibleForWeeklyHolidayAllowance, contractualWorkingDays,
 *             4개 rate 전부 필수
 *  - MONTHLY: payType, isEndOfMonthPay, payDayOfMonth(null 가능),
 *             4개 rate 필수, eligibleForWeeklyHolidayAllowance 필수,
 *             contractualWorkingDays
 * -----------------------------------------------------------------------
 */

const PAY_CYCLE_OPTIONS = [
  { value: "DAILY", label: "일당" },
  { value: "WEEKLY", label: "주급" },
  { value: "MONTHLY", label: "월급" },
];

const PAY_TYPE_OPTIONS = [
  { value: "HOURLY", label: "시급" },
  { value: "DAILY", label: "일급" },
  { value: "MONTHLY", label: "월급" },
];

const DAY_OF_WEEK_OPTIONS = [
  { value: "MONDAY", label: "월요일" },
  { value: "TUESDAY", label: "화요일" },
  { value: "WEDNESDAY", label: "수요일" },
  { value: "THURSDAY", label: "목요일" },
  { value: "FRIDAY", label: "금요일" },
  { value: "SATURDAY", label: "토요일" },
  { value: "SUNDAY", label: "일요일" },
];

const INITIAL_FORM = {
  workingPlace: "",
  note: "",

  payType: "DAILY", // 기본 payCycle이 DAILY이므로 기본 payType도 DAILY(일급)
  payCycle: "DAILY",

  payDayOfMonth: "",
  isEndOfMonthPay: false,
  payDayOfWeek: "MONDAY",

  baseWage: "",
  // 주말/휴일/야간/연장 수당: 기본값 100 (= 가산 없음, 최저시급 대비 %)
  weekendRate: "100",
  holidayRate: "100",
  nightShiftRate: "100",
  overtimeRate: "100",

  paidBreak: false,
  eligibleForWeeklyHolidayAllowance: false,
  contractualWorkingDays: [], // 계약 근무 요일 (주휴수당 대상일 때만 사용)

  nationalPension: false,
  healthInsurance: false,
  employmentInsurance: false,
  accidentInsurance: false,

  hasIncomeTax: false,
  hasLocalIncomeTax: false,
  manualEntry: "",
  manualEntryDesc: "",
};

// ---------- 작은 UI 헬퍼 ----------
function Field({ label, required, hint, icon: FieldIcon, children }) {
  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#3C4557]">
        {FieldIcon && (
          <FieldIcon className="h-3.5 w-3.5 shrink-0 text-[#9A927C]" />
        )}
        {label}
        {required && <span className="ml-0.5 text-[#C1502E]">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-[#9A927C]">{hint}</p>}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-[#E3DAC4] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#6E9C8F]";
const inputDisabledClass =
  "w-full rounded-xl border border-[#E3DAC4] bg-[#F4F0E5] px-3.5 py-2.5 text-sm outline-none opacity-70 cursor-not-allowed";

function TextInput(props) {
  return <input {...props} className={inputClass} />;
}
function NumberInput({ suffix, className, ...props }) {
  return (
    <div className="relative">
      <input
        {...props}
        type="number"
        inputMode="decimal"
        className={
          className ? className : `${inputClass} ${suffix ? "pr-10" : ""}`
        }
      />
      {suffix && (
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#9A927C]">
          {suffix}
        </span>
      )}
    </div>
  );
}
function SelectInput({ className, ...props }) {
  return (
    <select
      {...props}
      className={className ?? `${inputClass} appearance-none`}
    />
  );
}

// 요일 다중 선택 체크박스 그룹 (value: ["MONDAY", "WEDNESDAY", ...])
function DayCheckboxGroup({ value, onChange }) {
  function toggle(day) {
    const next = value.includes(day)
      ? value.filter((d) => d !== day)
      : [...value, day];
    // 월 → 일 순서를 유지해서 payload를 깔끔하게 유지
    onChange(
      DAY_OF_WEEK_OPTIONS.map((o) => o.value).filter((d) => next.includes(d)),
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {DAY_OF_WEEK_OPTIONS.map((opt) => {
        const checked = value.includes(opt.value);
        return (
          <label
            key={opt.value}
            className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
              checked
                ? "border-[#6E9C8F] bg-[#E7F0EC] text-[#4E7C6E]"
                : "border-[#E3DAC4] bg-white text-[#3C4557] hover:bg-[#EFE8D5]"
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggle(opt.value)}
              className="h-4 w-4 accent-[#6E9C8F]"
            />
            {opt.label}
          </label>
        );
      })}
    </div>
  );
}

export default function NewWorkplacePage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [taxSectionEnabled, setTaxSectionEnabled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const isDaily = form.payCycle === "DAILY";
  const isWeekly = form.payCycle === "WEEKLY";
  const isMonthly = form.payCycle === "MONTHLY";
  const showRateFields = isWeekly || isMonthly;
  const payTypeLocked = !isMonthly; // DAILY, WEEKLY일 때는 payType 변경 불가

  // payCycle별로 허용되는 payType 규칙
  //  - DAILY   : payType은 무조건 DAILY(일급)로 고정
  //  - WEEKLY  : payType은 무조건 HOURLY(시급)으로 고정
  //  - MONTHLY : HOURLY/DAILY/MONTHLY 모두 선택 가능 (기본값은 시급)
  function selectPayCycle(cycle) {
    setForm((prev) => {
      let nextPayType = prev.payType;
      if (cycle === "DAILY") nextPayType = "DAILY";
      else if (cycle === "WEEKLY") nextPayType = "HOURLY";
      else if (cycle === "MONTHLY") nextPayType = "HOURLY";
      return { ...prev, payCycle: cycle, payType: nextPayType };
    });
  }

  // 급여 형태 안내 문구
  // "일급/월급 설정 시 ..." 경고는 월급 주기에서 일급(DAILY) 또는 월급(MONTHLY)을 선택했을 때만 표시
  const showNoWeeklyHolidayWarning =
    isMonthly && (form.payType === "DAILY" || form.payType === "MONTHLY");

  let payTypeHint;
  if (isDaily) {
    payTypeHint = "일당은 일급으로 고정됩니다.";
  } else if (isWeekly) {
    payTypeHint =
      "주급은 시급으로 고정됩니다. 주휴수당이 포함된 금액인지 확인해 주세요.";
  } else {
    payTypeHint =
      "시급 · 일급 · 월급 중 선택할 수 있습니다. 주휴수당이 포함된 금액인지 확인해 주세요.";
    if (showNoWeeklyHolidayWarning) {
      payTypeHint += " 일급/월급 설정 시 주휴수당이 별도로 계산되지 않습니다.";
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError("");

    if (form.workingPlace.trim() === "") {
      alert("근무지를 입력해주세요.");
      return;
    }
    if (form.baseWage === "") {
      alert("기본급을 입력해주세요.");
      return;
    }

    // 주말/휴일/야간/연장 수당(%) — WEEKLY, MONTHLY는 백엔드에서 필수(@NotNull) + 100 이상
    const rateFields = [
      ["weekendRate", "주말 수당"],
      ["holidayRate", "휴일 수당"],
      ["nightShiftRate", "야간 수당"],
      ["overtimeRate", "연장 수당"],
    ];
    if (showRateFields) {
      for (const [key, label] of rateFields) {
        if (form[key] === "" || Number(form[key]) < 100) {
          alert(`${label}은(는) 100 이상 필수 입력입니다 (최저시급 대비 %).`);
          return;
        }
      }
    }

    // 주휴수당 대상이면 계약 근무 요일을 1개 이상 선택해야 함
    // (백엔드는 필수로 강제하지 않으므로, 비워도 되게 하려면 이 블록을 삭제하세요)
    if (
      showRateFields &&
      form.eligibleForWeeklyHolidayAllowance &&
      form.contractualWorkingDays.length === 0
    ) {
      alert("주휴수당 대상인 경우 계약 근무 요일을 1개 이상 선택해주세요.");
      return;
    }

    // 주휴수당 대상일 때만 계약 근무 요일 전송, 아니면 null
    const contractualWorkingDays = form.eligibleForWeeklyHolidayAllowance
      ? form.contractualWorkingDays
      : null;

    // --- payCycle별로 서로 다른 서브타입 shape 구성 ---
    const base = {
      workingPlace: form.workingPlace,
      note: form.note || null,
      baseWage: Number(form.baseWage),
      payCycle: form.payCycle,
      paidBreak: form.paidBreak,
      nationalPension: taxSectionEnabled ? form.nationalPension : false,
      healthInsurance: taxSectionEnabled ? form.healthInsurance : false,
      employmentInsurance: taxSectionEnabled ? form.employmentInsurance : false,
      accidentInsurance: taxSectionEnabled ? form.accidentInsurance : false,
      hasIncomeTax: taxSectionEnabled ? form.hasIncomeTax : false,
      hasLocalIncomeTax: taxSectionEnabled ? form.hasLocalIncomeTax : false,
      manualEntry:
        taxSectionEnabled && form.manualEntry !== ""
          ? Number(form.manualEntry)
          : null,
      manualEntryDesc: taxSectionEnabled ? form.manualEntryDesc || null : null,
    };

    let payload = base; // DAILY: 공통 필드만, 추가 필드 없음

    if (isWeekly) {
      payload = {
        ...base,
        payDayOfWeek: form.payDayOfWeek,
        eligibleForWeeklyHolidayAllowance:
          form.eligibleForWeeklyHolidayAllowance,
        contractualWorkingDays,
        weekendRate: Number(form.weekendRate),
        holidayRate: Number(form.holidayRate),
        nightShiftRate: Number(form.nightShiftRate),
        overtimeRate: Number(form.overtimeRate),
      };
    }

    if (isMonthly) {
      payload = {
        ...base,
        payType: form.payType,
        isEndOfMonthPay: form.isEndOfMonthPay,
        // payDayOfMonth는 null 허용 필드. 말일 지급이거나 입력하지 않은 경우 null 전송.
        payDayOfMonth:
          form.isEndOfMonthPay || form.payDayOfMonth === ""
            ? null
            : Number(form.payDayOfMonth),
        weekendRate: Number(form.weekendRate),
        holidayRate: Number(form.holidayRate),
        nightShiftRate: Number(form.nightShiftRate),
        overtimeRate: Number(form.overtimeRate),
        eligibleForWeeklyHolidayAllowance:
          form.eligibleForWeeklyHolidayAllowance,
        contractualWorkingDays,
      };
    }

    try {
      setSubmitting(true);
      await createWorkingContract(payload);
      window.location.href = "/jobs";
    } catch (err) {
      console.error(err);
      setSubmitError(err?.message || "저장 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell active="jobs">
      <main className="min-w-0 flex-1 pb-10">
        {/* 헤더 */}
        <div className="mb-5 flex items-center gap-3">
          <a
            href="/jobs"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E3DAC4] bg-white/70 text-[#1F2A44] hover:bg-white"
          >
            <Icon.chevronLeft className="h-4 w-4" />
          </a>
          <div className="grid h-9 w-9 place-items-center rounded-full bg-[#1F2A44] text-[#F7F3EA]">
            <Icon.briefcase className="h-4 w-4" />
          </div>
          <div>
            <h1 className="font-serif text-xl text-[#1F2A44]">
              새 근무지 등록
            </h1>
            <p className="text-xs text-[#9A927C]">
              근무 조건을 입력하면 급여를 자동으로 계산해드려요.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* --- 근무지 정보 --- */}
          <section className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
            <h2 className="mb-4 flex items-center gap-2 font-serif text-base text-[#1F2A44]">
              <Icon.building className="h-4.5 w-4.5 text-[#6E9C8F]" />
              근무지 정보
            </h2>
            <div className="space-y-4">
              <Field label="근무지" required icon={Icon.building}>
                <TextInput
                  value={form.workingPlace}
                  onChange={(e) => update("workingPlace", e.target.value)}
                  placeholder="예: 쿠우쿠우"
                  required
                />
              </Field>
              <Field label="메모" hint="선택 입력입니다." icon={Icon.edit}>
                <textarea
                  value={form.note}
                  onChange={(e) => update("note", e.target.value)}
                  placeholder="이 근무지에 대한 메모를 남겨보세요 (선택)"
                  rows={2}
                  className={inputClass}
                />
              </Field>
            </div>
          </section>

          {/* --- 급여 정보 --- */}
          <section className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
            <h2 className="mb-4 flex items-center gap-2 font-serif text-base text-[#1F2A44]">
              <Icon.won className="h-4.5 w-4.5 text-[#6E9C8F]" />
              급여 정보
            </h2>

            {/* 급여 주기 (payCycle) */}
            <Field label="급여 주기" required icon={Icon.calendar}>
              <div className="grid grid-cols-3 gap-2">
                {PAY_CYCLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => selectPayCycle(opt.value)}
                    className={`rounded-xl border py-2.5 text-sm font-medium transition ${
                      form.payCycle === opt.value
                        ? "border-[#1F2A44] bg-[#1F2A44] text-[#F7F3EA]"
                        : "border-[#E3DAC4] bg-white text-[#3C4557] hover:bg-[#EFE8D5]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </Field>

            {/* 주급 안내 문구 */}
            {isWeekly && (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#E7F0EC] px-3.5 py-2.5 text-xs text-[#4E7C6E]">
                <Icon.calendar className="h-3.5 w-3.5 shrink-0" />
                정산 기간은 <strong>월요일 - 일요일</strong> 입니다.
              </p>
            )}

            <div className="mt-4 space-y-4">
              {/* 급여 형태 (payType) — DAILY/WEEKLY는 고정, MONTHLY만 선택 가능 */}
              <Field
                label="급여 형태"
                required
                hint={payTypeHint}
                icon={Icon.won}
              >
                <SelectInput
                  value={form.payType}
                  onChange={(e) => update("payType", e.target.value)}
                  disabled={payTypeLocked}
                  className={
                    payTypeLocked
                      ? inputDisabledClass
                      : `${inputClass} appearance-none`
                  }
                >
                  {PAY_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>

              {/* 주급: 지급 요일 */}
              {isWeekly && (
                <Field label="지급 요일" required icon={Icon.calendar}>
                  <SelectInput
                    value={form.payDayOfWeek}
                    onChange={(e) => update("payDayOfWeek", e.target.value)}
                  >
                    {DAY_OF_WEEK_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              )}

              {/* 월급: 지급일 / 말일 지급 */}
              {isMonthly && (
                <>
                  <ToggleSwitch
                    label="말일 지급"
                    description="켜면 매월 마지막 날에 지급합니다."
                    checked={form.isEndOfMonthPay}
                    onChange={(v) => update("isEndOfMonthPay", v)}
                  />
                  <Field
                    label="지급일"
                    hint="선택 입력입니다. 말일 지급을 켜면 비워둘 수 있어요."
                    icon={Icon.calendar}
                  >
                    <NumberInput
                      min={1}
                      max={31}
                      suffix="일"
                      value={form.payDayOfMonth}
                      onChange={(e) => update("payDayOfMonth", e.target.value)}
                      disabled={form.isEndOfMonthPay}
                      placeholder="예: 10"
                    />
                  </Field>
                </>
              )}

              {/* 기본급 — 세 주기 공통 */}
              <Field label="기본급" required icon={Icon.won}>
                <NumberInput
                  min={0}
                  suffix="원"
                  value={form.baseWage}
                  onChange={(e) => update("baseWage", e.target.value)}
                  placeholder="0"
                />
              </Field>

              {/* 주급/월급: 가산 수당 (최저시급 대비 %, 100 이상 필수) */}
              {showRateFields && (
                <div className="grid grid-cols-2 gap-4">
                  <Field
                    label="주말 수당"
                    required
                    hint="최저시급 대비 비율(%)입니다. 100 이상 입력하세요."
                    icon={Icon.percent}
                  >
                    <NumberInput
                      min={100}
                      step={1}
                      suffix="%"
                      value={form.weekendRate}
                      onChange={(e) => update("weekendRate", e.target.value)}
                      placeholder="예: 150"
                    />
                  </Field>
                  <Field
                    label="휴일 수당"
                    required
                    hint="최저시급 대비 비율(%)입니다. 100 이상 입력하세요."
                    icon={Icon.percent}
                  >
                    <NumberInput
                      min={100}
                      step={1}
                      suffix="%"
                      value={form.holidayRate}
                      onChange={(e) => update("holidayRate", e.target.value)}
                      placeholder="예: 150"
                    />
                  </Field>
                  <Field
                    label="야간 수당"
                    required
                    hint="최저시급 대비 비율(%)입니다. 100 이상 입력하세요."
                    icon={Icon.clock}
                  >
                    <NumberInput
                      min={100}
                      step={1}
                      suffix="%"
                      value={form.nightShiftRate}
                      onChange={(e) => update("nightShiftRate", e.target.value)}
                      placeholder="예: 150"
                    />
                  </Field>
                  <Field
                    label="연장 수당"
                    required
                    hint="최저시급 대비 비율(%)입니다. 100 이상 입력하세요."
                    icon={Icon.percent}
                  >
                    <NumberInput
                      min={100}
                      step={1}
                      suffix="%"
                      value={form.overtimeRate}
                      onChange={(e) => update("overtimeRate", e.target.value)}
                      placeholder="예: 150"
                    />
                  </Field>
                </div>
              )}

              {/* 휴게시간 급여 인정 — 일당(DAILY)은 표시 안 함 */}
              {!isDaily && (
                <ToggleSwitch
                  label="휴게시간 급여 인정"
                  description="휴게시간도 근무 시간에 포함해 계산합니다."
                  checked={form.paidBreak}
                  onChange={(v) => update("paidBreak", v)}
                />
              )}

              {/* 주급/월급: 주휴수당 + 계약 근무 요일 */}
              {showRateFields && (
                <>
                  <ToggleSwitch
                    label="주휴수당 대상"
                    description="주 15시간 이상 근무 시 주휴수당을 받습니다."
                    checked={form.eligibleForWeeklyHolidayAllowance}
                    onChange={(v) =>
                      update("eligibleForWeeklyHolidayAllowance", v)
                    }
                  />

                  {form.eligibleForWeeklyHolidayAllowance && (
                    <Field
                      label="근무 요일 (선택하신 요일을 모두 근무한 경우 주휴수당이 발생합니다.
                       매주 월요일부터 일요일까지 계산됩니다.)"
                      required
                      hint="근로계약서상 근무하기로 한 요일을 모두 선택하세요."
                      icon={Icon.calendar}
                    >
                      <DayCheckboxGroup
                        value={form.contractualWorkingDays}
                        onChange={(days) =>
                          update("contractualWorkingDays", days)
                        }
                      />
                    </Field>
                  )}
                </>
              )}
            </div>
          </section>

          {/* --- 세금 / 보험 --- */}
          <section className="rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 font-serif text-base text-[#1F2A44]">
                  <Icon.shield className="h-4.5 w-4.5 text-[#6E9C8F]" />
                  세금 · 보험
                </h2>
                <p className="text-xs text-[#9A927C]">
                  공제 항목을 직접 설정하고 싶다면 켜주세요.
                </p>
              </div>
              <ToggleSwitch
                checked={taxSectionEnabled}
                onChange={setTaxSectionEnabled}
                label=""
              />
            </div>

            {taxSectionEnabled && (
              <div className="mt-4 divide-y divide-[#EFE8D5] border-t border-[#EFE8D5]">
                <ToggleSwitch
                  label="국민연금"
                  checked={form.nationalPension}
                  onChange={(v) => update("nationalPension", v)}
                />
                <ToggleSwitch
                  label="건강보험"
                  checked={form.healthInsurance}
                  onChange={(v) => update("healthInsurance", v)}
                />
                <ToggleSwitch
                  label="고용보험"
                  checked={form.employmentInsurance}
                  onChange={(v) => update("employmentInsurance", v)}
                />
                <ToggleSwitch
                  label="산재보험"
                  checked={form.accidentInsurance}
                  onChange={(v) => update("accidentInsurance", v)}
                />
                <ToggleSwitch
                  label="소득세"
                  checked={form.hasIncomeTax}
                  onChange={(v) => update("hasIncomeTax", v)}
                />
                <ToggleSwitch
                  label="지방소득세"
                  checked={form.hasLocalIncomeTax}
                  onChange={(v) => update("hasLocalIncomeTax", v)}
                />

                <div className="grid grid-cols-2 gap-4 pt-4">
                  <Field
                    label="기타 공제율"
                    hint="기타 세금이나 공제 항목이 있다면 총 비율(%)을 입력하세요."
                    icon={Icon.percent}
                  >
                    <NumberInput
                      suffix="%"
                      min={0}
                      step="0.01"
                      value={form.manualEntry}
                      onChange={(e) => update("manualEntry", e.target.value)}
                      placeholder="예: 3.5"
                    />
                  </Field>

                  <Field
                    label="수동 입력 설명"
                    hint="입력한 총 비율에 포함된 세금·공제 항목을 적어주세요."
                    icon={Icon.edit}
                  >
                    <TextInput
                      value={form.manualEntryDesc}
                      onChange={(e) =>
                        update("manualEntryDesc", e.target.value)
                      }
                      placeholder="예: 기타소득세 2% + 지방소득세 0.5% + 기타 공제 1%"
                    />
                  </Field>
                </div>
              </div>
            )}
          </section>

          {submitError && (
            <p className="flex items-center gap-1.5 text-sm text-[#C1502E]">
              <Icon.alert className="h-4 w-4 shrink-0" />
              {submitError}
            </p>
          )}

          {/* --- 하단 버튼 --- */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <a
              href="/jobs"
              className="rounded-xl border border-[#E3DAC4] px-5 py-2.5 text-sm font-medium text-[#3C4557] hover:bg-[#EFE8D5]"
            >
              취소
            </a>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 rounded-xl bg-[#1F2A44] px-5 py-2.5 text-sm font-medium text-[#F7F3EA] hover:bg-[#2C3A5C] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                "저장 중..."
              ) : (
                <>
                  <Icon.check className="h-4 w-4" />
                  저장
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </AppShell>
  );
}
