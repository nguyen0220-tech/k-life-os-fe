// src/pages/IntroPage.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../api/authApi";
import { Icon } from "../components/icons";
import { BrandLogo, BrandWordmark } from "../components/Brand";

function IntroPage() {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const savedUsername = localStorage.getItem("username");
    if (token && savedUsername) {
      setIsLoggedIn(true);
      setUsername(savedUsername);
    }
  }, []);

  const goToAuth = (mode) => {
    navigate(mode === "register" ? "/login?mode=register" : "/login");
  };

  const goToHome = () => {
    navigate("/home");
  };

  const handleLogout = async () => {
    await logout();
    setIsLoggedIn(false);
    setUsername("");
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-4 bg-white shadow-sm sticky top-0 z-10">
        <a href="/" className="flex items-center gap-2.5">
          <BrandLogo />
          <BrandWordmark className="text-xl" />
        </a>
        <nav className="hidden md:flex gap-6 text-sm font-medium text-gray-600">
          <a
            href="#features"
            className="flex items-center gap-1.5 hover:text-blue-600"
          >
            <Icon.grid className="w-4 h-4" />
            기능 소개
          </a>
          <a
            href="#about"
            className="flex items-center gap-1.5 hover:text-blue-600"
          >
            <Icon.users className="w-4 h-4" />
            서비스 소개
          </a>
          <a
            href="#contact"
            className="flex items-center gap-1.5 hover:text-blue-600"
          >
            <Icon.mail className="w-4 h-4" />
            문의하기
          </a>
        </nav>
        <div className="flex gap-3 items-center">
          {isLoggedIn ? (
            <>
              <span className="text-sm text-gray-600 hidden sm:inline">
                {username}님 환영합니다
              </span>
              <button
                onClick={goToHome}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                <Icon.home className="w-4 h-4" />
                홈으로 이동
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-gray-700 rounded-lg hover:bg-gray-800"
              >
                <Icon.unlock className="w-4 h-4" />
                로그아웃
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => goToAuth("login")}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50"
              >
                <Icon.lock className="w-4 h-4" />
                로그인
              </button>
              <button
                onClick={() => goToAuth("register")}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                <Icon.plus className="w-4 h-4" />
                회원가입
              </button>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 py-28 bg-gradient-to-b from-blue-50 via-white to-white text-center">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-100 rounded-full blur-3xl opacity-60"></div>
        <div className="absolute -bottom-32 -left-24 w-96 h-96 bg-indigo-100 rounded-full blur-3xl opacity-60"></div>

        <div className="relative max-w-3xl mx-auto">
          <span className="inline-block px-4 py-1.5 mb-6 text-xs font-semibold text-blue-700 bg-blue-100 rounded-full">
            🇰🇷 대한민국 유학생을 위한 올인원 생활 관리 플랫폼
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 text-gray-900 leading-tight">
            타지에서의 하루하루, <br className="hidden md:block" />
            이제는 <span className="text-blue-600">한눈에</span> 관리하세요
          </h1>
          <p className="text-gray-600 text-lg max-w-xl mx-auto mb-10">
            수업 일정부터 생활비, 비자 정보까지 — 흩어져 있던 유학 생활을 하나의
            공간에서 정리하세요.
          </p>
          <div className="flex justify-center gap-4">
            {isLoggedIn ? (
              <button
                onClick={goToHome}
                className="flex items-center gap-2 px-7 py-3.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition shadow-lg shadow-blue-200"
              >
                <Icon.home className="w-5 h-5" />
                홈으로 이동
              </button>
            ) : (
              <button
                onClick={() => goToAuth("register")}
                className="flex items-center gap-2 px-7 py-3.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition shadow-lg shadow-blue-200"
              >
                <Icon.plus className="w-5 h-5" />
                무료로 시작하기
              </button>
            )}

            <a
              href="#features"
              className="flex items-center gap-1.5 px-7 py-3.5 border border-gray-300 rounded-xl font-semibold hover:bg-gray-100 transition"
            >
              더 알아보기
              <Icon.chevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div className="relative mt-20 max-w-3xl mx-auto grid grid-cols-3 gap-6">
          <StatItem icon="users" number="3,200+" label="이용 중인 유학생" />
          <StatItem icon="building" number="12개국" label="서비스 이용 국가" />
          <StatItem icon="check" number="4.8/5" label="사용자 평점" />
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="px-8 py-24 max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold mb-3">이런 기능을 제공해요</h2>
          <p className="text-gray-500">
            유학 생활에 꼭 필요한 것들만 모았습니다
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <FeatureCard
            icon="calendar"
            title="일정 관리"
            desc="수업, 과제, 아르바이트 일정을 한눈에 확인하고 관리하세요."
          />
          <FeatureCard
            icon="won"
            title="생활비 관리"
            desc="월별 지출 내역을 기록하고 예산을 한 번에 체크할 수 있어요."
          />
          <FeatureCard
            icon="visa"
            title="생활 정보"
            desc="비자, 주거, 병원 등 유학생에게 꼭 필요한 정보를 제공합니다."
          />
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="px-8 py-24 bg-blue-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">서비스 소개</h2>
          <p className="text-gray-600 leading-relaxed text-lg">
            낯선 나라에서 홀로 지내다 보면 수업 일정부터 생활비, 비자 갱신일까지
            챙겨야 할 것들이 끝없이 쌓입니다. 저희는 이런 부담을 덜어드리기 위해
            유학생의 일상을 하나의 화면 안에서 정리할 수 있는 서비스를
            만들었습니다. 복잡한 앱 여러 개를 오가는 대신, 여기서 모든 걸 한
            번에 확인하세요.
          </p>
        </div>
      </section>

      {/* CTA banner */}
      {!isLoggedIn && (
        <section className="px-8 py-20 bg-blue-600">
          <div className="max-w-3xl mx-auto text-center text-white">
            <h2 className="text-3xl font-bold mb-4">지금 바로 시작해보세요</h2>
            <p className="text-blue-100 mb-8">
              가입은 무료이고, 언제든 해지할 수 있습니다.
            </p>
            <button
              onClick={() => goToAuth("register")}
              className="flex items-center gap-2 mx-auto px-8 py-3.5 bg-white text-blue-600 rounded-xl font-semibold hover:bg-blue-50 transition"
            >
              <Icon.plus className="w-5 h-5" />
              무료로 시작하기
            </button>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer
        id="contact"
        className="px-8 py-10 bg-gray-900 text-gray-300 text-center text-sm"
      >
        <p className="flex items-center justify-center gap-1.5">
          <Icon.mail className="w-4 h-4" />
          문의: support@catholic.com
        </p>
        <p className="mt-2">© 2026 유학생활 매니저. All rights reserved.</p>
      </footer>
    </div>
  );
}

function StatItem({ icon, number, label }) {
  const IconComp = Icon[icon];
  return (
    <div className="flex flex-col items-center">
      {IconComp && <IconComp className="w-5 h-5 text-blue-600 mb-1.5" />}
      <div className="text-2xl md:text-3xl font-extrabold text-blue-600">
        {number}
      </div>
      <div className="text-sm text-gray-500 mt-1">{label}</div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }) {
  const IconComp = Icon[icon];
  return (
    <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 text-center hover:shadow-md hover:-translate-y-1 transition">
      <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 bg-blue-50 rounded-xl text-blue-600">
        {IconComp && <IconComp className="w-7 h-7" />}
      </div>
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p className="text-gray-500 text-sm">{desc}</p>
    </div>
  );
}

export default IntroPage;
