// pages/ProfileSettingPage.jsx — cài đặt hồ sơ (bên trong AppShell).
// KHÔNG hiển thị password, email, phone, role, isBlocked, enabled, createdAt.
// oauth2Linked = true -> ẩn nút đổi mật khẩu, hiện huy hiệu tài khoản liên kết.
import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  fetchProfileSettings,
  updateInfo,
  updateVisa,
  updateStudy,
  changePassword,
} from "../api/profileApi";
import {
  ThemeScope,
  useTheme,
  ui,
  headingFontStyle,
} from "../components/theme";
import { Icon as SharedIcon } from "../components/icons";

const VISA_LABELS = {
  D_4_1: "D-4-1 · 한국어연수",
  D_2_1: "D-2-1 · 전문학사과정",
  D_2_2: "D-2-2 · 학사과정",
  D_2_3: "D-2-3 · 석사과정",
  D_2_4: "D-2-4 · 박사과정",
  OTHER: "기타",
};

const TOPIK_LABELS = {
  LEVEL_1: "TOPIK I · 1급",
  LEVEL_2: "TOPIK I · 2급",
  LEVEL_3: "TOPIK II · 3급",
  LEVEL_4: "TOPIK II · 4급",
  LEVEL_5: "TOPIK II · 5급",
  LEVEL_6: "TOPIK II · 6급",
  UNKNOW: "없음",
};

const ACADEMIC_YEAR_LABELS = {
  FIRST_YEAR: "1학년",
  SECOND_YEAR: "2학년",
  THIRD_YEAR: "3학년",
  FOURTH_YEAR: "4학년",
  UNKNOWN: "UNKNOWN",
};

// ui.input dùng text-base (16px) để iOS Safari không tự zoom khi focus.
const fieldClass = ui.input;
const modalFieldClass = `mt-1 ${ui.input}`;
const labelFieldClass = `mt-1 ${ui.input}`;

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

function splitName(user) {
  return { firstName: user.firstName ?? "", lastName: user.lastName ?? "" };
}

// 성(lastName) + 이름(firstName)
function getFullName(user) {
  return `${user.lastName ?? ""}${user.firstName ?? ""}`;
}

const EMPTY_PASSWORD_FORM = {
  oldPassword: "",
  newPassword: "",
  confirmPassword: "",
};

// ---------- Icons ----------
const svg = (width, children) => (p) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...p}
  >
    {children}
  </svg>
);
const Icon = {
  arrowLeft: svg("1.8", <path d="M19 12H5M11 6l-6 6 6 6" />),
  visa: svg(
    "1.6",
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M6.5 14h4" />
    </>,
  ),
  chart: svg("1.6", <path d="M4 20V10M12 20V4M20 20v-7" />),
  pencil: svg(
    "1.8",
    <path d="M4 20h4l10.5-10.5a2 2 0 0 0 0-2.83l-1.17-1.17a2 2 0 0 0-2.83 0L4 16v4Z" />,
  ),
  lock: svg(
    "1.8",
    <>
      <rect x="4.5" y="10.5" width="15" height="9.5" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>,
  ),
  close: svg("1.8", <path d="M6 6l12 12M18 6L6 18" />),
};

