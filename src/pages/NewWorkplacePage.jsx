// pages/NewWorkplacePage.jsx — "새 근무지" (WorkingContractCommand 폼)
// AppShell의 <Outlet />으로 렌더링됩니다.
//  - DAILY  : payType=DAILY 고정, 공통 필드만 전송
//  - WEEKLY : payType=HOURLY 고정, 지급 요일 + 수당 4종(100% 이상 필수) + 주휴수당
//  - MONTHLY: payType 선택 가능, 지급일/말일 지급 + 수당 4종 + 주휴수당
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "../components/icons";
import ToggleSwitch from "../components/ToggleSwitch";
import { createWorkingContract } from "../api/workingApi";
import {
  ThemeScope,
  useTheme,
  ui,
  headingFontStyle,
} from "../components/theme";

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
const RATE_FIELDS = [
  ["weekendRate", "주말 수당", Icon.percent],
  ["holidayRate", "휴일 수당", Icon.percent],
  ["nightShiftRate", "야간 수당", Icon.clock],
  ["overtimeRate", "연장 수당", Icon.percent],
];
const TAX_FIELDS = [
  ["nationalPension", "국민연금"],
  ["healthInsurance", "건강보험"],
  ["employmentInsurance", "고용보험"],
  ["accidentInsurance", "산재보험"],
  ["hasIncomeTax", "소득세"],
  ["hasLocalIncomeTax", "지방소득세"],
];

const INITIAL_FORM = {
  workingPlace: "",
  note: "",
  payType: "DAILY",
  payCycle: "DAILY",
  payDayOfMonth: "",
  isEndOfMonthPay: false,
  payDayOfWeek: "MONDAY",
  baseWage: "",
  weekendRate: "100",
  holidayRate: "100",
  nightShiftRate: "100",
  overtimeRate: "100",
  paidBreak: false,
  eligibleForWeeklyHolidayAllowance: false,
  contractualWorkingDays: [],
  nationalPension: false,
  healthInsurance: false,
  employmentInsurance: false,
  accidentInsurance: false,
  hasIncomeTax: false,
  hasLocalIncomeTax: false,
  manualEntry: "",
  manualEntryDesc: "",
};

// text-base(16px): iOS Safari 자동 확대 방지
const inputClass = ui.input;
const disabledClass = `${ui.input} ${ui.inputDisabled}`;

function Field({ label, required, hint, icon: FieldIcon, children }) {
  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#4a4239]">
        {FieldIcon && (
          <FieldIcon className="h-3.5 w-3.5 shrink-0 text-[#7a7168]" />
        )}
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-[#7a7168]">{hint}</p>}
    </div>
  );
}

function SectionTitle({ icon: TitleIcon, children }) {
  return (
    <h2
      style={headingFontStyle}
      className="flex items-center gap-2 text-base text-[#17110b]"
    >
      <TitleIcon className="h-4.5 w-4.5 text-[var(--accent)]" />
      {children}
    </h2>
  );
}

function NumberInput({ suffix, ...props }) {
  return (
    <div className="relative">
      <input
        {...props}
        type="number"
        inputMode="decimal"
        className={`${props.disabled ? disabledClass : inputClass} ${suffix ? "pr-10" : ""}`}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#7a7168]">
          {suffix}
        </span>
      )}
    </div>
  );
}

function DayCheckboxGroup({ value, onChange }) {
  function toggle(day) {
    const next = value.includes(day)
      ? value.filter((d) => d !== day)
      : [...value, day];
    // 월 → 일 순서 유지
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
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-black/10 bg-white/70 text-[#4a4239] hover:bg-[var(--accent-soft)]"
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggle(opt.value)}
              className={ui.checkbox}
            />
            {opt.label}
          </label>
        );
      })}
    </div>
  );
}

