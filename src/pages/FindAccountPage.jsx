// src/pages/FindAccountPage.jsx
import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  findAccount,
  verifyFindUsernameOtp,
  requestFindPassword,
  verifyFindPasswordOtp,
  resetPassword,
} from "../api/authApi";

function FindAccountPage() {
  const [searchParams] = useSearchParams();
  const emailFromLink = searchParams.get("email") || "";
  // 비밀번호 찾기 재전송에 필요한 아이디. 이메일 링크에
  // ?type=password&email=...&username=... 형태로 전달되어야 한다.
  const usernameFromLink = searchParams.get("username") || "";
  const flowType =
    searchParams.get("type") === "password" ? "password" : "username";

  // --- OTP 확인 단계 공통 상태 ---
  const [email, setEmail] = useState(emailFromLink);
  const [username, setUsername] = useState(usernameFromLink);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  // --- 아이디 찾기 결과 ---
  const [foundUsername, setFoundUsername] = useState("");

  // --- 비밀번호 재설정 단계 ---
  const [resetToken, setResetToken] = useState("");
  const [resetTimeMessage, setResetTimeMessage] = useState(""); // "비밀번호 설정기간: 5분입니다"
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetDone, setResetDone] = useState(false);

  const isPasswordFlow = flowType === "password";

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !otp) {
      setError("이메일과 인증번호를 모두 입력해주세요.");
      return;
    }

    setLoading(true);
    try {
      if (isPasswordFlow) {
        const result = await verifyFindPasswordOtp(email, otp);
        setResetToken(result.data);
        setResetTimeMessage(result.message || "");
      } else {
        const result = await verifyFindUsernameOtp(email, otp);
        setFoundUsername(result.data);
      }
    } catch (err) {
      setError(err.message || "인증에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError("이메일을 입력해주세요.");
      return;
    }

    // 비밀번호 찾기 재전송에는 아이디도 필요하다 (requestFindPassword(username, email)).
    // 이메일 링크에 username이 없으면 재전송할 수 없으니 여기서 막고 안내한다.
    if (isPasswordFlow && !username) {
      setError(
        "아이디 정보가 없어 인증번호를 재전송할 수 없습니다. 로그인 페이지에서 비밀번호 재설정을 다시 요청해주세요.",
      );
      return;
    }

    setError("");
    setResendMessage("");
    setResending(true);
    try {
      if (isPasswordFlow) {
        await requestFindPassword(username, email);
      } else {
        await findAccount(email);
      }
      setResendMessage("인증번호를 다시 전송했습니다. 메일함을 확인해주세요.");
    } catch (err) {
      setError(err.message || "인증번호 재전송에 실패했습니다.");
    } finally {
      setResending(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError("");

    if (!newPassword || !newPasswordConfirm) {
      setResetError("새 비밀번호를 모두 입력해주세요.");
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setResetError("비밀번호가 일치하지 않습니다.");
      return;
    }

    setResetLoading(true);
    try {
      await resetPassword(resetToken, newPassword, newPasswordConfirm);
      setResetDone(true);
    } catch (err) {
      setResetError(err.message || "비밀번호 재설정에 실패했습니다.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12 bg-cover bg-center relative"
      style={{ backgroundImage: "url('/auth-background.png')" }}
    >
      <div className="absolute inset-0 bg-black/40"></div>

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <Link to="/" className="text-xl font-bold text-white drop-shadow-md">
            KLifeOS
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          {/* 1) 아이디 찾기 완료 화면 */}
          {!isPasswordFlow && foundUsername && (
            <div className="flex flex-col gap-4 text-center">
              <h2 className="text-lg font-bold text-gray-800">
                아이디 찾기 완료
              </h2>
              <p className="text-sm text-gray-500">
                회원님의 아이디는 다음과 같습니다.
              </p>
              <div className="px-4 py-3 bg-blue-50 text-blue-700 font-semibold rounded-lg text-lg">
                {foundUsername}
              </div>
              <Link
                to="/login"
                className="mt-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                로그인하러 가기
              </Link>
            </div>
          )}

          {/* 2) 비밀번호 재설정 완료 화면 */}
          {isPasswordFlow && resetDone && (
            <div className="flex flex-col gap-4 text-center">
              <h2 className="text-lg font-bold text-gray-800">
                비밀번호 재설정 완료
              </h2>
              <p className="text-sm text-gray-500">
                새 비밀번호로 로그인해주세요.
              </p>
              <Link
                to="/login"
                className="mt-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                로그인하러 가기
              </Link>
            </div>
          )}

          {/* 3) 비밀번호 재설정 폼 (OTP 인증 성공 후) */}
          {isPasswordFlow && !resetDone && resetToken && (
            <>
              <div className="mb-6 border-b pb-3">
                <h2 className="text-lg font-bold text-gray-800">
                  새 비밀번호 설정
                </h2>
                {resetTimeMessage && (
                  <p className="text-sm text-orange-500 mt-1">
                    {resetTimeMessage}
                  </p>
                )}
              </div>

              {resetError && (
                <div className="mb-4 px-4 py-2 bg-red-50 text-red-600 text-sm rounded-lg">
                  {resetError}
                </div>
              )}

              <form
                className="flex flex-col gap-4"
                onSubmit={handleResetSubmit}
              >
                <div>
                  <input
                    type="password"
                    placeholder="새 비밀번호"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <p className="mt-1.5 text-xs text-gray-400">
                    비밀번호는 8자 이상이며 숫자와 특수문자(!, @, #, $, %)를
                    포함해야 합니다.
                  </p>
                </div>
                <input
                  type="password"
                  placeholder="새 비밀번호 확인"
                  value={newPasswordConfirm}
                  onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="mt-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-60"
                >
                  {resetLoading ? "처리 중..." : "비밀번호 변경하기"}
                </button>
              </form>
            </>
          )}

          {/* 4) OTP 확인 폼 (공통, 아직 인증 전) */}
          {((!isPasswordFlow && !foundUsername) ||
            (isPasswordFlow && !resetToken && !resetDone)) && (
            <>
              <div className="mb-6 border-b pb-3">
                <h2 className="text-lg font-bold text-gray-800">
                  {isPasswordFlow ? "비밀번호 재설정" : "인증번호 확인"}
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  이메일로 전송된 인증번호를 입력해주세요.
                </p>
              </div>

              {error && (
                <div className="mb-4 px-4 py-2 bg-red-50 text-red-600 text-sm rounded-lg">
                  {error}
                </div>
              )}

              {resendMessage && (
                <div className="mb-4 px-4 py-2 bg-green-50 text-green-700 text-sm rounded-lg">
                  {resendMessage}
                </div>
              )}

              <form
                className="flex flex-col gap-4"
                onSubmit={handleVerifySubmit}
              >
                <input
                  type="email"
                  name="email"
                  placeholder="이메일"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <input
                  type="text"
                  name="otp"
                  placeholder="인증번호 6자리"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  inputMode="numeric"
                  maxLength={6}
                  className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 tracking-widest text-center"
                  required
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-60"
                >
                  {loading ? "확인 중..." : "인증하기"}
                </button>

                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-sm text-gray-400 hover:text-blue-600 text-center disabled:opacity-60"
                >
                  {resending ? "전송 중..." : "인증번호 재전송"}
                </button>
              </form>
            </>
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

export default FindAccountPage;
