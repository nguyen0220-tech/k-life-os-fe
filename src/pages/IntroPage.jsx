// src/pages/IntroPage.jsx
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../api/authApi";
import { Icon } from "../components/icons";
import { BrandLogo, BrandWordmark } from "../components/Brand";
import { useTheme } from "../components/theme";

// Chữ nhấn mạnh dạng gradient, giống chữ "Back" ở trang đăng nhập
const gradientTextStyle = {
  backgroundImage:
    "linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 45%, #f2b872))",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

const NAV_LINKS = [
  { href: "#features", icon: "grid", label: "기능 소개" },
  { href: "#about", icon: "users", label: "서비스 소개" },
  { href: "#contact", icon: "mail", label: "문의하기" },
];

const STATS = [
  {
    icon: "won",
    title: "급여 자동 계산",
    label: "시급 · 수당 · 공제까지 반영",
  },
  {
    icon: "calendar",
    title: "일정 겹침 경고",
    label: "수업 · 근무 시간 중복 확인",
  },
  {
    icon: "alert",
    title: "기한 · 시간 경고",
    label: "비자 · TOPIK · 근무 허용시간",
  },
];

const FEATURES = [
  {
    icon: "briefcase",
    title: "근무 기록",
    desc: "근무처별 계약 정보를 등록하고, 실제로 일한 출퇴근 시간을 기록하세요. 계약 시간과 다른 날도 그대로 남길 수 있어요.",
  },
  {
    icon: "won",
    title: "급여 자동 계산",
    desc: "기록한 근무 시간으로 월별 급여를 계산하고, 근무처별 수입 추이를 그래프로 확인하세요.",
    tags: [
      { icon: "coffee", label: "휴게" },
      { icon: "hourglass", label: "연장" },
      { icon: "moon", label: "야간" },
      { icon: "percent", label: "공제" },
    ],
  },
  {
    icon: "calendarPlus",
    title: "시간표 관리",
    desc: "과목, 요일, 시간, 강의실을 등록해 이번 학기 시간표를 한눈에 확인하세요. 온라인 수업도 구분해 관리할 수 있어요.",
  },
  {
    icon: "calendar",
    title: "일정 겹침 경고",
    desc: "근무 시간이 수업이나 다른 근무와 겹치면 홈 화면에서 바로 알려드려요. 겹치는 일정을 확인하고 조정하세요.",
  },
  {
    icon: "visa",
    title: "비자 · TOPIK 기한 알림",
    desc: "비자와 TOPIK 만료일을 등록해 두면 기한이 다가올 때 미리 알려드려요. 갱신 시기를 놓치지 마세요.",
  },
  {
    icon: "alert",
    title: "근무 허용시간 경고",
    desc: "이번 주 근무 시간과 허용된 시간을 비교해 보여주고, 한도를 넘기기 전에 경고해 드려요.",
  },
];

const STEPS = [
  {
    icon: "clockPlus",
    title: "등록하기",
    desc: "근무처와 시간표, 비자·TOPIK 정보를 한 번만 입력하세요.",
  },
  {
    icon: "clock",
    title: "기록하기",
    desc: "일한 날마다 실제 출퇴근 시간을 남기면 급여가 자동으로 계산돼요.",
  },
  {
    icon: "analytics",
    title: "확인하기",
    desc: "월별 수입, 오늘의 수업, 다가오는 기한과 근무 시간 현황을 홈에서 확인하세요.",
  },
];

// Khối chỉ hiện dần khi cuộn tới (chạy 1 lần)
function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
        shown ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function IntroPage() {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const savedName =
      localStorage.getItem("fullName") || localStorage.getItem("username");
    if (token && savedName) {
      setIsLoggedIn(true);
      setUsername(savedName);
    }
  }, []);

  const goToAuth = (mode) => {
    navigate(mode === "register" ? "/login?mode=register" : "/login");
  };

  const goToHome = () => navigate("/home");

  const handleLogout = async () => {
    await logout();
    setIsLoggedIn(false);
    setUsername("");
  };

  const heroBtn =
    "flex items-center gap-2 px-7 py-3.5 bg-[var(--accent)] text-white rounded-xl font-semibold hover:brightness-110 transition shadow-lg shadow-[color:var(--accent-soft)]";
  const headerBtn =
    "flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition";

  return (
    <div
      className="min-h-screen bg-[#faf7f2] text-[#2a2118]"
      style={{ "--accent": theme.accent, "--accent-soft": theme.soft }}
    >
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-4 bg-[#faf7f2]/90 backdrop-blur border-b border-black/5 sticky top-0 z-10">
        <a href="/" className="flex items-center gap-2.5">
          <BrandLogo />
          <BrandWordmark className="text-xl" />
        </a>
        <nav className="hidden md:flex gap-6 text-sm font-medium text-[#6b625a]">
          {NAV_LINKS.map((link) => {
            const LinkIcon = Icon[link.icon];
            return (
              <a
                key={link.href}
                href={link.href}
                className="flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors"
              >
                <LinkIcon className="w-4 h-4" />
                {link.label}
              </a>
            );
          })}
        </nav>
        <div className="flex gap-3 items-center">
          {isLoggedIn ? (
            <>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-sm text-[#6b625a]">
                <Icon.user className="w-4 h-4" />
                {username}님 환영합니다
              </span>
              <button
                onClick={goToHome}
                className={`${headerBtn} text-white bg-[var(--accent)] hover:brightness-110`}
              >
                <Icon.home className="w-4 h-4" />
                홈으로 이동
              </button>
              <button
                onClick={handleLogout}
                className={`${headerBtn} text-white bg-[#2a2118] hover:bg-[#17110b]`}
              >
                <Icon.logout className="w-4 h-4" />
                로그아웃
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => goToAuth("login")}
                className={`${headerBtn} text-[var(--accent)] border border-[var(--accent)] hover:bg-[var(--accent-soft)]`}
              >
                <Icon.lock className="w-4 h-4" />
                로그인
              </button>
              <button
                onClick={() => goToAuth("register")}
                className={`${headerBtn} text-white bg-[var(--accent)] hover:brightness-110`}
              >
                <Icon.userPlus className="w-4 h-4" />
                회원가입
              </button>
            </>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden px-6 py-28 bg-gradient-to-b from-[var(--accent-soft)] via-[#faf7f2] to-[#faf7f2] text-center">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[var(--accent-soft)] rounded-full blur-3xl"></div>
        <div className="absolute -bottom-32 -left-24 w-96 h-96 bg-[#f2b872]/20 rounded-full blur-3xl"></div>

        <Reveal className="relative max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 mb-6 text-xs font-semibold text-[var(--accent)] bg-[var(--accent-soft)] rounded-full">
            <Icon.graduationCap className="w-4 h-4" />
            유학생을 위한 아르바이트 · 시간표 · 비자 관리 서비스
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 text-[#17110b] leading-tight">
            일한 시간은 <span style={gradientTextStyle}>정확하게</span>,{" "}
            <br className="hidden md:block" />
            비자 기한은 <span style={gradientTextStyle}>놓치지 않게</span>
          </h1>
          <p className="text-[#6b625a] text-lg max-w-xl mx-auto mb-10">
            실제 근무 시간을 기록하면 급여가 자동으로 계산돼요. 시간표와 근무
            일정 겹침 경고, 비자·TOPIK 만료일, 허용 근무 시간 초과 경고까지
            한곳에서 챙겨보세요.
          </p>
          <div className="flex justify-center gap-4">
            {isLoggedIn ? (
              <button onClick={goToHome} className={heroBtn}>
                <Icon.home className="w-5 h-5" />
                홈으로 이동
              </button>
            ) : (
              <button onClick={() => goToAuth("register")} className={heroBtn}>
                <Icon.userPlus className="w-5 h-5" />
                무료로 시작하기
              </button>
            )}
            <a
              href="#features"
              className="flex items-center gap-1.5 px-7 py-3.5 text-[#2a2118] border border-black/10 rounded-xl font-semibold hover:bg-white/70 transition-colors"
            >
              더 알아보기
              <Icon.chevronRight className="w-4 h-4" />
            </a>
          </div>
        </Reveal>

        <div className="relative mt-20 max-w-3xl mx-auto grid grid-cols-3 gap-6">
          {STATS.map((s, i) => (
            <Reveal key={s.title} delay={i * 150}>
              <StatItem {...s} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-8 py-24 max-w-6xl mx-auto">
        <Reveal className="text-center mb-14">
          <h2 className="text-3xl font-bold mb-3 text-[#17110b]">
            이런 기능을 제공해요
          </h2>
          <p className="text-[#6b625a]">
            아르바이트와 학업, 체류 관리에 꼭 필요한 기능만 모았습니다
          </p>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 150} className="h-full">
              <FeatureCard {...f} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* About */}
      <section id="about" className="px-8 py-24 bg-[var(--accent-soft)]">
        <div className="max-w-4xl mx-auto text-center">
          <Reveal>
            <h2 className="text-3xl font-bold mb-4 text-[#17110b]">
              서비스 소개
            </h2>
            <p className="text-[#6b625a] leading-relaxed text-lg mb-14">
              유학생에게 아르바이트는 생활비뿐 아니라 비자 규정과도 직결됩니다.
              일한 시간을 따로 메모하고, 시간표는 다른 앱에서 확인하고, 비자와
              TOPIK 만료일은 달력에 적어 두다 보면 하나쯤은 놓치기 쉽습니다. 이
              서비스는 근무 기록, 급여 계산, 시간표, 서류 기한 관리를 한
              화면으로 모았습니다.
            </p>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 200} className="h-full">
                <StepItem step={i + 1} {...s} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      {!isLoggedIn && (
        <section className="px-8 py-20 bg-[var(--accent)]">
          <Reveal className="max-w-3xl mx-auto text-center text-white">
            <h2 className="text-3xl font-bold mb-4">지금 바로 시작해보세요</h2>
            <p className="text-white/80 mb-8">
              가입은 무료이고, 언제든 해지할 수 있습니다.
            </p>
            <button
              onClick={() => goToAuth("register")}
              className="flex items-center gap-2 mx-auto px-8 py-3.5 bg-white text-[var(--accent)] rounded-xl font-semibold hover:bg-[#faf7f2] transition-colors"
            >
              <Icon.userPlus className="w-5 h-5" />
              무료로 시작하기
            </button>
          </Reveal>
        </section>
      )}

      {/* Footer */}
      <footer
        id="contact"
        className="px-8 py-10 bg-[#17110b] text-[#d9d2c8] text-center text-sm"
      >
        <p className="flex items-center justify-center gap-1.5">
          <Icon.mail className="w-4 h-4" />
          문의: support@catholic.com
        </p>
        <p className="mt-2 text-[#9a9189]">
          © 2026 KLifeOS. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

function StatItem({ icon, title, label }) {
  const IconComp = Icon[icon];
  return (
    <div className="flex flex-col items-center">
      {IconComp && <IconComp className="w-6 h-6 text-[var(--accent)] mb-2" />}
      <div className="text-base md:text-xl font-extrabold text-[var(--accent)]">
        {title}
      </div>
      <div className="text-xs md:text-sm text-[#6b625a] mt-1">{label}</div>
    </div>
  );
}

function FeatureCard({ icon, title, desc, tags }) {
  const IconComp = Icon[icon];
  return (
    <div className="h-full p-6 bg-white rounded-2xl shadow-sm border border-black/5 text-center hover:shadow-md hover:-translate-y-1 transition">
      <div className="flex items-center justify-center w-14 h-14 mx-auto mb-4 bg-[var(--accent-soft)] rounded-xl text-[var(--accent)]">
        {IconComp && <IconComp className="w-7 h-7" />}
      </div>
      <h3 className="font-semibold text-lg mb-2 text-[#17110b]">{title}</h3>
      <p className="text-[#6b625a] text-sm">{desc}</p>
      {tags && (
        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {tags.map((t) => {
            const TagIcon = Icon[t.icon];
            return (
              <span
                key={t.label}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--accent)] bg-[var(--accent-soft)] rounded-full"
              >
                {TagIcon && <TagIcon className="w-3.5 h-3.5" />}
                {t.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StepItem({ icon, step, title, desc }) {
  const IconComp = Icon[icon];
  return (
    <div className="h-full p-6 bg-white rounded-2xl border border-black/5">
      <div className="flex items-center gap-3 mb-3">
        <div className="flex items-center justify-center w-10 h-10 text-[var(--accent)] bg-[var(--accent-soft)] rounded-lg">
          {IconComp && <IconComp className="w-5 h-5" />}
        </div>
        <span className="text-xs font-bold text-[var(--accent)]">
          STEP {step}
        </span>
      </div>
      <h3 className="font-semibold text-lg mb-1 text-[#17110b]">{title}</h3>
      <p className="text-[#6b625a] text-sm">{desc}</p>
    </div>
  );
}

export default IntroPage;