// Nút "수정 / 저장 / 취소" dùng chung cho 3 khối
function EditControls({ editing, saving, onEdit, onSave, onCancel }) {
  if (!editing) {
    return (
      <button
        type="button"
        onClick={onEdit}
        className={`${ui.smallOutlineBtn} flex items-center gap-1`}
      >
        <Icon.pencil className="h-3 w-3" /> 수정
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className={`${ui.smallOutlineBtn} disabled:opacity-50`}
      >
        취소
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className={`${ui.smallPrimaryBtn} disabled:opacity-50`}
      >
        {saving ? "저장 중..." : "저장"}
      </button>
    </div>
  );
}

function PasswordChangeModal({
  form,
  onChange,
  saving,
  error,
  onSubmit,
  onClose,
}) {
  const mismatch =
    form.newPassword.length > 0 &&
    form.confirmPassword.length > 0 &&
    form.newPassword !== form.confirmPassword;

  const fields = [
    ["oldPassword", "현재 비밀번호", "current-password"],
    ["newPassword", "새 비밀번호", "new-password"],
    ["confirmPassword", "새 비밀번호 확인", "new-password"],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] rounded-2xl border border-black/5 bg-[#faf7f2] p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon.lock className="h-4 w-4 text-[var(--accent)]" />
            <h3 style={headingFontStyle} className="text-base text-[#17110b]">
              비밀번호 변경
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-full text-[#7a7168] hover:bg-[var(--accent-soft)]"
          >
            <Icon.close className="h-4 w-4" />
          </button>
        </div>

        {error && <p className={`${ui.error} mb-3`}>{error}</p>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="space-y-3"
        >
          {fields.map(([key, label, autoComplete]) => (
            <React.Fragment key={key}>
              <label className="block text-xs text-[#7a7168]">
                {label}
                <input
                  type="password"
                  autoComplete={autoComplete}
                  value={form[key]}
                  onChange={(e) => onChange({ [key]: e.target.value })}
                  required
                  className={modalFieldClass}
                />
              </label>
              {key === "newPassword" && (
                <p className={ui.hint}>
                  비밀번호는 8자 이상이며 숫자와 특수문자(!, @, #, $, %)를
                  포함해야 합니다.
                </p>
              )}
            </React.Fragment>
          ))}

          {mismatch && (
            <p className="text-xs text-red-600">
              새 비밀번호가 일치하지 않습니다
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className={`${ui.smallOutlineBtn} disabled:opacity-50`}
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving || mismatch}
              className={`${ui.smallPrimaryBtn} disabled:opacity-50`}
            >
              {saving ? "변경 중..." : "변경하기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SectionHead({ icon: IconCmp, title, ...controls }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        {IconCmp && <IconCmp className="h-4 w-4 text-[var(--accent)]" />}
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6b625a]">
          {title}
        </h4>
      </div>
      <EditControls {...controls} />
    </div>
  );
}

function ExpireBox({ label, date }) {
  return (
    <div className="mt-3 flex items-center justify-between rounded-xl bg-[var(--accent-soft)] px-3 py-2">
      <span className="text-xs text-[#6b625a]">{label}</span>
      <span className="font-mono text-sm text-[#2a2118]">{date}</span>
    </div>
  );
}

function Dday({ days }) {
  if (days === null) return null;
  return (
    <p
      className={`mt-2 text-right text-xs font-medium ${days <= 30 ? "text-red-600" : "text-[var(--accent)]"}`}
    >
      {days >= 0 ? `${days}일 남음` : `${Math.abs(days)}일 지남 (만료)`}
    </p>
  );
}

function Options({ labels }) {
  return Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

// Huy hiệu tài khoản liên kết OAuth2 (thay cho nút đổi mật khẩu)
function LinkedAccountBadge() {
  return (
    <span className="flex items-center gap-1.5 rounded-full border border-black/10 bg-[#faf7f2] px-3 py-1.5 text-xs font-medium text-[#4a4239]">
      <SharedIcon.google className="h-3.5 w-3.5" aria-hidden="true" />
      Google 계정 연동됨
    </span>
  );
}

export default function ProfileSettingPage() {
  const { themeKey } = useTheme(); // mặc định: cam
  const outletContext = useOutletContext();
  const refreshShellProfile = outletContext?.refreshProfile;

  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [editingInfo, setEditingInfo] = useState(false);
  const [infoForm, setInfoForm] = useState({ firstName: "", lastName: "" });
  const [infoSaving, setInfoSaving] = useState(false);
  const [infoError, setInfoError] = useState(null);

  const [editingVisa, setEditingVisa] = useState(false);
  const [visaForm, setVisaForm] = useState({ visa: "", visaExpire: "" });
  const [visaSaving, setVisaSaving] = useState(false);
  const [visaError, setVisaError] = useState(null);

  const [editingStudy, setEditingStudy] = useState(false);
  const [studyForm, setStudyForm] = useState({
    topikLevel: "",
    topikExpire: "",
    gpa: "",
    academicYear: "",
    certifiedUniversity: false,
  });
  const [studySaving, setStudySaving] = useState(false);
  const [studyError, setStudyError] = useState(null);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState(null);
  const [passwordSuccess, setPasswordSuccess] = useState(null);

  // TOPIK 없음(UNKNOW)이면 만료일 잠금
  const isTopikUnknown = studyForm.topikLevel === "UNKNOW";

  function loadProfile() {
    setIsLoading(true);
    setLoadError(null);
    return fetchProfileSettings()
      .then((data) => {
        setProfile(data);
        return data;
      })
      .catch((err) => {
        setLoadError(err.message ?? "정보를 불러오지 못했습니다");
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    let cancelled = false;
    fetchProfileSettings()
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((err) => {
        if (!cancelled)
          setLoadError(err.message ?? "정보를 불러오지 못했습니다");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const user = profile ?? {};
  const fullName = getFullName(user);
  const visaDday = daysUntil(user.visaExpire);
  const topikDday = daysUntil(user.topikExpire);

  function startEditInfo() {
    setInfoForm(splitName(user));
    setInfoError(null);
    setEditingInfo(true);
  }

  async function saveInfo() {
    setInfoSaving(true);
    setInfoError(null);
    try {
      await updateInfo(infoForm);
      await loadProfile();
      refreshShellProfile?.();
      setEditingInfo(false);
    } catch (err) {
      setInfoError(err.message ?? "이름 수정 실패");
    } finally {
      setInfoSaving(false);
    }
  }

  function startEditVisa() {
    setVisaForm({ visa: user.visa ?? "", visaExpire: user.visaExpire ?? "" });
    setVisaError(null);
    setEditingVisa(true);
  }

  async function saveVisa() {
    setVisaSaving(true);
    setVisaError(null);
    try {
      await updateVisa(visaForm);
      await loadProfile();
      refreshShellProfile?.();
      setEditingVisa(false);
    } catch (err) {
      setVisaError(err.message ?? "비자 정보 수정 실패");
    } finally {
      setVisaSaving(false);
    }
  }

  function startEditStudy() {
    setStudyForm({
      topikLevel: user.topikLevel ?? "",
      topikExpire: user.topikExpire ?? "",
      gpa: user.gpa ?? "",
      academicYear: user.academicYear ?? "",
      certifiedUniversity: user.certifiedUniversity ?? false,
    });
    setStudyError(null);
    setEditingStudy(true);
  }

  function handleStudyTopikLevelChange(value) {
    setStudyForm((f) => ({
      ...f,
      topikLevel: value,
      topikExpire: value === "UNKNOW" ? "" : f.topikExpire,
    }));
  }

  async function saveStudy() {
    setStudySaving(true);
    setStudyError(null);
    try {
      await updateStudy({
        topikLevel: studyForm.topikLevel || null,
        topikExpire: isTopikUnknown ? null : studyForm.topikExpire || null,
        gpa: studyForm.gpa === "" ? null : Number(studyForm.gpa),
        academicYear: studyForm.academicYear || null,
        certifiedUniversity: studyForm.certifiedUniversity,
      });
      await loadProfile();
      setEditingStudy(false);
    } catch (err) {
      setStudyError(err.message ?? "학업 정보 수정 실패");
    } finally {
      setStudySaving(false);
    }
  }

  function openPasswordModal() {
    setPasswordForm(EMPTY_PASSWORD_FORM);
    setPasswordError(null);
    setShowPasswordModal(true);
  }

  function closePasswordModal() {
    if (passwordSaving) return;
    setShowPasswordModal(false);
  }

  function updatePasswordForm(patch) {
    setPasswordForm((f) => ({ ...f, ...patch }));
  }

  async function submitPasswordChange() {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("새 비밀번호가 일치하지 않습니다");
      return;
    }
    setPasswordSaving(true);
    setPasswordError(null);
    try {
      const message = await changePassword(passwordForm);
      setShowPasswordModal(false);
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setPasswordSuccess(message || "비밀번호가 변경되었습니다");
      setTimeout(() => setPasswordSuccess(null), 4000);
    } catch (err) {
      setPasswordError(err.message ?? "비밀번호 변경 실패");
    } finally {
      setPasswordSaving(false);
    }
  }

  const row = "flex items-center justify-between";
  const divided = `mt-4 ${row} border-t border-black/10 pt-4`;
  const label = "text-sm text-[#4a4239]";
  const value = "text-sm font-semibold text-[#17110b]";

  return (
    <ThemeScope themeKey={themeKey}>
      <main className="min-w-0 flex-1 pb-10">
        <div className="mx-auto max-w-[960px]">
          {/* Tiêu đề + nút đổi mật khẩu */}
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Link
              to="/home"
              aria-label="홈으로 돌아가기"
              className="grid h-9 w-9 place-items-center rounded-full border border-black/10 bg-white/70 text-[#2a2118] hover:bg-white"
            >
              <Icon.arrowLeft className="h-4.5 w-4.5" />
            </Link>
            <h1
              style={headingFontStyle}
              className="text-lg tracking-tight text-[#17110b]"
            >
              프로필 설정
            </h1>
            {profile && (
              <div className="ml-auto">
                {profile.oauth2Linked ? (
                  <LinkedAccountBadge />
                ) : (
                  <button
                    type="button"
                    onClick={openPasswordModal}
                    className={`${ui.smallOutlineBtn} flex items-center gap-1.5 bg-[#faf7f2]`}
                  >
                    <Icon.lock className="h-3.5 w-3.5" /> 비밀번호 변경
                  </button>
                )}
              </div>
            )}
          </div>

          {loadError && <div className={`${ui.error} mb-5`}>{loadError}</div>}
          {passwordSuccess && (
            <div className={`${ui.success} mb-5`}>{passwordSuccess}</div>
          )}

          {/* 기본 정보 */}
          <div className={ui.panel}>
            <SectionHead
              title="기본 정보"
              editing={editingInfo}
              saving={infoSaving}
              onEdit={startEditInfo}
              onSave={saveInfo}
              onCancel={() => setEditingInfo(false)}
            />
            {infoError && (
              <p className="mb-2 text-xs text-red-600">{infoError}</p>
            )}
            {editingInfo ? (
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["lastName", "성 (Last name)"],
                  ["firstName", "이름 (First name)"],
                ].map(([key, text]) => (
                  <label key={key} className="text-xs text-[#7a7168]">
                    {text}
                    <input
                      type="text"
                      value={infoForm[key]}
                      onChange={(e) =>
                        setInfoForm((f) => ({ ...f, [key]: e.target.value }))
                      }
                      className={labelFieldClass}
                    />
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-base font-semibold text-[#17110b]">
                {fullName || "데이터 없음"}
              </p>
            )}
          </div>

          <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
            {/* 비자 정보 */}
            <div className={ui.panel}>
              <SectionHead
                icon={Icon.visa}
                title="비자 정보"
                editing={editingVisa}
                saving={visaSaving}
                onEdit={startEditVisa}
                onSave={saveVisa}
                onCancel={() => setEditingVisa(false)}
              />
              {visaError && (
                <p className="mb-2 text-xs text-red-600">{visaError}</p>
              )}
              {editingVisa ? (
                <div className="space-y-3">
                  <select
                    value={visaForm.visa}
                    onChange={(e) =>
                      setVisaForm((f) => ({ ...f, visa: e.target.value }))
                    }
                    className={fieldClass}
                  >
                    <option value="">비자 종류 선택</option>
                    <Options labels={VISA_LABELS} />
                  </select>
                  <input
                    type="date"
                    value={visaForm.visaExpire ?? ""}
                    onChange={(e) =>
                      setVisaForm((f) => ({ ...f, visaExpire: e.target.value }))
                    }
                    className={fieldClass}
                  />
                </div>
              ) : (
                <>
                  <p className="text-base font-semibold text-[#17110b]">
                    {isLoading
                      ? "불러오는 중..."
                      : (VISA_LABELS[user.visa] ?? user.visa ?? "데이터 없음")}
                  </p>
                  <ExpireBox
                    label="비자 만료일"
                    date={user.visaExpire ?? "—"}
                  />
                  <Dday days={visaDday} />
                </>
              )}
            </div>

            {/* 학업 정보 */}
            <div className={ui.panel}>
              <SectionHead
                icon={Icon.chart}
                title="학업 정보"
                editing={editingStudy}
                saving={studySaving}
                onEdit={startEditStudy}
                onSave={saveStudy}
                onCancel={() => setEditingStudy(false)}
              />
              {studyError && (
                <p className="mb-2 text-xs text-red-600">{studyError}</p>
              )}
              {editingStudy ? (
                <div className="space-y-3">
                  <select
                    value={studyForm.topikLevel}
                    onChange={(e) =>
                      handleStudyTopikLevelChange(e.target.value)
                    }
                    className={fieldClass}
                  >
                    <option value="">TOPIK 등급 선택</option>
                    <Options labels={TOPIK_LABELS} />
                  </select>
                  <input
                    type="date"
                    value={studyForm.topikExpire ?? ""}
                    onChange={(e) =>
                      setStudyForm((f) => ({
                        ...f,
                        topikExpire: e.target.value,
                      }))
                    }
                    disabled={isTopikUnknown}
                    className={`${fieldClass} ${isTopikUnknown ? "cursor-not-allowed opacity-50" : ""}`}
                  />
                  {isTopikUnknown && (
                    <p className={ui.hint}>
                      TOPIK 등급이 없음인 경우 만료일을 입력할 수 없습니다
                    </p>
                  )}
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4.5"
                    placeholder="GPA"
                    value={studyForm.gpa}
                    onChange={(e) =>
                      setStudyForm((f) => ({ ...f, gpa: e.target.value }))
                    }
                    className={fieldClass}
                  />
                  <select
                    value={studyForm.academicYear}
                    onChange={(e) =>
                      setStudyForm((f) => ({
                        ...f,
                        academicYear: e.target.value,
                      }))
                    }
                    className={fieldClass}
                  >
                    <option value="">학년 선택</option>
                    <Options labels={ACADEMIC_YEAR_LABELS} />
                  </select>
                  <label className="flex items-center gap-2 px-1 text-sm text-[#4a4239]">
                    <input
                      type="checkbox"
                      checked={studyForm.certifiedUniversity}
                      onChange={(e) =>
                        setStudyForm((f) => ({
                          ...f,
                          certifiedUniversity: e.target.checked,
                        }))
                      }
                      className={ui.checkbox}
                    />
                    재학 중인 대학이 인증된 대학입니다
                  </label>
                </div>
              ) : (
                <>
                  <div className={row}>
                    <span className={label}>TOPIK 등급</span>
                    <span className={value}>
                      {TOPIK_LABELS[user.topikLevel] ??
                        user.topikLevel ??
                        "없음"}
                    </span>
                  </div>
                  {user.topikExpire && (
                    <ExpireBox label="자격 만료일" date={user.topikExpire} />
                  )}
                  <Dday days={topikDday} />
                  <div className={divided}>
                    <span className={label}>평점 (GPA)</span>
                    <span
                      style={headingFontStyle}
                      className="text-2xl text-[#17110b]"
                    >
                      {user.gpa?.toFixed(2) ?? "—"}
                    </span>
                  </div>
                  <div className={divided}>
                    <span className={label}>학년</span>
                    <span className={value}>
                      {ACADEMIC_YEAR_LABELS[user.academicYear] ??
                        user.academicYear ??
                        "없음"}
                    </span>
                  </div>
                  <div className={`mt-3 ${row}`}>
                    <span className={label}>대학 인증 여부</span>
                    <span
                      className={`text-xs font-medium ${user.certifiedUniversity ? "text-[var(--accent)]" : "text-[#7a7168]"}`}
                    >
                      {user.certifiedUniversity ? "인증됨" : "미인증"}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {showPasswordModal && (
        <PasswordChangeModal
          form={passwordForm}
          onChange={updatePasswordForm}
          saving={passwordSaving}
          error={passwordError}
          onSubmit={submitPasswordChange}
          onClose={closePasswordModal}
        />
      )}
    </ThemeScope>
  );
}
