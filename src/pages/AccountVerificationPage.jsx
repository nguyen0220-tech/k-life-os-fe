// src/pages/AccountVerificationPage.jsx

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { accountVerify } from "../api/authApi";

const STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  SUCCESS: "success",
  ERROR: "error",
};

export default function AccountVerificationPage() {
  const navigate = useNavigate();

  const [code, setCode] = useState("");
  const [status, setStatus] = useState(STATUS.IDLE);
  const [message, setMessage] = useState("");

  const isSubmitting = status === STATUS.LOADING;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedCode = code.trim();
    if (!trimmedCode) {
      setStatus(STATUS.ERROR);
      setMessage("인증 코드를 입력해주세요.");
      return;
    }

    setStatus(STATUS.LOADING);
    setMessage("");

    try {
      const result = await accountVerify(trimmedCode);
      setStatus(STATUS.SUCCESS);
      setMessage(result.data || "계정 인증이 완료되었습니다.");
    } catch (err) {
      setStatus(STATUS.ERROR);
      setMessage(err.message || "계정 인증에 실패했습니다.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-md px-8 py-10 text-center">
        {status === STATUS.SUCCESS ? (
          <>
            <div className="text-5xl leading-none mb-3 text-green-500">✓</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">인증 완료</h2>
            <p className="text-sm text-gray-600 leading-relaxed mb-5">
              {message}
            </p>
            <button
              onClick={() => navigate("/login")}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors"
            >
              로그인하러 가기
            </button>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold text-gray-900 mb-2">계정 인증</h2>
            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              이메일로 받으신 인증 코드를 입력해주세요.
            </p>

            <form onSubmit={handleSubmit} className="text-left">
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="인증 코드 입력"
                disabled={isSubmitting}
                autoFocus
                className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />

              {status === STATUS.ERROR && (
                <p className="text-sm text-red-500 mb-4">{message}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full px-6 py-2.5 text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {isSubmitting && (
                  <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                {isSubmitting ? "확인 중..." : "인증하기"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
