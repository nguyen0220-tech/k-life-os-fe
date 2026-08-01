// src/pages/FindAccountPage.jsx
// src/pages/FindAccountPage.jsx
import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { verifyFindUsernameOtp, findAccount } from "../api/authApi";

function FindAccountPage() {
  const [searchParams] = useSearchParams();
  const emailFromLink = searchParams.get("email") || "";

  const [email, setEmail] = useState(emailFromLink);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [foundUsername, setFoundUsername] = useState(""); // 인증 성공 시 아이디

  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !otp) {
      setError("이메일과 인증번호를 모두 입력해주세요.");
      return;
    }

    setLoading(true);
    try {
      const result = await verifyFindUsernameOtp(email, otp);
      setFoundUsername(result.data);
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

    setError("");
    setResendMessage("");
    setResending(true);
    try {
      await findAccount(email);
      setResendMessage("인증번호를 다시 전송했습니다. 메일함을 확인해주세요.");
    } catch (err) {
      setError(err.message || "인증번호 재전송에 실패했습니다.");
    } finally {
      setResending(false);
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
          {foundUsername ? (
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
          ) : (
            <>
              <div className="mb-6 border-b pb-3">
                <h2 className="text-lg font-bold text-gray-800">
                  인증번호 확인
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

              <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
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
