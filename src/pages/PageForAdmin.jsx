// src/pages/PageForAdmin.jsx
import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { decodeJwtPayload } from "../components/jwt";
import { Icon } from "../components/icons";
import { logout as logoutApi } from "../api/authApi";
import {
  fetchAdminDashboard,
  fetchUsers,
  blockUser,
  unblockUser,
} from "../api/userApi";
import { fetchYearlyHolidays, updateYearlyHolidays } from "../api/holidayApi";

// ===== Shared dark/gold theme (đồng bộ với AuthPage) =====
const cardClass =
  "rounded-[18px] p-4 sm:p-6 border border-white/10 bg-[rgba(28,31,36,0.6)] backdrop-blur-xl";
const goldText = "text-[#e8c682]";
const dangerBtnClass =
  "flex items-center gap-1.5 px-4 py-2 min-h-11 rounded-lg text-sm font-medium whitespace-nowrap text-[#f2ead9] border border-white/15 hover:border-red-400/60 hover:text-red-400 transition-colors disabled:opacity-50 disabled:hover:border-white/15 disabled:hover:text-[#f2ead9]";
// Lưu ý: input/textarea dùng text-base (16px) để iOS Safari không tự zoom khi focus.
const inputClass =
  "px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-[#f2ead9] placeholder-[#6b7178] text-base outline-none transition-colors focus:border-[#e8c682] focus:bg-white/10";
const outlineBtnClass =
  "px-4 py-3 text-sm font-medium text-[#e8c682] border border-[#e8c682]/50 rounded-lg hover:bg-[#e8c682]/10 whitespace-nowrap disabled:opacity-50 transition-colors";
const solidGoldBtnClass =
  "flex items-center justify-center gap-1.5 px-4 py-3 rounded-lg font-semibold text-sm text-[#241a08] bg-gradient-to-r from-[#e8c682] to-[#a9762f] hover:brightness-110 transition disabled:opacity-60 active:scale-[0.98] whitespace-nowrap";
// Nút icon vuông (>= 44px để dễ bấm trên điện thoại)
const iconBtnClass =
  "grid h-11 w-11 place-items-center rounded-lg border border-white/10 transition-colors disabled:opacity-40";
// Chip điều hướng nhanh trong trang
const chipClass =
  "inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-sm text-[#f2ead9] whitespace-nowrap hover:border-[#e8c682]/60 hover:text-[#e8c682] transition-colors";

// Icon dùng cho từng ô thống kê (map theo thứ tự stats bên dưới)
const STAT_ICONS = [Icon.users, Icon.userPlus, Icon.mail, Icon.google];

// Số ngày cho phép chọn ở dashboard
const DAY_OPTIONS = [3, 7, 10, 14];
const DEFAULT_DAYS = 3;

