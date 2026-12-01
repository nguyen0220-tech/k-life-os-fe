// src/pages/AuthPage.jsx
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import {
  login,
  register,
  checkExisting,
  findAccount,
  requestFindPassword,
  CHECK_EXISTING_TYPE,
  openGoogleLoginPopup,
  API_ORIGIN,
} from "../api/authApi";
import {
  VISA_OPTIONS,
  TOPIK_OPTIONS,
  ACADEMIC_YEAR_OPTIONS,
} from "../constants/enums";
import { decodeJwtPayload } from "../components/jwt";
import { Icon } from "../components/icons";
import { BrandLogo } from "../components/Brand";

const initialFormState = {
  username: "",
  password: "",
  confirmPassword: "",
  email: "",
  phone: "",
  firstName: "",
  lastName: "",
  visa: "",
  visaExpire: "",
  topikLevel: "",
  topikExpire: "",
  gpa: "",
  academicYear: "",
  certifiedUniversity: false,
};

const initialCheckState = {
  username: null, // { checking: boolean, available: boolean | null, message: string }
  email: null,
  phone: null,
};

const initialFindState = {
  email: "",
};

const initialFindPasswordState = {
  username: "",
  email: "",
};

// ===== Theme (nút góc trên bên phải chuyển qua lại) =====
const THEMES = {
  orange: {
    accent: "#c9683a",
    soft: "rgba(201, 104, 58, 0.1)",
    tint: "rgba(38, 24, 14, 0.5)",
  },
  pink: {
    accent: "#b8405f",
    soft: "rgba(184, 64, 95, 0.1)",
    tint: "rgba(38, 16, 24, 0.5)",
  },
};

// Font cho tiêu đề "Welcome Back". Có thể chuyển dòng @import này sang
// <head> của index.html (dạng thẻ <link>) nếu muốn tải font sớm hơn.
const HEADING_FONT_CSS = `@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500&display=swap');`;

// ===== Shared light theme classes (màu nhấn lấy từ biến --accent) =====
const inputClass =
  "w-full px-4 py-3 rounded-xl bg-white/70 border border-black/10 text-[#2a2118] placeholder-[#9a9189] text-sm outline-none transition-colors focus:border-[var(--accent)] focus:bg-white";
const disabledInputClass =
  "bg-black/[0.03] text-[#b0a89f] cursor-not-allowed border-black/5";
const primaryBtnClass =
  "mt-2 px-4 py-3 rounded-xl font-semibold text-sm text-white bg-[var(--accent)] hover:brightness-110 transition disabled:opacity-60 active:scale-[0.98]";
const secondaryLinkClass =
  "text-sm text-[#7a7168] hover:text-[var(--accent)] text-center transition-colors flex items-center justify-center gap-1";
const checkBtnClass =
  "px-4 py-3 text-sm font-medium text-[var(--accent)] border border-[var(--accent)] rounded-xl hover:bg-[var(--accent-soft)] whitespace-nowrap disabled:opacity-50 transition-colors";
const fieldIconClass =
  "absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9a9189] pointer-events-none";
const socialBtnClass =
  "flex items-center justify-center gap-2 py-3 rounded-xl bg-white/70 border border-black/10 text-sm font-semibold text-[#2a2118] hover:bg-white transition-colors disabled:opacity-60";

// Role -> đường dẫn điều hướng sau khi đăng nhập thành công
const ROLE_REDIRECT = {
  ROLE_ADMIN: "/admin",
  ROLE_USER: "/home",
};

