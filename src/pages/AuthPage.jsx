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

// ===== Lamp pull-cord tuning =====
const DRAG_THRESHOLD = 34; // px pulled down before the toggle fires
const MAX_PULL = 60; // px cap on how far the knob can be dragged
const RETURN_DURATION = 450; // ms for the knob to spring back

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

// ===== Shared dark/gold theme classes =====
const inputClass =
  "w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-[#f2ead9] placeholder-[#6b7178] text-sm outline-none transition-colors focus:border-[#e8c682] focus:bg-white/10";
const disabledInputClass =
  "bg-white/[0.03] text-[#5c6066] cursor-not-allowed border-white/5";
const primaryBtnClass =
  "mt-2 px-4 py-3 rounded-lg font-semibold text-sm text-[#241a08] bg-gradient-to-r from-[#e8c682] to-[#a9762f] hover:brightness-110 transition disabled:opacity-60 active:scale-[0.98]";
const secondaryLinkClass =
  "text-sm text-[#8a8f96] hover:text-[#e8c682] text-center transition-colors flex items-center justify-center gap-1";
const checkBtnClass =
  "px-4 py-3 text-sm font-medium text-[#e8c682] border border-[#e8c682]/50 rounded-lg hover:bg-[#e8c682]/10 whitespace-nowrap disabled:opacity-50 transition-colors";
const fieldIconClass =
  "absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a8f96] pointer-events-none";

