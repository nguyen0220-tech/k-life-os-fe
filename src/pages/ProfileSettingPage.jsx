import React, { useEffect, useRef, useState } from "react";
import {
  fetchProfileSettings,
  uploadAvatar,
  updateInfo,
  updateVisa,
  updateStudy,
  changePassword,
} from "../api/profileApi";

/**
 * ProfileSettingPage.jsx
 * -----------------------------------------------------------------------
 * Trang cài đặt / xem hồ sơ học viên — điều hướng tới từ HomePage
 * (link "프로필 편집" -> /profile-setting).
 *
 * CẬP NHẬT: đã nối 4 API chỉnh sửa theo từng nhóm
 *   - POST  /profile/avatar (multipart)
 *   - PATCH /profile/info   (firstName, lastName)
 *   - PATCH /profile/visa   (visa, visaExpire)
 *   - PATCH /profile/study  (topikLevel, topikExpire, gpa)
 *
 * Mỗi khối có nút "수정" riêng, bấm vào sẽ chuyển sang form chỉnh sửa
 * chỉ cho khối đó, lưu xong tự refetch lại profile (trừ avatar, cập nhật
 * ngay từ response vì API trả thẳng URL mới).
 *
 * Dùng fetchProfileSettings() (PROFILE_SETTING_QUERY) thay vì query chung
 * với HomePage — trang này không hiển thị weeklyWorkHours nên không cần
 * tải field đó, nhưng cần thêm academicYear/certifiedUniversity/firstName/
 * lastName mà HomePage không dùng tới.
 *
 * Theo đúng yêu cầu bảo mật: KHÔNG hiển thị password, email, phone, role,
 * isBlocked, enabled, createdAt tại đây.
 *
 * CẬP NHẬT MỚI: thêm nút "비밀번호 변경" ngay trên khối "기본 정보",
 * bấm vào mở modal đổi mật khẩu (oldPassword/newPassword/confirmPassword)
 * -> POST /profile/password.
 *
 * CẬP NHẬT MỚI NHẤT: khi upload avatar có overlay + spinner luôn hiển thị
 * (không phụ thuộc hover), dòng trạng thái "업로드 중..." và thông báo
 * thành công "아바타가 변경되었습니다".
 * -----------------------------------------------------------------------
 */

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

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

// Schema đảm bảo firstName/lastName luôn có sẵn (required), nên chỉ cần
// chuẩn hoá về chuỗi rỗng khi profile chưa load xong, không cần suy đoán nữa.
function splitName(user) {
  return { firstName: user.firstName ?? "", lastName: user.lastName ?? "" };
}

// Ghép tên hiển thị theo kiểu Hàn: 성(lastName) + 이름(firstName), không cách.
function getFullName(user) {
  return `${user.lastName ?? ""}${user.firstName ?? ""}`;
}

const EMPTY_PASSWORD_FORM = {
  oldPassword: "",
  newPassword: "",
  confirmPassword: "",
};

// ---------- Icons (inline SVG, không phụ thuộc thư viện ngoài) ----------
const Icon = {
  arrowLeft: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path
        d="M19 12H5M11 6l-6 6 6 6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  visa: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" strokeLinecap="round" />
      <path d="M6.5 14h4" strokeLinecap="round" />
    </svg>
  ),
  chart: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4 20V10M12 20V4M20 20v-7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  pencil: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path
        d="M4 20h4l10.5-10.5a2 2 0 0 0 0-2.83l-1.17-1.17a2 2 0 0 0-2.83 0L4 16v4Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  camera: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path
        d="M4 8h3l2-2h6l2 2h3v11H4V8Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="3.2" />
    </svg>
  ),
  lock: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <rect x="4.5" y="10.5" width="15" height="9.5" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" strokeLinecap="round" />
    </svg>
  ),
  close: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  ),
  spinner: (p) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  ),
};