// Ô nhập có nhãn nổi lên viền trên khi đang focus hoặc đã có nội dung.
// Khai báo ngoài AuthPage để input không bị remount (mất focus) mỗi lần gõ.
function FloatingField({
  icon: LeadIcon,
  label,
  name,
  type = "text",
  value,
  onChange,
  right = null,
  autoComplete,
}) {
  const [focused, setFocused] = useState(false);
  const floated = focused || value !== "";

  return (
    <div className="relative">
      <LeadIcon className={fieldIconClass} />
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={floated ? "" : label}
        autoComplete={autoComplete}
        className={`${inputClass} pl-10 ${right ? "pr-11" : ""}`}
        required
      />
      <span
        className={`pointer-events-none absolute left-9 -top-2 px-1.5 text-xs font-medium bg-[#faf7f2] text-[var(--accent)] transition-opacity duration-150 ${
          floated ? "opacity-100" : "opacity-0"
        }`}
      >
        {label}
      </span>
      {right}
    </div>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialMode =
    searchParams.get("mode") === "register" ? "register" : "login";

  const [mode, setMode] = useState(initialMode); // "login" | "register" | "find" | "findPassword"
  const [formData, setFormData] = useState(initialFormState);
  const [checkResults, setCheckResults] = useState(initialCheckState);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Google login (popup)
  const [socialLoading, setSocialLoading] = useState(false);
  const popupRef = useRef(null);

  // 계정(아이디) 찾기 전용 상태
  const [findData, setFindData] = useState(initialFindState);
  const [findLoading, setFindLoading] = useState(false);
  const [findError, setFindError] = useState("");
  const [findSuccessMessage, setFindSuccessMessage] = useState("");

  // 비밀번호 찾기(재설정 요청) 전용 상태
  const [findPasswordData, setFindPasswordData] = useState(
    initialFindPasswordState,
  );
  const [findPasswordLoading, setFindPasswordLoading] = useState(false);
  const [findPasswordError, setFindPasswordError] = useState("");
  const [findPasswordSuccessMessage, setFindPasswordSuccessMessage] =
    useState("");

  // Theme + hiện/ẩn mật khẩu
  const [themeKey, setThemeKey] = useState("orange");
  const [showPassword, setShowPassword] = useState(false);
  const theme = THEMES[themeKey];
  const nextThemeKey = themeKey === "orange" ? "pink" : "orange";

  const today = new Date().toISOString().split("T")[0];
  const isTopikUnknown = formData.topikLevel === "UNKNOW";
  // 비자 자체가 학업(GPA/학년) 정보와 무관한 경우 (어학연수 비자, 기타)
  const isVisaAcademicRestricted =
    formData.visa === "D_4_1" || formData.visa === "OTHER";
  // GPA는 위 비자 조건에 더해, TOPIK 등급을 "기타/모름"으로 선택한 경우에도 입력받지 않는다.
  const isGpaRestricted = isVisaAcademicRestricted || isTopikUnknown;

  // Lưu token + điều hướng theo role. Dùng chung cho đăng nhập thường và Google.
  const completeLogin = (accessToken, username) => {
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("username", username);

    // accessToken 안에 role이 들어있으므로 여기서 바로 디코딩해서 사용
    const payload = decodeJwtPayload(accessToken);
    const role = payload?.role;

    if (role) {
      localStorage.setItem("role", role);
    }

    // role에 맞는 페이지로 이동. 알 수 없는 role이면 기본적으로 /home
    navigate(ROLE_REDIRECT[role] || "/home");
  };

  // Nhận kết quả đăng nhập Google từ popup (BE gọi window.opener.postMessage)
  useEffect(() => {
    if (!socialLoading) return;

    const handleMessage = (event) => {
      // Chỉ nhận message từ backend và từ đúng popup vừa mở
      if (event.origin !== API_ORIGIN) return;
      if (event.source !== popupRef.current) return;

      const res = event.data;
      if (!res || typeof res !== "object") return;

      if (res.success && res.data?.accessToken) {
        completeLogin(res.data.accessToken, res.data.username);
      } else {
        setError(res.message || "구글 로그인에 실패했습니다.");
      }

      popupRef.current?.close();
      popupRef.current = null;
      setSocialLoading(false);
    };

    // Không đọc được popup.closed (COOP của Google chặn), nên chỉ đặt
    // timeout dự phòng để thoát trạng thái "đang đăng nhập".
    const timer = setTimeout(
      () => {
        popupRef.current = null;
        setSocialLoading(false);
      },
      3 * 60 * 1000,
    );

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socialLoading]);

  // Đóng popup nếu rời khỏi trang khi đang đăng nhập
  useEffect(() => {
    return () => {
      popupRef.current?.close();
    };
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => {
      const next = { ...prev, [name]: type === "checkbox" ? checked : value };
      if (name === "topikLevel" && value === "UNKNOW") {
        next.topikExpire = "";
        next.gpa = "";
      }
      if (name === "visa" && (value === "D_4_1" || value === "OTHER")) {
        next.gpa = "";
        next.academicYear = "";
      }
      return next;
    });

    if (checkResults[name]) {
      setCheckResults((prev) => ({ ...prev, [name]: null }));
    }

    setError("");
  };

  const handleFindChange = (e) => {
    const { name, value } = e.target;
    setFindData((prev) => ({ ...prev, [name]: value }));
    setFindError("");
    setFindSuccessMessage("");
  };

  const handleFindPasswordChange = (e) => {
    const { name, value } = e.target;
    setFindPasswordData((prev) => ({ ...prev, [name]: value }));
    setFindPasswordError("");
    setFindPasswordSuccessMessage("");
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setError("");
    setSuccessMessage("");
    setFormData(initialFormState);
    setCheckResults(initialCheckState);
    setFindData(initialFindState);
    setFindError("");
    setFindSuccessMessage("");
    setFindPasswordData(initialFindPasswordState);
    setFindPasswordError("");
    setFindPasswordSuccessMessage("");
    setShowPassword(false);
  };

  const handleCheckDuplicate = async (field) => {
    const value = formData[field];

    if (!value) {
      setCheckResults((prev) => ({
        ...prev,
        [field]: {
          checking: false,
          available: false,
          message: "값을 입력해주세요.",
        },
      }));
      return;
    }

    setCheckResults((prev) => ({
      ...prev,
      [field]: { checking: true, available: null, message: "" },
    }));

    try {
      const { available, message } = await checkExisting(
        CHECK_EXISTING_TYPE[field],
        value,
      );

      setCheckResults((prev) => ({
        ...prev,
        [field]: { checking: false, available, message },
      }));
    } catch (err) {
      setCheckResults((prev) => ({
        ...prev,
        [field]: {
          checking: false,
          available: false,
          message: err.message || "중복 확인에 실패했습니다.",
        },
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (mode === "register" && formData.password !== formData.confirmPassword) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const result = await login(formData.username, formData.password);
        const { accessToken, username } = result.data;
        completeLogin(accessToken, username);
      } else {
        const result = await register({
          username: formData.username,
          password: formData.password,
          email: formData.email,
          phone: formData.phone,
          firstName: formData.firstName,
          lastName: formData.lastName,
          visa: formData.visa,
          visaExpire: formData.visaExpire,
          topikLevel: formData.topikLevel,
          topikExpire:
            formData.topikLevel === "UNKNOW" ? null : formData.topikExpire,
          gpa:
            isGpaRestricted || formData.gpa === ""
              ? null
              : parseFloat(formData.gpa),
          academicYear: isVisaAcademicRestricted ? null : formData.academicYear,
          certifiedUniversity: formData.certifiedUniversity,
        });
        // 서버가 반환한 message 그대로 표시 (success:true인 경우만 여기 도달)
        setSuccessMessage(result.message);
        setFormData(initialFormState);
        setCheckResults(initialCheckState);
        setMode("login");
      }
    } catch (err) {
      // success:false인 경우 authApi에서 throw한 result.message가 여기로 온다
      setError(err.message || "오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  // Đăng nhập social: mở popup tới backend, kết quả trả về qua postMessage
  // (xem useEffect lắng nghe "message" ở trên).
  const handleSocialLogin = (provider) => {
    setSuccessMessage("");
    setError("");

    if (provider !== "Google") {
      setError(`${provider} 로그인은 아직 지원되지 않습니다.`);
      return;
    }

    const popup = openGoogleLoginPopup();

    if (!popup) {
      setError("팝업이 차단되었습니다. 팝업 허용 후 다시 시도해주세요.");
      return;
    }

    popupRef.current = popup;
    setSocialLoading(true);
  };

  const handleFindSubmit = async (e) => {
    e.preventDefault();
    setFindError("");
    setFindSuccessMessage("");

    if (!findData.email) {
      setFindError("이메일을 입력해주세요.");
      return;
    }

    setFindLoading(true);
    try {
      // authApi.findAccount(email) -> { success, message }
      const result = await findAccount(findData.email);
      setFindSuccessMessage(
        result.message || "입력하신 이메일로 계정 정보를 전송했습니다.",
      );
      setFindData(initialFindState);
    } catch (err) {
      setFindError(
        err.message || "계정을 찾을 수 없습니다. 다시 시도해주세요.",
      );
    } finally {
      setFindLoading(false);
    }
  };

  // 비밀번호 찾기: request 단계만 처리. 인증번호 확인 및 재설정은
  // 이메일로 전송된 링크를 통해 FindAccountPage(?type=password)에서 진행한다.
  const handleFindPasswordSubmit = async (e) => {
    e.preventDefault();
    setFindPasswordError("");
    setFindPasswordSuccessMessage("");

    if (!findPasswordData.username || !findPasswordData.email) {
      setFindPasswordError("아이디와 이메일을 모두 입력해주세요.");
      return;
    }

    setFindPasswordLoading(true);
    try {
      const result = await requestFindPassword(
        findPasswordData.username,
        findPasswordData.email,
      );
      setFindPasswordSuccessMessage(
        result.message ||
          "입력하신 이메일로 인증번호를 전송했습니다. 메일함을 확인해주세요.",
      );
      setFindPasswordData(initialFindPasswordState);
    } catch (err) {
      setFindPasswordError(
        err.message || "인증번호 발송에 실패했습니다. 다시 시도해주세요.",
      );
    } finally {
      setFindPasswordLoading(false);
    }
  };

  const renderCheckMessage = (field) => {
    const result = checkResults[field];
    if (!result || result.checking) return null;

    const ResultIcon = result.available ? Icon.check : Icon.alert;

    return (
      <p
        className={`flex items-center gap-1 text-xs px-1 ${
          result.available ? "text-green-600" : "text-red-600"
        }`}
      >
        <ResultIcon className="w-3.5 h-3.5 shrink-0" />
        {result.message}
      </p>
    );
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden px-4 pt-20 pb-12 sm:py-12 flex flex-col items-center justify-center"
      style={{
        "--accent": theme.accent,
        "--accent-soft": theme.soft,
      }}
    >
      {/* font tiêu đề */}
      <style>{HEADING_FONT_CSS}</style>

      {/* background: giữ ảnh nền cũ, phủ lớp màu nhạt đổi theo theme */}
      <div
        className="fixed inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/auth-background.png')" }}
      />
      <div
        className="fixed inset-0 transition-colors duration-700"
        style={{ backgroundColor: theme.tint }}
      />

      {/* brand (góc trên trái) */}
      <Link
        to="/"
        className="absolute left-5 top-5 z-10 flex items-center gap-2 text-lg font-bold text-white/90"
      >
        <BrandLogo />
        KLifeOS
      </Link>

      {/* nút chuyển giao diện (góc trên phải) */}
      <button
        type="button"
        onClick={() => setThemeKey(nextThemeKey)}
        aria-label="테마 변경"
        title="테마 변경"
        className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/70 backdrop-blur transition hover:scale-105 active:scale-95"
      >
        <span
          className="block h-4 w-4 rounded-full transition-colors duration-500"
          style={{ backgroundColor: THEMES[nextThemeKey].accent }}
        />
      </button>

      {/* ===== Auth card ===== */}
      <div
        className={`relative z-10 w-full rounded-2xl border border-black/5 bg-[#faf7f2]/95 p-6 sm:p-8 shadow-[0_16px_40px_-20px_rgba(0,0,0,0.5)] ${
          mode === "register" ? "max-w-xl" : "max-w-md"
        }`}
      >
        {mode === "login" && (
          <div className="flex flex-col items-center text-center mb-6">
            <Icon.sunrise className="w-12 h-12 mb-4" />
            <h1
              className="text-4xl sm:text-[2.75rem] leading-none tracking-tight text-[#17110b]"
              style={{ fontFamily: "'Fraunces', serif", fontWeight: 600 }}
            >
              Welcome{" "}
              <span
                className="italic pr-1"
                style={{
                  fontWeight: 500,
                  backgroundImage:
                    "linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 45%, #f2b872))",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                Back
              </span>
            </h1>
            <span className="mt-3 block h-1 w-10 rounded-full bg-[var(--accent)] opacity-80" />
            <p className="mt-3 text-sm text-[#6b625a]">
              로그인하려면 정보를 입력해주세요.
            </p>
          </div>
        )}

        {mode === "register" && (
          <div className="flex flex-col items-center text-center mb-6">
            <Icon.sunrise className="w-12 h-12 mb-4" />
            <h1 className="text-3xl font-bold text-[#17110b]">회원가입</h1>
            <p className="mt-1 text-sm text-[#6b625a]">
              가입하려면 정보를 입력해주세요.
            </p>
          </div>
        )}

        {mode === "find" && (
          <div className="mb-6 border-b border-black/10 pb-3">
            <h2 className="text-lg font-bold text-[#17110b] flex items-center gap-2">
              <Icon.search className="w-4.5 h-4.5 text-[var(--accent)]" />
              계정 찾기
            </h2>
            <p className="text-sm text-[#6b625a] mt-1">
              가입 시 등록한 이메일을 입력해주세요.
            </p>
          </div>
        )}

        {mode === "findPassword" && (
          <div className="mb-6 border-b border-black/10 pb-3">
            <h2 className="text-lg font-bold text-[#17110b] flex items-center gap-2">
              <Icon.unlock className="w-4.5 h-4.5 text-[var(--accent)]" />
              비밀번호 재설정
            </h2>
            <p className="text-sm text-[#6b625a] mt-1">
              가입 시 등록한 아이디와 이메일을 입력해주세요.
            </p>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 px-4 py-2 bg-green-500/10 text-green-700 text-sm rounded-lg flex items-center gap-2">
            <Icon.check className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 px-4 py-2 bg-red-500/10 text-red-600 text-sm rounded-lg flex items-center gap-2">
            <Icon.alert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {mode === "login" && (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <FloatingField
              icon={Icon.user}
              label="아이디"
              name="username"
              value={formData.username}
              onChange={handleChange}
              autoComplete="username"
            />
            <FloatingField
              icon={Icon.lock}
              label="비밀번호"
              name="password"
              type={showPassword ? "text" : "password"}
              value={formData.password}
              onChange={handleChange}
              autoComplete="current-password"
              right={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "비밀번호 숨기기" : "비밀번호 표시"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9a9189] hover:text-[var(--accent)] transition-colors"
                >
                  {showPassword ? (
                    <Icon.eyeOff className="w-5 h-5" />
                  ) : (
                    <Icon.eye className="w-5 h-5" />
                  )}
                </button>
              }
            />

            <button
              type="submit"
              disabled={loading}
              className={primaryBtnClass}
            >
              {loading ? "로그인 중..." : "로그인"}
            </button>

            <div className="flex items-center gap-3 text-xs text-[#9a9189]">
              <span className="h-px flex-1 bg-black/10" />
              또는 다음으로 계속
              <span className="h-px flex-1 bg-black/10" />
            </div>

            <button
              type="button"
              onClick={() => handleSocialLogin("Google")}
              className={socialBtnClass}
            >
              <Icon.google className="w-4 h-4" />
              {socialLoading ? "Google 로그인 중..." : "Google로 계속하기"}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-xs text-[#7a7168]">
              <button
                type="button"
                onClick={() => switchMode("findPassword")}
                className="font-semibold text-[#2a2118] hover:text-[var(--accent)] transition-colors"
              >
                비밀번호를 잊으셨나요?
              </button>
              <span>
                계정이 없으신가요?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className="font-semibold text-[#2a2118] hover:text-[var(--accent)] transition-colors"
                >
                  회원가입
                </button>
              </span>
            </div>

            <button
              type="button"
              onClick={() => switchMode("find")}
              className="text-xs text-[#7a7168] hover:text-[var(--accent)] text-center transition-colors"
            >
              아이디를 잊으셨나요?
            </button>
          </form>
        )}

        {mode === "register" && (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Icon.user className={fieldIconClass} />
                <input
                  type="text"
                  name="lastName"
                  placeholder="성"
                  value={formData.lastName}
                  onChange={handleChange}
                  className={`${inputClass} pl-10`}
                  required
                />
              </div>
              <div className="relative">
                <Icon.user className={fieldIconClass} />
                <input
                  type="text"
                  name="firstName"
                  placeholder="이름"
                  value={formData.firstName}
                  onChange={handleChange}
                  className={`${inputClass} pl-10`}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <div className="relative flex-1 min-w-[10rem]">
                  <Icon.user className={fieldIconClass} />
                  <input
                    type="text"
                    name="username"
                    placeholder="아이디"
                    value={formData.username}
                    onChange={handleChange}
                    className={`${inputClass} pl-10`}
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleCheckDuplicate("username")}
                  disabled={checkResults.username?.checking}
                  className={checkBtnClass}
                >
                  {checkResults.username?.checking ? "확인 중..." : "중복 확인"}
                </button>
              </div>
              {renderCheckMessage("username")}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Icon.lock className={fieldIconClass} />
                <input
                  type="password"
                  name="password"
                  placeholder="비밀번호"
                  value={formData.password}
                  onChange={handleChange}
                  className={`${inputClass} pl-10`}
                  required
                />
              </div>
              <div className="relative">
                <Icon.lock className={fieldIconClass} />
                <input
                  type="password"
                  name="confirmPassword"
                  placeholder="비밀번호 확인"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`${inputClass} pl-10`}
                  required
                />
              </div>
            </div>

            <p className="text-xs text-[#7a7168] px-1 leading-relaxed -mt-2">
              비밀번호는 8자 이상이며 숫자와 특수문자(!, @, #, $, %)를 포함해야
              합니다.
            </p>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <div className="relative flex-1 min-w-[10rem]">
                  <Icon.mail className={fieldIconClass} />
                  <input
                    type="email"
                    name="email"
                    placeholder="이메일"
                    value={formData.email}
                    onChange={handleChange}
                    className={`${inputClass} pl-10`}
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleCheckDuplicate("email")}
                  disabled={checkResults.email?.checking}
                  className={checkBtnClass}
                >
                  {checkResults.email?.checking ? "확인 중..." : "중복 확인"}
                </button>
              </div>
              {renderCheckMessage("email")}
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap sm:flex-nowrap gap-2">
                <div className="relative flex-1 min-w-[10rem]">
                  <Icon.phone className={fieldIconClass} />
                  <input
                    type="tel"
                    name="phone"
                    placeholder="휴대폰 번호 (- 없이 숫자만)"
                    value={formData.phone}
                    onChange={handleChange}
                    className={`${inputClass} pl-10`}
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleCheckDuplicate("phone")}
                  disabled={checkResults.phone?.checking}
                  className={checkBtnClass}
                >
                  {checkResults.phone?.checking ? "확인 중..." : "중복 확인"}
                </button>
              </div>
              {renderCheckMessage("phone")}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Icon.visa className={fieldIconClass} />
                <select
                  name="visa"
                  value={formData.visa}
                  onChange={handleChange}
                  className={`${inputClass} pl-10 appearance-none`}
                  required
                >
                  <option value="" disabled className="bg-white text-[#2a2118]">
                    비자 종류
                  </option>
                  {VISA_OPTIONS.map((v) => (
                    <option
                      key={v.value}
                      value={v.value}
                      className="bg-white text-[#2a2118]"
                    >
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <Icon.calendar className={fieldIconClass} />
                <input
                  type="date"
                  name="visaExpire"
                  min={today}
                  value={formData.visaExpire}
                  onChange={handleChange}
                  className={`${inputClass} pl-10`}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Icon.book className={fieldIconClass} />
                <select
                  name="topikLevel"
                  value={formData.topikLevel}
                  onChange={handleChange}
                  className={`${inputClass} pl-10 appearance-none`}
                  required
                >
                  <option value="" disabled className="bg-white text-[#2a2118]">
                    TOPIK 등급
                  </option>
                  {TOPIK_OPTIONS.map((t) => (
                    <option
                      key={t.value}
                      value={t.value}
                      className="bg-white text-[#2a2118]"
                    >
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <Icon.calendar className={fieldIconClass} />
                <input
                  type="date"
                  name="topikExpire"
                  min={today}
                  value={formData.topikExpire}
                  onChange={handleChange}
                  disabled={isTopikUnknown}
                  placeholder="TOPIK 유효기간"
                  className={`${inputClass} pl-10 ${
                    isTopikUnknown ? disabledInputClass : ""
                  }`}
                  required={!isTopikUnknown}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="relative">
                <Icon.chart className={fieldIconClass} />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="4.5"
                  name="gpa"
                  placeholder="GPA (0.0 ~ 4.5)"
                  value={formData.gpa}
                  onChange={handleChange}
                  disabled={isGpaRestricted}
                  className={`${inputClass} pl-10 ${
                    isGpaRestricted ? disabledInputClass : ""
                  }`}
                />
              </div>
              {isGpaRestricted && (
                <p className="text-xs text-[var(--accent)] px-1">
                  {isVisaAcademicRestricted
                    ? "해당 비자는 GPA 입력이 필요하지 않습니다"
                    : "TOPIK 등급이 기타/모름인 경우 GPA 입력이 필요하지 않습니다"}
                </p>
              )}
            </div>

            <div className="relative">
              <Icon.graduationCap className={fieldIconClass} />
              <select
                name="academicYear"
                value={formData.academicYear}
                onChange={handleChange}
                disabled={isVisaAcademicRestricted}
                className={`${inputClass} pl-10 appearance-none ${
                  isVisaAcademicRestricted ? disabledInputClass : ""
                }`}
                required={!isVisaAcademicRestricted}
              >
                <option value="" disabled className="bg-white text-[#2a2118]">
                  {isVisaAcademicRestricted
                    ? "해당 비자는 학년 선택이 필요하지 않습니다"
                    : "학년"}
                </option>
                {ACADEMIC_YEAR_OPTIONS.map((a) => (
                  <option
                    key={a.value}
                    value={a.value}
                    className="bg-white text-[#2a2118]"
                  >
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-sm text-[#4a4239] px-1 select-none cursor-pointer">
              <input
                type="checkbox"
                name="certifiedUniversity"
                checked={formData.certifiedUniversity}
                onChange={handleChange}
                className="w-4 h-4 rounded border-black/20 accent-[var(--accent)]"
              />
              <Icon.building className="w-4 h-4 text-[var(--accent)] shrink-0" />
              인증대학에 재학 중입니다
            </label>

            <p className="text-xs text-[#7a7168] px-1 leading-relaxed">
              인증대학이란 정부가 정한 교육 및 유학생 관리 기준을 충족한 대학을
              의미합니다. 인증대학 여부는 외국인 유학생의 시간제취업 가능 시간
              등을 판단하는 데 활용됩니다.
            </p>

            <button
              type="submit"
              disabled={loading}
              className={primaryBtnClass}
            >
              {loading ? "처리 중..." : "회원가입"}
            </button>

            <p className="text-center text-xs text-[#7a7168]">
              이미 계정이 있으신가요?{" "}
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="font-semibold text-[#2a2118] hover:text-[var(--accent)] transition-colors"
              >
                로그인
              </button>
            </p>
          </form>
        )}

        {mode === "find" && (
          <form className="flex flex-col gap-4" onSubmit={handleFindSubmit}>
            {findSuccessMessage && (
              <div className="px-4 py-2 bg-green-500/10 text-green-700 text-sm rounded-lg flex items-center gap-2">
                <Icon.check className="w-4 h-4 shrink-0" />
                <span>{findSuccessMessage}</span>
              </div>
            )}

            {findError && (
              <div className="px-4 py-2 bg-red-500/10 text-red-600 text-sm rounded-lg flex items-center gap-2">
                <Icon.alert className="w-4 h-4 shrink-0" />
                <span>{findError}</span>
              </div>
            )}

            <div className="relative">
              <Icon.mail className={fieldIconClass} />
              <input
                type="email"
                name="email"
                placeholder="가입한 이메일 주소"
                value={findData.email}
                onChange={handleFindChange}
                className={`${inputClass} pl-10`}
                required
              />
            </div>

            <button
              type="submit"
              disabled={findLoading}
              className={primaryBtnClass}
            >
              {findLoading ? "처리 중..." : "계정 찾기"}
            </button>

            <button
              type="button"
              onClick={() => switchMode("login")}
              className={secondaryLinkClass}
            >
              <Icon.chevronLeft className="w-4 h-4" />
              로그인으로 돌아가기
            </button>
          </form>
        )}

        {mode === "findPassword" && (
          <form
            className="flex flex-col gap-4"
            onSubmit={handleFindPasswordSubmit}
          >
            {findPasswordSuccessMessage && (
              <div className="px-4 py-2 bg-green-500/10 text-green-700 text-sm rounded-lg flex items-center gap-2">
                <Icon.check className="w-4 h-4 shrink-0" />
                <span>{findPasswordSuccessMessage}</span>
              </div>
            )}

            {findPasswordError && (
              <div className="px-4 py-2 bg-red-500/10 text-red-600 text-sm rounded-lg flex items-center gap-2">
                <Icon.alert className="w-4 h-4 shrink-0" />
                <span>{findPasswordError}</span>
              </div>
            )}

            <div className="relative">
              <Icon.user className={fieldIconClass} />
              <input
                type="text"
                name="username"
                placeholder="아이디"
                value={findPasswordData.username}
                onChange={handleFindPasswordChange}
                className={`${inputClass} pl-10`}
                required
              />
            </div>

            <div className="relative">
              <Icon.mail className={fieldIconClass} />
              <input
                type="email"
                name="email"
                placeholder="가입한 이메일 주소"
                value={findPasswordData.email}
                onChange={handleFindPasswordChange}
                className={`${inputClass} pl-10`}
                required
              />
            </div>

            <button
              type="submit"
              disabled={findPasswordLoading}
              className={primaryBtnClass}
            >
              {findPasswordLoading ? "처리 중..." : "인증번호 받기"}
            </button>

            <button
              type="button"
              onClick={() => switchMode("login")}
              className={secondaryLinkClass}
            >
              <Icon.chevronLeft className="w-4 h-4" />
              로그인으로 돌아가기
            </button>
          </form>
        )}
      </div>

      <div className="relative z-10 text-center mt-8">
        <Link
          to="/"
          className="text-sm text-white/70 hover:text-white inline-flex items-center gap-1"
        >
          <Icon.chevronLeft className="w-4 h-4" />
          홈으로 돌아가기
        </Link>
      </div>
    </div>
  );
}

export default AuthPage;
