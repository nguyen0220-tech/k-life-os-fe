// src/pages/AuthPage.jsx
import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import {
  login,
  register,
  checkExisting,
  findAccount, // TODO: authApi.js에 추가 필요 (아래 안내 참고)
  requestFindPassword,
  CHECK_EXISTING_TYPE,
} from "../api/authApi";
import { VISA_OPTIONS, TOPIK_OPTIONS } from "../constants/enums";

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

  const today = new Date().toISOString().split("T")[0];
  const isTopikUnknown = formData.topikLevel === "UNKNOW";
  const isGpaRestricted =
    formData.visa === "D_4_1" || formData.visa === "D_4_2";

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "topikLevel" && value === "UNKNOW") {
        next.topikExpire = "";
      }
      if (name === "visa" && (value === "D_4_1" || value === "D_4_2")) {
        next.gpa = "";
      }
      return next;
    });

    // 값이 바뀌면 이전 중복확인 결과는 무효화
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
        localStorage.setItem("accessToken", result.data.accessToken);
        localStorage.setItem("username", result.data.username);
        navigate("/home");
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

    return (
      <p
        className={`text-xs px-1 ${
          result.available ? "text-green-600" : "text-red-500"
        }`}
      >
        {result.message}
      </p>
    );
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12 bg-cover bg-center relative"
      style={{ backgroundImage: "url('/auth-background.png')" }}
    >
      <div className="absolute inset-0 bg-black/40"></div>

      <div
        className={`relative w-full ${mode === "register" ? "max-w-lg" : "max-w-sm"}`}
      >
        <div className="text-center mb-8">
          <Link to="/" className="text-xl font-bold text-white drop-shadow-md">
            KLifeOS
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          {mode !== "find" && mode !== "findPassword" && (
            <div className="flex mb-6 border-b">
              <button
                onClick={() => switchMode("login")}
                className={`flex-1 pb-3 font-semibold ${
                  mode === "login"
                    ? "text-blue-600 border-b-2 border-blue-600"
                    : "text-gray-400"
                }`}
              >
                로그인
              </button>
              <button
                onClick={() => switchMode("register")}
                className={`flex-1 pb-3 font-semibold ${
                  mode === "register"
                    ? "text-blue-600 border-b-2 border-blue-600"
                    : "text-gray-400"
                }`}
              >
                회원가입
              </button>
            </div>
          )}

          {mode === "find" && (
            <div className="mb-6 border-b pb-3">
              <h2 className="text-lg font-bold text-gray-800">계정 찾기</h2>
              <p className="text-sm text-gray-400 mt-1">
                가입 시 등록한 이메일을 입력해주세요.
              </p>
            </div>
          )}

          {mode === "findPassword" && (
            <div className="mb-6 border-b pb-3">
              <h2 className="text-lg font-bold text-gray-800">
                비밀번호 재설정
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                가입 시 등록한 아이디와 이메일을 입력해주세요.
              </p>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 px-4 py-2 bg-green-50 text-green-700 text-sm rounded-lg">
              {successMessage}
            </div>
          )}

          {error && (
            <div className="mb-4 px-4 py-2 bg-red-50 text-red-600 text-sm rounded-lg">
              {error}
            </div>
          )}

          {mode === "login" && (
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <input
                type="text"
                name="username"
                placeholder="아이디"
                value={formData.username}
                onChange={handleChange}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
              <input
                type="password"
                name="password"
                placeholder="비밀번호"
                value={formData.password}
                onChange={handleChange}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
              <button
                type="submit"
                disabled={loading}
                className="mt-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? "처리 중..." : "로그인"}
              </button>

              <button
                type="button"
                onClick={() => switchMode("find")}
                className="text-sm text-gray-400 hover:text-blue-600 text-center"
              >
                아이디를 잊으셨나요? 계정 찾기
              </button>

              <button
                type="button"
                onClick={() => switchMode("findPassword")}
                className="text-sm text-gray-400 hover:text-blue-600 text-center"
              >
                비밀번호를 잊으셨나요? 비밀번호 재설정
              </button>
            </form>
          )}

          {mode === "register" && (
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  name="lastName"
                  placeholder="성"
                  value={formData.lastName}
                  onChange={handleChange}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <input
                  type="text"
                  name="firstName"
                  placeholder="이름"
                  value={formData.firstName}
                  onChange={handleChange}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex gap-2">
                  <input
                    type="text"
                    name="username"
                    placeholder="아이디"
                    value={formData.username}
                    onChange={handleChange}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => handleCheckDuplicate("username")}
                    disabled={checkResults.username?.checking}
                    className="px-4 py-3 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 whitespace-nowrap disabled:opacity-50"
                  >
                    {checkResults.username?.checking
                      ? "확인 중..."
                      : "중복 확인"}
                  </button>
                </div>
                {renderCheckMessage("username")}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <input
                  type="password"
                  name="password"
                  placeholder="비밀번호"
                  value={formData.password}
                  onChange={handleChange}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <input
                  type="password"
                  name="confirmPassword"
                  placeholder="비밀번호 확인"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex gap-2">
                  <input
                    type="email"
                    name="email"
                    placeholder="이메일"
                    value={formData.email}
                    onChange={handleChange}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => handleCheckDuplicate("email")}
                    disabled={checkResults.email?.checking}
                    className="px-4 py-3 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 whitespace-nowrap disabled:opacity-50"
                  >
                    {checkResults.email?.checking ? "확인 중..." : "중복 확인"}
                  </button>
                </div>
                {renderCheckMessage("email")}
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex gap-2">
                  <input
                    type="tel"
                    name="phone"
                    placeholder="휴대폰 번호 (- 없이 숫자만)"
                    value={formData.phone}
                    onChange={handleChange}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => handleCheckDuplicate("phone")}
                    disabled={checkResults.phone?.checking}
                    className="px-4 py-3 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 whitespace-nowrap disabled:opacity-50"
                  >
                    {checkResults.phone?.checking ? "확인 중..." : "중복 확인"}
                  </button>
                </div>
                {renderCheckMessage("phone")}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <select
                  name="visa"
                  value={formData.visa}
                  onChange={handleChange}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  required
                >
                  <option value="" disabled>
                    비자 종류
                  </option>
                  {VISA_OPTIONS.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  name="visaExpire"
                  min={today}
                  value={formData.visaExpire}
                  onChange={handleChange}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <select
                  name="topikLevel"
                  value={formData.topikLevel}
                  onChange={handleChange}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  required
                >
                  <option value="" disabled>
                    TOPIK 등급
                  </option>
                  {TOPIK_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  name="topikExpire"
                  min={today}
                  value={formData.topikExpire}
                  onChange={handleChange}
                  disabled={isTopikUnknown}
                  placeholder="TOPIK 유효기간"
                  className={`px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    isTopikUnknown
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : ""
                  }`}
                  required={!isTopikUnknown}
                />
              </div>

              <input
                type="number"
                step="0.01"
                min="0"
                max="4.5"
                name="gpa"
                placeholder={
                  isGpaRestricted
                    ? "해당 비자는 GPA 입력이 필요하지 않습니다"
                    : "GPA (0.0 ~ 4.5)"
                }
                value={formData.gpa}
                onChange={handleChange}
                disabled={isGpaRestricted}
                className={`px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  isGpaRestricted
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : ""
                }`}
              />

              <button
                type="submit"
                disabled={loading}
                className="mt-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? "처리 중..." : "회원가입"}
              </button>
            </form>
          )}

          {mode === "find" && (
            <form className="flex flex-col gap-4" onSubmit={handleFindSubmit}>
              {findSuccessMessage && (
                <div className="px-4 py-2 bg-green-50 text-green-700 text-sm rounded-lg">
                  {findSuccessMessage}
                </div>
              )}

              {findError && (
                <div className="px-4 py-2 bg-red-50 text-red-600 text-sm rounded-lg">
                  {findError}
                </div>
              )}

              <input
                type="email"
                name="email"
                placeholder="가입한 이메일 주소"
                value={findData.email}
                onChange={handleFindChange}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />

              <button
                type="submit"
                disabled={findLoading}
                className="mt-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                {findLoading ? "처리 중..." : "계정 찾기"}
              </button>

              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-sm text-gray-400 hover:text-blue-600 text-center"
              >
                ← 로그인으로 돌아가기
              </button>
            </form>
          )}

          {mode === "findPassword" && (
            <form
              className="flex flex-col gap-4"
              onSubmit={handleFindPasswordSubmit}
            >
              {findPasswordSuccessMessage && (
                <div className="px-4 py-2 bg-green-50 text-green-700 text-sm rounded-lg">
                  {findPasswordSuccessMessage}
                </div>
              )}

              {findPasswordError && (
                <div className="px-4 py-2 bg-red-50 text-red-600 text-sm rounded-lg">
                  {findPasswordError}
                </div>
              )}

              <input
                type="text"
                name="username"
                placeholder="아이디"
                value={findPasswordData.username}
                onChange={handleFindPasswordChange}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />

              <input
                type="email"
                name="email"
                placeholder="가입한 이메일 주소"
                value={findPasswordData.email}
                onChange={handleFindPasswordChange}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />

              <button
                type="submit"
                disabled={findPasswordLoading}
                className="mt-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                {findPasswordLoading ? "처리 중..." : "인증번호 받기"}
              </button>

              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-sm text-gray-400 hover:text-blue-600 text-center"
              >
                ← 로그인으로 돌아가기
              </button>
            </form>
          )}
        </div>

        <div className="text-center mt-6">
          <Link
            to="/"
            className="text-sm text-white/90 hover:text-white drop-shadow-md"
          >
            ← 홈으로 돌아가기
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AuthPage;