// Role -> đường dẫn điều hướng sau khi đăng nhập thành công
const ROLE_REDIRECT = {
  ROLE_ADMIN: "/admin",
  ROLE_USER: "/home",
};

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

  // ===== Lamp pull-cord state =====
  const [isOn, setIsOn] = useState(false);
  const [knobOffset, setKnobOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef(0);
  const triggeredRef = useRef(false);
  const rafRef = useRef(null);

  const today = new Date().toISOString().split("T")[0];
  const isTopikUnknown = formData.topikLevel === "UNKNOW";
  // 비자 자체가 학업(GPA/학년) 정보와 무관한 경우 (어학연수 비자, 기타)
  const isVisaAcademicRestricted =
    formData.visa === "D_4_1" || formData.visa === "OTHER";
  // GPA는 위 비자 조건에 더해, TOPIK 등급을 "기타/모름"으로 선택한 경우에도 입력받지 않는다.
  const isGpaRestricted = isVisaAcademicRestricted || isTopikUnknown;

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
          result.available ? "text-green-400" : "text-red-400"
        }`}
      >
        <ResultIcon className="w-3.5 h-3.5 shrink-0" />
        {result.message}
      </p>
    );
  };

  // ===== Lamp pull-cord handlers =====
  const animateKnobBack = (fromOffset) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const startTime = performance.now();
    const step = (now) => {
      const t = Math.min((now - startTime) / RETURN_DURATION, 1);
      const eased = easeOutBack(t);
      setKnobOffset(fromOffset * (1 - eased));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setKnobOffset(0);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const handlePointerDown = (e) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    triggeredRef.current = false;
    startYRef.current = e.touches ? e.touches[0].clientY : e.clientY;
    setIsDragging(true);
  };

  const handleKnobClick = () => {
    if (triggeredRef.current) return; // already toggled by the drag
    setIsOn((prev) => !prev);
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e) => {
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const delta = Math.max(
        0,
        Math.min(clientY - startYRef.current, MAX_PULL),
      );
      setKnobOffset(delta);
      if (!triggeredRef.current && delta > DRAG_THRESHOLD) {
        triggeredRef.current = true;
        setIsOn((prev) => !prev);
      }
    };

    const handleUp = () => {
      setIsDragging(false);
      setKnobOffset((current) => {
        animateKnobBack(current);
        return current;
      });
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("touchmove", handleMove, { passive: true });
    window.addEventListener("mouseup", handleUp);
    window.addEventListener("touchend", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      window.removeEventListener("touchend", handleUp);
    };
  }, [isDragging]);

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#05060a] px-4 py-12 flex flex-col items-center justify-center">
      {/* background photo — dims almost to black when the lamp is off, brightens up when it's on */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-[900ms] ease-out"
        style={{
          backgroundImage: "url('/auth-background.png')",
          opacity: isOn ? 1 : 0.12,
          filter: isOn
            ? "brightness(1) saturate(1)"
            : "brightness(0.25) saturate(0.3)",
        }}
      />

      {/* dim overlay, lifts slightly once the lamp is on */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          backgroundColor: isOn ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.75)",
        }}
      />

      {/* warm ambient glow around the lamp */}
      <div
        className="pointer-events-none absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full transition-opacity duration-700"
        style={{
          background:
            "radial-gradient(circle, rgba(255,206,122,0.35), transparent 65%)",
          opacity: isOn ? 1 : 0,
          filter: "blur(10px)",
        }}
      />

      <Link
        to="/"
        className="relative z-10 mb-10 flex items-center gap-2.5 text-xl font-bold text-white drop-shadow-md"
      >
        <BrandLogo />
        KLifeOS
      </Link>

      <div className="relative z-10 w-full max-w-4xl flex flex-col md:flex-row items-center justify-center gap-12 md:gap-20">
        {/* ===== Lamp ===== */}
        <div
          className="flex flex-col items-center select-none shrink-0"
          style={{ touchAction: "none" }}
        >
          <svg
            width="190"
            height="260"
            viewBox="0 0 220 300"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M35 95 C35 45 75 15 110 15 C145 15 185 45 185 95 L185 100 L35 100 Z"
              fill="#f2ead9"
              style={{
                filter: isOn ? "brightness(1.15)" : "none",
                transition: "filter .5s ease",
              }}
            />
            <ellipse
              cx="110"
              cy="98"
              rx="46"
              ry="10"
              fill="#ffce7a"
              style={{ opacity: isOn ? 1 : 0, transition: "opacity .4s ease" }}
            />
            <rect x="102" y="100" width="16" height="150" fill="#dcd6c8" />
            <path d="M62 250 H158 L168 268 H52 Z" fill="#dcd6c8" />
            <line
              x1="150"
              y1="98"
              x2="150"
              y2={150 + knobOffset}
              stroke="#5c6066"
              strokeWidth="2"
            />
            <circle
              cx="150"
              cy={150 + knobOffset}
              r="9"
              fill="#c98f4a"
              style={{
                cursor: isDragging ? "grabbing" : "grab",
                filter: "drop-shadow(0 2px 4px rgba(0,0,0,.4))",
              }}
              onMouseDown={handlePointerDown}
              onTouchStart={handlePointerDown}
              onClick={handleKnobClick}
            />
          </svg>
          <div
            className="mt-3 text-xs tracking-wide text-[#9aa0a6] text-center transition-opacity duration-500 max-w-[160px]"
            style={{ opacity: isOn ? 0.5 : 1 }}
          >
            {isOn
              ? "다시 당기면 창이 닫혀요"
              : "줄을 당기면 로그인 창이 열려요"}
          </div>
        </div>

        {/* ===== Auth card ===== */}
        <div
          className="w-full max-w-md rounded-[22px] p-8 border border-white/10 bg-[rgba(28,31,36,0.6)] backdrop-blur-xl shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
          style={{
            opacity: isOn ? 1 : 0,
            transform: isOn
              ? "translateY(0) scale(1)"
              : "translateY(14px) scale(0.97)",
            transition:
              "opacity .5s ease, transform .5s cubic-bezier(0.34,1.56,0.64,1)",
            pointerEvents: isOn ? "auto" : "none",
          }}
        >
          {mode !== "find" && mode !== "findPassword" && (
            <div className="flex mb-6 border-b border-white/10">
              <button
                onClick={() => switchMode("login")}
                className={
                  mode === "login"
                    ? "flex-1 pb-3 font-semibold text-[#e8c682] border-b-2 border-[#e8c682]"
                    : "flex-1 pb-3 font-semibold text-[#5c6066]"
                }
              >
                로그인
              </button>
              <button
                onClick={() => switchMode("register")}
                className={
                  mode === "register"
                    ? "flex-1 pb-3 font-semibold text-[#e8c682] border-b-2 border-[#e8c682]"
                    : "flex-1 pb-3 font-semibold text-[#5c6066]"
                }
              >
                회원가입
              </button>
            </div>
          )}

          {mode === "find" && (
            <div className="mb-6 border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-[#f5f0e6] flex items-center gap-2">
                <Icon.search className="w-4.5 h-4.5 text-[#e8c682]" />
                계정 찾기
              </h2>
              <p className="text-sm text-[#8a8f96] mt-1">
                가입 시 등록한 이메일을 입력해주세요.
              </p>
            </div>
          )}

          {mode === "findPassword" && (
            <div className="mb-6 border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-[#f5f0e6] flex items-center gap-2">
                <Icon.unlock className="w-4.5 h-4.5 text-[#e8c682]" />
                비밀번호 재설정
              </h2>
              <p className="text-sm text-[#8a8f96] mt-1">
                가입 시 등록한 아이디와 이메일을 입력해주세요.
              </p>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 px-4 py-2 bg-green-500/10 text-green-400 text-sm rounded-lg flex items-center gap-2">
              <Icon.check className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {error && (
            <div className="mb-4 px-4 py-2 bg-red-500/10 text-red-400 text-sm rounded-lg flex items-center gap-2">
              <Icon.alert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === "login" && (
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <span className="text-[10px] tracking-[0.18em] uppercase text-[#e8c682]/80 flex items-center gap-1.5">
                <Icon.lock className="w-3 h-3" />
                Restricted access
              </span>
              <h1 className="text-3xl font-semibold text-[#f5f0e6] -mt-2 mb-1">
                Welcome
              </h1>
              <div className="relative">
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
              <button
                type="submit"
                disabled={loading}
                className={primaryBtnClass}
              >
                {loading ? "처리 중..." : "Sign In"}
              </button>

              <button
                type="button"
                onClick={() => switchMode("find")}
                className={secondaryLinkClass}
              >
                아이디를 잊으셨나요? 계정 찾기
              </button>

              <button
                type="button"
                onClick={() => switchMode("findPassword")}
                className={secondaryLinkClass}
              >
                비밀번호를 잊으셨나요? 비밀번호 재설정
              </button>
            </form>
          )}

          {mode === "register" && (
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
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
                <div className="flex gap-2">
                  <div className="relative flex-1">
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
                    {checkResults.username?.checking
                      ? "확인 중..."
                      : "중복 확인"}
                  </button>
                </div>
                {renderCheckMessage("username")}
              </div>

              <div className="grid grid-cols-2 gap-4">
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

              <p className="text-xs text-[#8f949c] px-1 leading-relaxed -mt-2">
                비밀번호는 8자 이상이며 숫자와 특수문자(!, @, #, $, %)를
                포함해야 합니다.
              </p>

              <div className="flex flex-col gap-1">
                <div className="flex gap-2">
                  <div className="relative flex-1">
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
                <div className="flex gap-2">
                  <div className="relative flex-1">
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

              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <Icon.visa className={fieldIconClass} />
                  <select
                    name="visa"
                    value={formData.visa}
                    onChange={handleChange}
                    className={`${inputClass} pl-10 appearance-none`}
                    required
                  >
                    <option value="" disabled className="bg-[#1c1f24]">
                      비자 종류
                    </option>
                    {VISA_OPTIONS.map((v) => (
                      <option
                        key={v.value}
                        value={v.value}
                        className="bg-[#1c1f24]"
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
                    className={`${inputClass} pl-10 [color-scheme:dark]`}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <Icon.book className={fieldIconClass} />
                  <select
                    name="topikLevel"
                    value={formData.topikLevel}
                    onChange={handleChange}
                    className={`${inputClass} pl-10 appearance-none`}
                    required
                  >
                    <option value="" disabled className="bg-[#1c1f24]">
                      TOPIK 등급
                    </option>
                    {TOPIK_OPTIONS.map((t) => (
                      <option
                        key={t.value}
                        value={t.value}
                        className="bg-[#1c1f24]"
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
                    className={`${inputClass} pl-10 [color-scheme:dark] ${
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
                  <p className="text-xs text-[#e8c682] px-1">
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
                  <option value="" disabled className="bg-[#1c1f24]">
                    {isVisaAcademicRestricted
                      ? "해당 비자는 학년 선택이 필요하지 않습니다"
                      : "학년"}
                  </option>
                  {ACADEMIC_YEAR_OPTIONS.map((a) => (
                    <option
                      key={a.value}
                      value={a.value}
                      className="bg-[#1c1f24]"
                    >
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#c9cdd3] px-1 select-none cursor-pointer">
                <input
                  type="checkbox"
                  name="certifiedUniversity"
                  checked={formData.certifiedUniversity}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-white/20 bg-white/5 accent-[#e8c682]"
                />
                <Icon.building className="w-4 h-4 text-[#e8c682] shrink-0" />
                인증대학에 재학 중입니다
              </label>

              <p className="text-xs text-[#8f949c] px-1 leading-relaxed">
                인증대학이란 정부가 정한 교육 및 유학생 관리 기준을 충족한
                대학을 의미합니다. 인증대학 여부는 외국인 유학생의 시간제취업
                가능 시간 등을 판단하는 데 활용됩니다.
              </p>

              <button
                type="submit"
                disabled={loading}
                className={primaryBtnClass}
              >
                {loading ? "처리 중..." : "회원가입"}
              </button>
            </form>
          )}

          {mode === "find" && (
            <form className="flex flex-col gap-4" onSubmit={handleFindSubmit}>
              {findSuccessMessage && (
                <div className="px-4 py-2 bg-green-500/10 text-green-400 text-sm rounded-lg flex items-center gap-2">
                  <Icon.check className="w-4 h-4 shrink-0" />
                  <span>{findSuccessMessage}</span>
                </div>
              )}

              {findError && (
                <div className="px-4 py-2 bg-red-500/10 text-red-400 text-sm rounded-lg flex items-center gap-2">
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
                <div className="px-4 py-2 bg-green-500/10 text-green-400 text-sm rounded-lg flex items-center gap-2">
                  <Icon.check className="w-4 h-4 shrink-0" />
                  <span>{findPasswordSuccessMessage}</span>
                </div>
              )}

              {findPasswordError && (
                <div className="px-4 py-2 bg-red-500/10 text-red-400 text-sm rounded-lg flex items-center gap-2">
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
      </div>

      <div className="relative z-10 text-center mt-10">
        <Link
          to="/"
          className="text-sm text-white/80 hover:text-white drop-shadow-md inline-flex items-center gap-1"
        >
          <Icon.chevronLeft className="w-4 h-4" />
          홈으로 돌아가기
        </Link>
      </div>
    </div>
  );
}

export default AuthPage;