// Che bớt email (dữ liệu cá nhân): abc@example.com -> a***@example.com
const maskEmail = (email) => {
  if (!email) return "";
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 1)}***@${domain}`;
};

// Chọn số ngày: 3 / 7 / 10 / 14
function DaysPicker({ value, onChange, disabled }) {
  return (
    <div role="group" aria-label="조회 기간" className="flex flex-wrap gap-2">
      {DAY_OPTIONS.map((d) => {
        const active = d === value;
        return (
          <button
            key={d}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(d)}
            className={`inline-flex min-h-11 min-w-[56px] items-center justify-center rounded-full border px-4 text-sm transition-colors disabled:opacity-60 ${
              active
                ? "border-transparent bg-gradient-to-r from-[#e8c682] to-[#a9762f] font-semibold text-[#241a08]"
                : "border-white/15 text-[#f2ead9] hover:border-[#e8c682]/60 hover:text-[#e8c682]"
            }`}
          >
            {d}일
          </button>
        );
      })}
    </div>
  );
}

// Biểu đồ cột: đăng ký theo ngày (dailySignups luôn đủ `days` ngày)
function SignupChart({ items, days }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  const total = items.reduce((sum, i) => sum + i.count, 0);
  const labelStep = days <= 7 ? 1 : 2;

  return (
    <div className={cardClass}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-[#f5f0e6]">가입자 추이</h2>
        <span className="text-xs text-[#8a8f96]">
          최근 {days}일 · 합계 {total.toLocaleString()}명
        </span>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#8a8f96]">
          표시할 데이터가 없습니다.
        </p>
      ) : (
        <>
          <div
            role="img"
            aria-label={`최근 ${days}일 일별 가입자 수 막대 그래프`}
            className="flex h-40 items-end gap-1.5 border-b border-white/10 sm:gap-2"
          >
            {items.map((it, idx) => {
              const isLast = idx === items.length - 1;
              return (
                <div
                  key={it.date}
                  title={`${it.date}: ${it.count}명`}
                  className="flex h-full flex-1 flex-col items-center justify-end"
                >
                  <span className="mb-1 text-[11px] text-[#8a8f96]">
                    {it.count}
                  </span>
                  <div
                    style={{
                      height:
                        it.count === 0 ? "3px" : `${(it.count / max) * 80}%`,
                    }}
                    className={`w-full rounded-t ${
                      isLast ? "bg-[#e8c682]" : "bg-[#e8c682]/35"
                    } ${it.count === 0 ? "opacity-50" : ""}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex gap-1.5 sm:gap-2">
            {items.map((it, idx) => (
              <span
                key={it.date}
                className="flex-1 text-center text-[10px] text-[#8a8f96] sm:text-xs"
              >
                {idx % labelStep === 0 || idx === items.length - 1
                  ? it.date.slice(5)
                  : ""}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// Phân bố loại visa: visa = null được hiển thị là "미등록"
function VisaDistribution({ items }) {
  return (
    <div className={cardClass}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-[#f5f0e6]">
          비자 종류 분포
        </h2>
        <span className="text-xs text-[#8a8f96]">전체 회원 기준</span>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#8a8f96]">
          표시할 데이터가 없습니다.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((v) => {
            const rate = Number(v.rate) || 0;
            return (
              <li key={v.visa ?? "none"}>
                <div className="flex justify-between text-sm text-[#f2ead9]">
                  <span>{v.visa ?? "미등록"}</span>
                  <span className="text-[#c9cdd3]">
                    {v.count.toLocaleString()}명 · {rate.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-white/10">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-[#e8c682] to-[#a9762f]"
                    style={{ width: `${Math.min(100, Math.max(0, rate))}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PageForAdmin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  // Bảo vệ tối thiểu ở phía client: nếu không có token hoặc role không phải
  // ROLE_ADMIN thì đá về trang đăng nhập. Việc bảo vệ thật sự vẫn phải nằm ở server.
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const payload = decodeJwtPayload(token);

    if (!token || payload?.role !== "ROLE_ADMIN") {
      navigate("/login", { replace: true });
      return;
    }

    setUsername(localStorage.getItem("username") || payload?.username || "");
    setAuthorized(true);
  }, [navigate]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      // authApi.logout()이 서버에 /auth/logout 호출 + accessToken/username 정리까지 처리함.
      await logoutApi();
    } finally {
      // role은 authApi.logout()에서 지워주지 않으므로 여기서 별도로 정리
      localStorage.removeItem("role");
      navigate("/login", { replace: true });
    }
  };

  // ===== 대시보드 (페이지 진입 시 adminDashboard 만 조회) =====
  const [dashDays, setDashDays] = useState(DEFAULT_DAYS);
  const [dashboard, setDashboard] = useState(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [dashError, setDashError] = useState("");
  const dashReqId = useRef(0);

  const loadDashboard = async (days = dashDays) => {
    const reqId = ++dashReqId.current; // 날짜를 빠르게 바꿔도 마지막 요청만 반영
    setDashLoading(true);
    setDashError("");
    try {
      const result = await fetchAdminDashboard(days);
      if (reqId === dashReqId.current) setDashboard(result);
    } catch (err) {
      if (reqId === dashReqId.current) {
        setDashError(err.message || "대시보드를 불러오지 못했습니다.");
      }
    } finally {
      if (reqId === dashReqId.current) setDashLoading(false);
    }
  };

  useEffect(() => {
    if (!authorized) return;
    loadDashboard(dashDays);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, dashDays]);

  const summary = dashboard?.signupsSummary;
  const fmt = (v) => (v == null ? "—" : Number(v).toLocaleString());
  const stats = [
    { label: "전체 회원", value: fmt(summary?.totalUsers) },
    { label: "오늘 가입", value: fmt(summary?.todaySignups) },
    {
      label: "이메일 인증 대기",
      value: fmt(summary?.pendingEmailVerificationCount),
    },
    { label: "소셜(OAuth2) 가입", value: fmt(dashboard?.oauth2Signups) },
  ];

  // ===== 회원 목록 관리 (「회원 목록 보기」를 눌렀을 때만 조회) =====
  const PAGE_SIZE = 10;
  const [usersOpened, setUsersOpened] = useState(false);
  const [userPage, setUserPage] = useState(0); // 0-base
  const [users, setUsers] = useState([]);
  const [userPageInfo, setUserPageInfo] = useState(null); // { page, size, hasNext }
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");

  const [actionTargetId, setActionTargetId] = useState(null); // 처리 중인 row id
  const [actionError, setActionError] = useState("");

  const [blockTarget, setBlockTarget] = useState(null); // 차단할 User 객체
  const [blockReason, setBlockReason] = useState("");
  const [blockSubmitting, setBlockSubmitting] = useState(false);

  const loadUsers = async (page = userPage) => {
    setUsersLoading(true);
    setUsersError("");
    try {
      const result = await fetchUsers(page, PAGE_SIZE);
      setUsers(result?.data ?? []);
      setUserPageInfo(result?.page ?? null);
    } catch (err) {
      setUsers([]);
      setUsersError(err.message || "회원 목록을 불러오지 못했습니다.");
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (!usersOpened) return; // 처음에는 조회하지 않음
    loadUsers(userPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPage, usersOpened]);
  const hasNext = userPageInfo?.hasNext ?? false;

  // 처음 누르면 목록을 열고 조회, 이후에는 현재 페이지를 새로고침
  const handleViewUsers = () => {
    if (!usersOpened) {
      setUsersOpened(true);
      return;
    }
    loadUsers(userPage);
  };

  const handlePrevPage = () => {
    setUserPage((p) => Math.max(0, p - 1));
  };

  const handleNextPage = () => {
    if (!hasNext) return;
    setUserPage((p) => p + 1);
  };

  const openBlockModal = (user) => {
    setActionError("");
    setBlockReason("");
    setBlockTarget(user);
  };

  const closeBlockModal = () => {
    setBlockTarget(null);
    setBlockReason("");
  };

  const handleConfirmBlock = async () => {
    if (!blockTarget) return;
    if (!blockReason.trim()) {
      setActionError("차단 사유를 입력해주세요.");
      return;
    }
    setBlockSubmitting(true);
    setActionError("");
    try {
      await blockUser(blockTarget.id, blockReason.trim());
      closeBlockModal();
      await loadUsers(userPage);
    } catch (err) {
      setActionError(err.message || "회원 차단에 실패했습니다.");
    } finally {
      setBlockSubmitting(false);
    }
  };

  const handleUnblock = async (user) => {
    setActionTargetId(user.id);
    setActionError("");
    try {
      await unblockUser(user.id);
      await loadUsers(userPage);
    } catch (err) {
      setActionError(err.message || "차단 해제에 실패했습니다.");
    } finally {
      setActionTargetId(null);
    }
  };

  // ===== 공휴일 관리 (조회 / 업데이트) =====
  const [holidayYear, setHolidayYear] = useState(
    String(new Date().getFullYear()),
  );
  const [holidays, setHolidays] = useState([]);
  const [hasSearchedHolidays, setHasSearchedHolidays] = useState(false);
  const [holidayLoading, setHolidayLoading] = useState(false);
  const [holidayError, setHolidayError] = useState("");
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [updateMessage, setUpdateMessage] = useState("");

  const handleHolidayYearChange = (e) => {
    setHolidayYear(e.target.value);
    setHolidayError("");
    setUpdateError("");
    setUpdateMessage("");
  };

  const handleViewHolidays = async () => {
    if (!holidayYear) {
      setHolidayError("연도를 입력해주세요.");
      return;
    }
    setHolidayError("");
    setUpdateError("");
    setUpdateMessage("");
    setHolidayLoading(true);
    try {
      const data = await fetchYearlyHolidays(holidayYear);
      setHolidays(data);
    } catch (err) {
      setHolidays([]);
      setHolidayError(err.message || "공휴일 데이터를 불러오지 못했습니다.");
    } finally {
      setHasSearchedHolidays(true);
      setHolidayLoading(false);
    }
  };

  const handleUpdateHolidays = async () => {
    if (!holidayYear) {
      setUpdateError("연도를 입력해주세요.");
      return;
    }
    setUpdateError("");
    setHolidayError("");
    setUpdateMessage("");
    setUpdateLoading(true);
    try {
      const message = await updateYearlyHolidays(holidayYear);
      setUpdateMessage(message || "공휴일 데이터가 업데이트되었습니다.");
      // 업데이트 직후 최신 데이터를 바로 보여준다
      const data = await fetchYearlyHolidays(holidayYear);
      setHolidays(data);
      setHasSearchedHolidays(true);
    } catch (err) {
      setUpdateError(err.message || "공휴일 데이터 업데이트에 실패했습니다.");
    } finally {
      setUpdateLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05060a] text-[#f2ead9]">
      {/* Top bar */}
      <header className="border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-lg font-bold text-white">
              KLifeOS
            </Link>
            <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full border border-[#e8c682]/40 text-[#e8c682]">
              <Icon.shield className="w-3.5 h-3.5" />
              Admin
            </span>
          </div>

          <div className="ml-auto flex items-center gap-3 sm:gap-4 min-w-0">
            <span className="flex min-w-0 items-center gap-1.5 text-sm text-[#8a8f96]">
              <Icon.user className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-[9rem] sm:max-w-none">
                {username && `${username}님`}
              </span>
            </span>
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className={dangerBtnClass}
            >
              <Icon.logout className="w-4 h-4" />
              {isLoggingOut ? "로그아웃 중..." : "로그아웃"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex flex-col gap-6 sm:gap-8">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#f5f0e6] flex items-center gap-2">
            <Icon.gear className="w-6 h-6 text-[#e8c682]" />
            관리자 대시보드
          </h1>
          <p className="text-sm text-[#8a8f96] mt-1">
            유학생 회원, 비자, TOPIK, 인증대학 현황을 이곳에서 관리하세요.
          </p>
        </div>

        {/* Điều hướng nhanh trong trang */}
        <nav aria-label="관리 메뉴" className="flex gap-2 overflow-x-auto">
          <a href="#dashboard" className={chipClass}>
            가입 현황
          </a>
          <a href="#members" className={chipClass}>
            회원 목록
          </a>
          <a href="#holidays" className={chipClass}>
            공휴일 관리
          </a>
        </nav>

        {/* 가입 현황: 기간 선택 + 통계 + 차트 */}
        <section
          id="dashboard"
          className="flex flex-col gap-4 sm:gap-6 scroll-mt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#f5f0e6] flex items-center gap-2">
              <Icon.chart className="w-4.5 h-4.5 text-[#e8c682]" />
              가입 현황
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <DaysPicker
                value={dashDays}
                onChange={setDashDays}
                disabled={dashLoading}
              />
              <button
                type="button"
                onClick={() => loadDashboard(dashDays)}
                disabled={dashLoading}
                aria-label="새로고침"
                className={`${iconBtnClass} text-[#e8c682] hover:border-[#e8c682]/50`}
              >
                {dashLoading ? (
                  <Icon.spinner className="w-4 h-4 animate-spin" />
                ) : (
                  <Icon.refresh className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {dashError && (
            <div className="px-4 py-2 bg-red-500/10 text-red-400 text-sm rounded-lg flex items-center gap-2">
              <Icon.alert className="w-4 h-4 shrink-0" />
              {dashError}
            </div>
          )}

          {/* Stat cards: 2x2 trên điện thoại, 4 cột trên màn hình lớn */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {stats.map((s, i) => {
              const StatIcon = STAT_ICONS[i];
              return (
                <div key={s.label} className={cardClass}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-[#8a8f96]">{s.label}</p>
                    {StatIcon && (
                      <StatIcon className="w-4 h-4 text-[#e8c682]/70 shrink-0" />
                    )}
                  </div>
                  <p
                    className={`text-2xl sm:text-3xl font-semibold mt-2 ${goldText}`}
                  >
                    {s.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            className={`grid gap-3 sm:gap-4 lg:grid-cols-2 transition-opacity ${
              dashLoading && dashboard ? "opacity-60" : ""
            }`}
          >
            <SignupChart
              items={dashboard?.dailySignups ?? []}
              days={dashDays}
            />
            <VisaDistribution items={dashboard?.visaDistribution ?? []} />
          </div>
        </section>

        {/* 회원 목록 */}
        <section id="members" className={`${cardClass} scroll-mt-6`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#f5f0e6] flex items-center gap-2">
              <Icon.users className="w-4.5 h-4.5 text-[#e8c682]" />
              회원 목록
            </h2>
            <button
              type="button"
              onClick={handleViewUsers}
              disabled={usersLoading}
              className={`${outlineBtnClass} flex items-center gap-1.5`}
            >
              <Icon.search className="w-4 h-4" />
              {usersLoading
                ? "조회 중..."
                : usersOpened
                  ? "새로고침"
                  : "회원 목록 보기"}
            </button>
          </div>

          {actionError && (
            <div className="mb-4 px-4 py-2 bg-red-500/10 text-red-400 text-sm rounded-lg flex items-center gap-2">
              <Icon.alert className="w-4 h-4 shrink-0" />
              {actionError}
            </div>
          )}

          {/* Bảng rộng cuộn ngang trong khung, không bóp cột trên điện thoại */}
          <div className="rounded-lg border border-white/10 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm whitespace-nowrap">
              <thead>
                <tr className="text-left text-[#8a8f96] border-b border-white/10">
                  <th className="px-4 py-3 font-medium">아이디</th>
                  <th className="px-4 py-3 font-medium">이름</th>
                  <th className="px-4 py-3 font-medium">이메일</th>
                  <th className="px-4 py-3 font-medium">비자</th>
                  <th className="px-4 py-3 font-medium">TOPIK</th>
                  <th className="px-4 py-3 font-medium">상태</th>
                  <th className="px-4 py-3 font-medium text-right">작업</th>
                </tr>
              </thead>
              <tbody>
                {!usersOpened ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-[#8a8f96]"
                    >
                      '회원 목록 보기'를 눌러주세요.
                    </td>
                  </tr>
                ) : usersLoading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-[#8a8f96]"
                    >
                      불러오는 중...
                    </td>
                  </tr>
                ) : usersError ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-red-400"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Icon.alert className="w-4 h-4" />
                        {usersError}
                      </span>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-[#8a8f96]"
                    >
                      표시할 데이터가 없습니다.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr
                      key={u.id}
                      className="border-b border-white/5 last:border-0"
                    >
                      <td className="px-4 py-3 text-[#f2ead9]">{u.username}</td>
                      <td className="px-4 py-3 text-[#c9cdd3]">
                        {u.lastName}
                        {u.firstName}
                      </td>
                      <td className="px-4 py-3 text-[#8a8f96]">
                        {maskEmail(u.email)}
                      </td>
                      <td className="px-4 py-3 text-[#c9cdd3]">{u.visa}</td>
                      <td className="px-4 py-3 text-[#c9cdd3]">
                        {u.topikLevel}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            u.isBlocked
                              ? "bg-red-500/10 text-red-400"
                              : "bg-[#7fd99a]/10 text-[#7fd99a]"
                          }`}
                        >
                          {u.isBlocked ? (
                            <Icon.lock className="w-3.5 h-3.5" />
                          ) : (
                            <Icon.check className="w-3.5 h-3.5" />
                          )}
                          {u.isBlocked ? "차단됨" : "정상"}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center justify-end gap-2">
                          {u.isBlocked ? (
                            <button
                              type="button"
                              onClick={() => handleUnblock(u)}
                              disabled={actionTargetId === u.id}
                              title="차단 해제"
                              aria-label={`${u.username} 차단 해제`}
                              className={`${iconBtnClass} text-[#7fd99a] hover:bg-[#7fd99a]/10`}
                            >
                              <Icon.unlock className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openBlockModal(u)}
                              title="차단"
                              aria-label={`${u.username} 차단`}
                              className={`${iconBtnClass} text-red-400 hover:bg-red-500/10`}
                            >
                              <Icon.lock className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination: 목록을 연 뒤에만 표시 */}
          {usersOpened && (
            <div className="flex items-center justify-end gap-3 mt-4">
              <span className="text-xs text-[#8a8f96]">
                {userPage + 1} 페이지
              </span>
              <button
                type="button"
                onClick={handlePrevPage}
                disabled={userPage === 0 || usersLoading}
                aria-label="이전 페이지"
                className={`${iconBtnClass} text-[#c9cdd3] hover:border-[#e8c682]/50`}
              >
                <Icon.chevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextPage}
                disabled={!hasNext || usersLoading}
                aria-label="다음 페이지"
                className={`${iconBtnClass} text-[#c9cdd3] hover:border-[#e8c682]/50`}
              >
                <Icon.chevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>

        {/* 공휴일 관리: 외부 API 데이터 조회 및 DB 업데이트 */}
        <section id="holidays" className={`${cardClass} scroll-mt-6`}>
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#f5f0e6] flex items-center gap-2">
              <Icon.calendar className="w-4.5 h-4.5 text-[#e8c682]" />
              공휴일 관리
            </h2>
            <p className="text-xs text-[#8a8f96] mt-1">
              연도를 입력해 공휴일 데이터를 조회하거나, 외부 API로부터 최신
              데이터를 가져와 DB에 업데이트합니다.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
            <div className="relative sm:w-40">
              <Icon.calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a8f96] pointer-events-none" />
              <input
                type="number"
                inputMode="numeric"
                aria-label="연도"
                placeholder="연도 (예: 2026)"
                value={holidayYear}
                onChange={handleHolidayYearChange}
                className={`${inputClass} w-full pl-10`}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleViewHolidays}
                disabled={holidayLoading}
                className={`${outlineBtnClass} flex items-center gap-1.5`}
              >
                <Icon.search className="w-4 h-4" />
                {holidayLoading ? "조회 중..." : "데이터 보기"}
              </button>
              <button
                type="button"
                onClick={handleUpdateHolidays}
                disabled={updateLoading}
                className={solidGoldBtnClass}
              >
                <Icon.check className="w-4 h-4" />
                {updateLoading ? "업데이트 중..." : "데이터 업데이트"}
              </button>
            </div>
          </div>

          {holidayError && (
            <div className="mb-4 px-4 py-2 bg-red-500/10 text-red-400 text-sm rounded-lg flex items-center gap-2">
              <Icon.alert className="w-4 h-4 shrink-0" />
              {holidayError}
            </div>
          )}
          {updateError && (
            <div className="mb-4 px-4 py-2 bg-red-500/10 text-red-400 text-sm rounded-lg flex items-center gap-2">
              <Icon.alert className="w-4 h-4 shrink-0" />
              {updateError}
            </div>
          )}
          {updateMessage && (
            <div className="mb-4 px-4 py-2 bg-green-500/10 text-green-400 text-sm rounded-lg flex items-center gap-2">
              <Icon.check className="w-4 h-4 shrink-0" />
              {updateMessage}
            </div>
          )}

          <div className="rounded-lg border border-white/10 overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm whitespace-nowrap">
              <thead>
                <tr className="text-left text-[#8a8f96] border-b border-white/10">
                  <th className="px-4 py-3 font-medium">날짜</th>
                  <th className="px-4 py-3 font-medium">공휴일명</th>
                  <th className="px-4 py-3 font-medium">구분</th>
                  <th className="px-4 py-3 font-medium">순번</th>
                </tr>
              </thead>
              <tbody>
                {holidays.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-[#8a8f96]"
                    >
                      {hasSearchedHolidays
                        ? "해당 연도의 공휴일 데이터가 없습니다."
                        : "연도를 입력하고 '데이터 보기'를 눌러주세요."}
                    </td>
                  </tr>
                ) : (
                  holidays.map((h) => (
                    <tr
                      key={`${h.date}-${h.seq}`}
                      className="border-b border-white/5 last:border-0"
                    >
                      <td className="px-4 py-3 text-[#c9cdd3]">{h.date}</td>
                      <td className="px-4 py-3 text-[#f2ead9]">{h.dateName}</td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            h.isHoliday ? "text-[#e8c682]" : "text-[#8a8f96]"
                          }
                        >
                          {h.isHoliday ? "공휴일" : "기념일"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#8a8f96]">{h.seq}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* 회원 차단 모달 */}
      {blockTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className={`${cardClass} w-full max-w-sm`}>
            <div className="flex items-center gap-2 mb-3 text-red-400">
              <Icon.alert className="w-5 h-5" />
              <h3 className="text-base font-semibold text-[#f5f0e6]">
                회원 차단
              </h3>
            </div>
            <p className="text-sm text-[#8a8f96] mb-4">
              <span className="text-[#f2ead9]">{blockTarget.username}</span>{" "}
              님을 차단하시겠습니까? 차단 사유를 입력해주세요.
            </p>
            <textarea
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="차단 사유"
              aria-label="차단 사유"
              rows={3}
              className={`${inputClass} w-full resize-none mb-4`}
            />
            {actionError && (
              <div className="mb-4 px-3 py-2 bg-red-500/10 text-red-400 text-xs rounded-lg flex items-center gap-1.5">
                <Icon.alert className="w-3.5 h-3.5 shrink-0" />
                {actionError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeBlockModal}
                disabled={blockSubmitting}
                className={outlineBtnClass}
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmBlock}
                disabled={blockSubmitting}
                className="flex items-center gap-1.5 px-4 py-3 rounded-lg font-semibold text-sm text-white bg-red-500 hover:brightness-110 transition disabled:opacity-60 active:scale-[0.98] whitespace-nowrap"
              >
                <Icon.lock className="w-4 h-4" />
                {blockSubmitting ? "처리 중..." : "차단하기"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PageForAdmin;