// Nút "수정 / 저장 / 취소" dùng chung cho 3 khối info/visa/study
function EditControls({ editing, saving, onEdit, onSave, onCancel }) {
  if (!editing) {
    return (
      <button
        type="button"
        onClick={onEdit}
        className="flex items-center gap-1 rounded-full border border-[#E3DAC4] px-3 py-1 text-xs font-medium text-[#1F2A44] hover:bg-[#F7F3EA]"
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
        className="rounded-full border border-[#E3DAC4] px-3 py-1 text-xs font-medium text-[#8B8471] hover:bg-[#F7F3EA] disabled:opacity-50"
      >
        취소
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="rounded-full bg-[#1F2A44] px-3 py-1 text-xs font-medium text-white hover:bg-[#2C3B5C] disabled:opacity-50"
      >
        {saving ? "저장 중..." : "저장"}
      </button>
    </div>
  );
}

// Modal đổi mật khẩu — độc lập, không liên quan tới profile query nên không
// refetch profile sau khi thành công, chỉ đóng modal + hiện thông báo ngắn.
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

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] rounded-2xl border border-[#E3DAC4] bg-[#F7F3EA] p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon.lock className="h-4 w-4 text-[#6E9C8F]" />
            <h3 className="font-serif text-base text-[#1F2A44]">
              비밀번호 변경
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-full text-[#8B8471] hover:bg-white/70"
          >
            <Icon.close className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <p className="mb-3 rounded-xl bg-[#FBEEE8] px-3 py-2 text-xs text-[#C1502E]">
            {error}
          </p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="space-y-3"
        >
          <label className="block text-xs text-[#8B8471]">
            현재 비밀번호
            <input
              type="password"
              autoComplete="current-password"
              value={form.oldPassword}
              onChange={(e) => onChange({ oldPassword: e.target.value })}
              required
              className="mt-1 w-full rounded-lg border border-[#E3DAC4] bg-white px-3 py-2 text-sm text-[#212A3B]"
            />
          </label>

          <label className="block text-xs text-[#8B8471]">
            새 비밀번호
            <input
              type="password"
              autoComplete="new-password"
              value={form.newPassword}
              onChange={(e) => onChange({ newPassword: e.target.value })}
              required
              className="mt-1 w-full rounded-lg border border-[#E3DAC4] bg-white px-3 py-2 text-sm text-[#212A3B]"
            />
          </label>
          <p className="text-xs text-[#9A927C]">
            비밀번호는 8자 이상이며 숫자와 특수문자(!, @, #, $, %)를 포함해야
            합니다.
          </p>
          <label className="block text-xs text-[#8B8471]">
            새 비밀번호 확인
            <input
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => onChange({ confirmPassword: e.target.value })}
              required
              className="mt-1 w-full rounded-lg border border-[#E3DAC4] bg-white px-3 py-2 text-sm text-[#212A3B]"
            />
          </label>

          {mismatch && (
            <p className="text-xs text-[#C1502E]">
              새 비밀번호가 일치하지 않습니다
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-full border border-[#E3DAC4] px-4 py-1.5 text-xs font-medium text-[#8B8471] hover:bg-white/70 disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving || mismatch}
              className="rounded-full bg-[#1F2A44] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#2C3B5C] disabled:opacity-50"
            >
              {saving ? "변경 중..." : "변경하기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProfileSettingPage() {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // --- Avatar upload ---
  const fileInputRef = useRef(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState(null);
  const [avatarSuccess, setAvatarSuccess] = useState(false);

  // --- Info (tên) ---
  const [editingInfo, setEditingInfo] = useState(false);
  const [infoForm, setInfoForm] = useState({ firstName: "", lastName: "" });
  const [infoSaving, setInfoSaving] = useState(false);
  const [infoError, setInfoError] = useState(null);

  // --- Visa ---
  const [editingVisa, setEditingVisa] = useState(false);
  const [visaForm, setVisaForm] = useState({ visa: "", visaExpire: "" });
  const [visaSaving, setVisaSaving] = useState(false);
  const [visaError, setVisaError] = useState(null);

  // --- Study (TOPIK + GPA) ---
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

  // --- Đổi mật khẩu ---
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState(null);
  const [passwordSuccess, setPasswordSuccess] = useState(null);

  // TOPIK 등급이 "없음(UNKNOW)"인 경우 만료일 입력이 의미가 없으므로 잠근다.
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
  const initials = fullName
    ? ((user.lastName?.[0] ?? "") + (user.firstName?.[0] ?? "")).toUpperCase()
    : "?";

  const visaDday = daysUntil(user.visaExpire);
  const topikDday = daysUntil(user.topikExpire);

  // ---------------- Avatar ----------------
  function handleAvatarClick() {
    fileInputRef.current?.click();
  }

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // cho phép chọn lại cùng 1 file lần sau
    if (!file) return;

    setAvatarUploading(true);
    setAvatarError(null);
    setAvatarSuccess(false);
    setAvatarFailed(false);

    try {
      const newAvatarUrl = await uploadAvatar(file);
      setProfile((prev) => ({ ...prev, avatarUrl: newAvatarUrl }));
      setAvatarSuccess(true);
      setTimeout(() => setAvatarSuccess(false), 3000);
    } catch (err) {
      setAvatarError(err.message ?? "아바타 업로드 실패");
    } finally {
      setAvatarUploading(false);
    }
  }

  // ---------------- Info ----------------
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
      setEditingInfo(false);
    } catch (err) {
      setInfoError(err.message ?? "이름 수정 실패");
    } finally {
      setInfoSaving(false);
    }
  }

  // ---------------- Visa ----------------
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
      setEditingVisa(false);
    } catch (err) {
      setVisaError(err.message ?? "비자 정보 수정 실패");
    } finally {
      setVisaSaving(false);
    }
  }

  // ---------------- Study ----------------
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
      // TOPIK 없음으로 바꾸면 이미 입력해둔 만료일도 함께 초기화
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

  // ---------------- Đổi mật khẩu ----------------
  function openPasswordModal() {
    setPasswordForm(EMPTY_PASSWORD_FORM);
    setPasswordError(null);
    setShowPasswordModal(true);
  }

  function closePasswordModal() {
    if (passwordSaving) return; // tránh đóng modal giữa lúc đang gọi API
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
      // Thông báo thành công tự ẩn sau vài giây
      setTimeout(() => setPasswordSuccess(null), 4000);
    } catch (err) {
      setPasswordError(err.message ?? "비밀번호 변경 실패");
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F3EA] text-[#212A3B] font-sans">
      {/* ---------------- NAVBAR ---------------- */}
      <header className="sticky top-0 z-20 border-b border-[#E3DAC4] bg-[#F7F3EA]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[720px] items-center gap-3 px-5">
          <a
            href="/home"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#E3DAC4] bg-white/70 text-[#1F2A44] hover:bg-white"
          >
            <Icon.arrowLeft className="h-4.5 w-4.5" />
          </a>

          <h1 className="font-serif text-lg tracking-tight text-[#1F2A44]">
            Home
          </h1>
        </div>
      </header>

      <div className="mx-auto max-w-[720px] px-5 py-8">
        {loadError && (
          <div className="mb-5 rounded-2xl border border-[#E7B8A6] bg-[#FBEEE8] px-5 py-3 text-sm text-[#C1502E]">
            {loadError}
          </div>
        )}

        {passwordSuccess && (
          <div className="mb-5 rounded-2xl border border-[#BFDBCF] bg-[#EAF5EF] px-5 py-3 text-sm text-[#3E7A5D]">
            {passwordSuccess}
          </div>
        )}

        {/* --- Student card + avatar upload --- */}
        <div className="overflow-hidden rounded-2xl border border-[#E3DAC4] bg-[#1F2A44] text-[#F7F3EA] shadow-sm">
          <div className="px-5 pt-4 text-[11px] font-mono uppercase tracking-widest text-[#B7C4D9]">
            학생증
          </div>

          <div className="flex items-center gap-4 px-5 pb-4 pt-3">
            <button
              type="button"
              onClick={handleAvatarClick}
              disabled={avatarUploading}
              className="group relative h-16 w-16 shrink-0 disabled:cursor-wait"
              title="아바타 변경"
            >
              {user.avatarUrl && !avatarFailed ? (
                <img
                  src={user.avatarUrl}
                  alt={fullName || "avatar"}
                  className="h-16 w-16 rounded-xl object-cover ring-1 ring-[#3C4B6E]"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <div className="grid h-16 w-16 place-items-center rounded-xl bg-[#6E9C8F] font-serif text-xl text-white">
                  {initials}
                </div>
              )}
              <span
                className={`absolute inset-0 grid place-items-center rounded-xl bg-black/50 transition-opacity ${
                  avatarUploading
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100"
                }`}
              >
                {avatarUploading ? (
                  <Icon.spinner className="h-6 w-6 animate-spin text-white" />
                ) : (
                  <Icon.camera className="h-5 w-5 text-white" />
                )}
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />

            <div className="min-w-0">
              <p className="truncate font-serif text-lg leading-tight">
                {isLoading
                  ? "불러오는 중..."
                  : loadError
                    ? "불러오지 못함"
                    : fullName || "데이터 없음"}
              </p>
              {avatarUploading && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#B7C4D9]">
                  <Icon.spinner className="h-3 w-3 animate-spin" />
                  아바타 업로드 중...
                </p>
              )}
              {avatarSuccess && !avatarUploading && (
                <p className="mt-1 text-xs text-[#9ED3BF]">
                  아바타가 변경되었습니다
                </p>
              )}
              {avatarError && (
                <p className="mt-1 text-xs text-[#F0A98F]">{avatarError}</p>
              )}
            </div>
          </div>

          <div className="h-1.5 w-full bg-[#6E9C8F]" />
        </div>

        {/* --- Nút đổi mật khẩu — ngay trên khối 기본 정보 --- */}
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={openPasswordModal}
            className="flex items-center gap-1.5 rounded-full border border-[#E3DAC4] bg-white/80 px-4 py-2 text-xs font-medium text-[#1F2A44] hover:bg-white"
          >
            <Icon.lock className="h-3.5 w-3.5" /> 비밀번호 변경
          </button>
        </div>

        {/* --- Info (이름) --- */}
        <div className="mt-2 rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9A927C]">
              기본 정보
            </h4>
            <EditControls
              editing={editingInfo}
              saving={infoSaving}
              onEdit={startEditInfo}
              onSave={saveInfo}
              onCancel={() => setEditingInfo(false)}
            />
          </div>

          {infoError && (
            <p className="mb-2 text-xs text-[#C1502E]">{infoError}</p>
          )}

          {editingInfo ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-[#8B8471]">
                성 (Last name)
                <input
                  type="text"
                  value={infoForm.lastName}
                  onChange={(e) =>
                    setInfoForm((f) => ({ ...f, lastName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3DAC4] bg-[#F7F3EA] px-3 py-2 text-sm text-[#212A3B]"
                />
              </label>
              <label className="text-xs text-[#8B8471]">
                이름 (First name)
                <input
                  type="text"
                  value={infoForm.firstName}
                  onChange={(e) =>
                    setInfoForm((f) => ({ ...f, firstName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3DAC4] bg-[#F7F3EA] px-3 py-2 text-sm text-[#212A3B]"
                />
              </label>
            </div>
          ) : (
            <p className="font-serif text-base text-[#1F2A44]">
              {fullName || "데이터 없음"}
            </p>
          )}
        </div>

        {/* --- Visa info --- */}
        <div className="mt-4 rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Icon.visa className="h-4 w-4 text-[#6E9C8F]" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9A927C]">
                비자 정보
              </h4>
            </div>
            <EditControls
              editing={editingVisa}
              saving={visaSaving}
              onEdit={startEditVisa}
              onSave={saveVisa}
              onCancel={() => setEditingVisa(false)}
            />
          </div>

          {visaError && (
            <p className="mb-2 text-xs text-[#C1502E]">{visaError}</p>
          )}

          {editingVisa ? (
            <div className="space-y-3">
              <select
                value={visaForm.visa}
                onChange={(e) =>
                  setVisaForm((f) => ({ ...f, visa: e.target.value }))
                }
                className="w-full rounded-lg border border-[#E3DAC4] bg-[#F7F3EA] px-3 py-2 text-sm text-[#212A3B]"
              >
                <option value="">비자 종류 선택</option>
                {Object.entries(VISA_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={visaForm.visaExpire ?? ""}
                onChange={(e) =>
                  setVisaForm((f) => ({ ...f, visaExpire: e.target.value }))
                }
                className="w-full rounded-lg border border-[#E3DAC4] bg-[#F7F3EA] px-3 py-2 text-sm text-[#212A3B]"
              />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="font-serif text-base text-[#1F2A44]">
                  {isLoading
                    ? "불러오는 중..."
                    : (VISA_LABELS[user.visa] ?? user.visa ?? "데이터 없음")}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F3EA] px-3 py-2">
                <span className="text-xs text-[#8B8471]">비자 만료일</span>
                <span className="font-mono text-sm text-[#212A3B]">
                  {user.visaExpire ?? "—"}
                </span>
              </div>

              {visaDday !== null && (
                <p
                  className={`mt-2 text-right text-xs font-medium ${
                    visaDday <= 30 ? "text-[#C1502E]" : "text-[#6E9C8F]"
                  }`}
                >
                  {visaDday >= 0
                    ? `${visaDday}일 남음`
                    : `${Math.abs(visaDday)}일 지남 (만료)`}
                </p>
              )}
            </>
          )}
        </div>

        {/* --- TOPIK & GPA info --- */}
        <div className="mt-4 rounded-2xl border border-[#E3DAC4] bg-white/80 p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Icon.chart className="h-4 w-4 text-[#6E9C8F]" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9A927C]">
                학업 정보
              </h4>
            </div>
            <EditControls
              editing={editingStudy}
              saving={studySaving}
              onEdit={startEditStudy}
              onSave={saveStudy}
              onCancel={() => setEditingStudy(false)}
            />
          </div>

          {studyError && (
            <p className="mb-2 text-xs text-[#C1502E]">{studyError}</p>
          )}

          {editingStudy ? (
            <div className="space-y-3">
              <select
                value={studyForm.topikLevel}
                onChange={(e) => handleStudyTopikLevelChange(e.target.value)}
                className="w-full rounded-lg border border-[#E3DAC4] bg-[#F7F3EA] px-3 py-2 text-sm text-[#212A3B]"
              >
                <option value="">TOPIK 등급 선택</option>
                {Object.entries(TOPIK_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={studyForm.topikExpire ?? ""}
                onChange={(e) =>
                  setStudyForm((f) => ({ ...f, topikExpire: e.target.value }))
                }
                disabled={isTopikUnknown}
                className={`w-full rounded-lg border border-[#E3DAC4] bg-[#F7F3EA] px-3 py-2 text-sm text-[#212A3B] ${
                  isTopikUnknown
                    ? "cursor-not-allowed bg-[#EDE7D6] text-[#9A927C]"
                    : ""
                }`}
              />
              {isTopikUnknown && (
                <p className="text-xs text-[#9A927C]">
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
                className="w-full rounded-lg border border-[#E3DAC4] bg-[#F7F3EA] px-3 py-2 text-sm text-[#212A3B]"
              />

              <select
                value={studyForm.academicYear}
                onChange={(e) =>
                  setStudyForm((f) => ({ ...f, academicYear: e.target.value }))
                }
                className="w-full rounded-lg border border-[#E3DAC4] bg-[#F7F3EA] px-3 py-2 text-sm text-[#212A3B]"
              >
                <option value="">학년 선택</option>
                {Object.entries(ACADEMIC_YEAR_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2 text-sm text-[#3C4557] px-1">
                <input
                  type="checkbox"
                  checked={studyForm.certifiedUniversity}
                  onChange={(e) =>
                    setStudyForm((f) => ({
                      ...f,
                      certifiedUniversity: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-[#E3DAC4] accent-[#1F2A44]"
                />
                재학 중인 대학이 인증된 대학입니다
              </label>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#3C4557]">TOPIK 등급</span>
                <span className="font-serif text-sm text-[#1F2A44]">
                  {TOPIK_LABELS[user.topikLevel] ?? user.topikLevel ?? "없음"}
                </span>
              </div>

              {user.topikExpire && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F3EA] px-3 py-2">
                  <span className="text-xs text-[#8B8471]">자격 만료일</span>
                  <span className="font-mono text-sm text-[#212A3B]">
                    {user.topikExpire}
                  </span>
                </div>
              )}
              {topikDday !== null && (
                <p
                  className={`mt-2 text-right text-xs font-medium ${
                    topikDday <= 30 ? "text-[#C1502E]" : "text-[#6E9C8F]"
                  }`}
                >
                  {topikDday >= 0
                    ? `${topikDday}일 남음`
                    : `${Math.abs(topikDday)}일 지남 (만료)`}
                </p>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-[#E3DAC4] pt-4">
                <span className="text-sm text-[#3C4557]">평점 (GPA)</span>
                <span className="font-serif text-2xl text-[#1F2A44]">
                  {user.gpa?.toFixed(2) ?? "—"}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E3DAC4] pt-4">
                <span className="text-sm text-[#3C4557]">학년</span>
                <span className="font-serif text-sm text-[#1F2A44]">
                  {ACADEMIC_YEAR_LABELS[user.academicYear] ??
                    user.academicYear ??
                    "없음"}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="text-sm text-[#3C4557]">대학 인증 여부</span>
                <span
                  className={`text-xs font-medium ${
                    user.certifiedUniversity
                      ? "text-[#6E9C8F]"
                      : "text-[#9A927C]"
                  }`}
                >
                  {user.certifiedUniversity ? "인증됨" : "미인증"}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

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
    </div>
  );
}