export default function NewWorkplacePage() {
  const navigate = useNavigate();
  const { themeKey } = useTheme(); // 기본: orange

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
  const payTypeLocked = !isMonthly;

  function selectPayCycle(cycle) {
    setForm((prev) => ({
      ...prev,
      payCycle: cycle,
      payType: cycle === "DAILY" ? "DAILY" : "HOURLY",
    }));
  }

  let payTypeHint;
  if (isDaily) {
    payTypeHint = "일당은 일급으로 고정됩니다.";
  } else if (isWeekly) {
    payTypeHint =
      "주급은 시급으로 고정됩니다. 주휴수당이 포함된 금액인지 확인해 주세요.";
  } else {
    payTypeHint =
      "시급 · 일급 · 월급 중 선택할 수 있습니다. 주휴수당이 포함된 금액인지 확인해 주세요.";
    if (form.payType === "DAILY" || form.payType === "MONTHLY") {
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
    if (showRateFields) {
      for (const [key, label] of RATE_FIELDS) {
        if (form[key] === "" || Number(form[key]) < 100) {
          alert(`${label}은(는) 100 이상 필수 입력입니다 (최저시급 대비 %).`);
          return;
        }
      }
    }
    if (
      showRateFields &&
      form.eligibleForWeeklyHolidayAllowance &&
      form.contractualWorkingDays.length === 0
    ) {
      alert("주휴수당 대상인 경우 계약 근무 요일을 1개 이상 선택해주세요.");
      return;
    }

    const base = {
      workingPlace: form.workingPlace,
      note: form.note || null,
      baseWage: Number(form.baseWage),
      payCycle: form.payCycle,
      paidBreak: form.paidBreak,
      ...Object.fromEntries(
        TAX_FIELDS.map(([key]) => [key, taxSectionEnabled ? form[key] : false]),
      ),
      manualEntry:
        taxSectionEnabled && form.manualEntry !== ""
          ? Number(form.manualEntry)
          : null,
      manualEntryDesc: taxSectionEnabled ? form.manualEntryDesc || null : null,
    };

    // WEEKLY, MONTHLY 공통
    const allowance = {
      eligibleForWeeklyHolidayAllowance: form.eligibleForWeeklyHolidayAllowance,
      contractualWorkingDays: form.eligibleForWeeklyHolidayAllowance
        ? form.contractualWorkingDays
        : null,
      ...Object.fromEntries(
        RATE_FIELDS.map(([key]) => [key, Number(form[key])]),
      ),
    };

    let payload = base;
    if (isWeekly) {
      payload = { ...base, ...allowance, payDayOfWeek: form.payDayOfWeek };
    }
    if (isMonthly) {
      payload = {
        ...base,
        ...allowance,
        payType: form.payType,
        isEndOfMonthPay: form.isEndOfMonthPay,
        payDayOfMonth:
          form.isEndOfMonthPay || form.payDayOfMonth === ""
            ? null
            : Number(form.payDayOfMonth),
      };
    }

    try {
      setSubmitting(true);
      await createWorkingContract(payload);
      navigate("/jobs");
    } catch (err) {
      console.error(err);
      setSubmitError(err?.message || "저장 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ThemeScope themeKey={themeKey}>
      <main className="min-w-0 flex-1 pb-10">
        <div className="mb-5 flex items-center gap-3">
          <Link
            to="/jobs"
            className="grid h-9 w-9 place-items-center rounded-full border border-black/10 bg-white/70 text-[#2a2118] hover:bg-white"
          >
            <Icon.chevronLeft className="h-4 w-4" />
          </Link>
          <div className="grid h-9 w-9 place-items-center rounded-full bg-[var(--accent)] text-white">
            <Icon.briefcase className="h-4 w-4" />
          </div>
          <div>
            <h1 style={headingFontStyle} className="text-xl text-[#17110b]">
              새 근무지 등록
            </h1>
            <p className="text-xs text-[#7a7168]">
              근무 조건을 입력하면 급여를 자동으로 계산해드려요.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <section className={`${ui.panel} space-y-4`}>
            <SectionTitle icon={Icon.building}>근무지 정보</SectionTitle>
            <Field label="근무지" required icon={Icon.building}>
              <input
                value={form.workingPlace}
                onChange={(e) => update("workingPlace", e.target.value)}
                placeholder="예: 쿠우쿠우"
                className={inputClass}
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
          </section>

          <section className={`${ui.panel} space-y-4`}>
            <SectionTitle icon={Icon.won}>급여 정보</SectionTitle>

            <Field label="급여 주기" required icon={Icon.calendar}>
              <div className="grid grid-cols-3 gap-2">
                {PAY_CYCLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => selectPayCycle(opt.value)}
                    className={`rounded-xl border py-2.5 text-sm font-medium transition ${
                      form.payCycle === opt.value
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-black/10 bg-white/70 text-[#4a4239] hover:bg-[var(--accent-soft)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </Field>

            {isWeekly && (
              <p className="flex items-center gap-2 rounded-xl bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--accent)]">
                <Icon.calendar className="h-3.5 w-3.5 shrink-0" />
                정산 기간은 <strong>월요일 - 일요일</strong> 입니다.
              </p>
            )}

            <Field
              label="급여 형태"
              required
              hint={payTypeHint}
              icon={Icon.won}
            >
              <select
                value={form.payType}
                onChange={(e) => update("payType", e.target.value)}
                disabled={payTypeLocked}
                className={
                  payTypeLocked
                    ? disabledClass
                    : `${inputClass} appearance-none`
                }
              >
                {PAY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>

            {isWeekly && (
              <Field label="지급 요일" required icon={Icon.calendar}>
                <select
                  value={form.payDayOfWeek}
                  onChange={(e) => update("payDayOfWeek", e.target.value)}
                  className={`${inputClass} appearance-none`}
                >
                  {DAY_OF_WEEK_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Field>
            )}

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

            <Field label="기본급" required icon={Icon.won}>
              <NumberInput
                min={0}
                suffix="원"
                value={form.baseWage}
                onChange={(e) => update("baseWage", e.target.value)}
                placeholder="0"
              />
            </Field>

            {showRateFields && (
              <div className="grid grid-cols-2 gap-4">
                {RATE_FIELDS.map(([key, label, icon]) => (
                  <Field
                    key={key}
                    label={label}
                    required
                    hint="최저시급 대비 비율(%)입니다. 100 이상 입력하세요."
                    icon={icon}
                  >
                    <NumberInput
                      min={100}
                      step={1}
                      suffix="%"
                      value={form[key]}
                      onChange={(e) => update(key, e.target.value)}
                      placeholder="예: 150"
                    />
                  </Field>
                ))}
              </div>
            )}

            {!isDaily && (
              <ToggleSwitch
                label="휴게시간 급여 인정"
                description="휴게시간도 근무 시간에 포함해 계산합니다."
                checked={form.paidBreak}
                onChange={(v) => update("paidBreak", v)}
              />
            )}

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
                    label="근무 요일 (선택하신 요일을 모두 근무한 경우 주휴수당이 발생합니다. 매주 월요일부터 일요일까지 계산됩니다.)"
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
          </section>

          <section className={ui.panel}>
            <div className="flex items-center justify-between">
              <div>
                <SectionTitle icon={Icon.shield}>세금 · 보험</SectionTitle>
                <p className="text-xs text-[#7a7168]">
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
              <div className="mt-4 divide-y divide-black/5 border-t border-black/5">
                {TAX_FIELDS.map(([key, label]) => (
                  <ToggleSwitch
                    key={key}
                    label={label}
                    checked={form[key]}
                    onChange={(v) => update(key, v)}
                  />
                ))}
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
                    <input
                      value={form.manualEntryDesc}
                      onChange={(e) =>
                        update("manualEntryDesc", e.target.value)
                      }
                      placeholder="예: 기타소득세 2% + 지방소득세 0.5% + 기타 공제 1%"
                      className={inputClass}
                    />
                  </Field>
                </div>
              </div>
            )}
          </section>

          {submitError && (
            <p className={ui.error}>
              <Icon.alert className="h-4 w-4 shrink-0" />
              {submitError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Link to="/jobs" className={ui.outlineBtn}>
              취소
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className={`${ui.primaryBtn} !mt-0 flex items-center gap-1.5 disabled:cursor-not-allowed`}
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
    </ThemeScope>
  );
}
