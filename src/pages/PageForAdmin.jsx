// src/pages/PageForAdmin.jsx
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { decodeJwtPayload } from "../components/jwt";
import { Icon } from "../components/icons";
import { logout as logoutApi } from "../api/authApi";
import { fetchUsers, blockUser, unblockUser } from "../api/userApi";
import { fetchYearlyHolidays, updateYearlyHolidays } from "../api/holidayApi";

// ===== Shared dark/gold theme (đồng bộ với AuthPage) =====
const cardClass =
  "rounded-[18px] p-6 border border-white/10 bg-[rgba(28,31,36,0.6)] backdrop-blur-xl";
const goldText = "text-[#e8c682]";
const dangerBtnClass =
  "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-[#f2ead9] border border-white/15 hover:border-red-400/60 hover:text-red-400 transition-colors disabled:opacity-50 disabled:hover:border-white/15 disabled:hover:text-[#f2ead9]";
const inputClass =
  "px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-[#f2ead9] placeholder-[#6b7178] text-sm outline-none transition-colors focus:border-[#e8c682] focus:bg-white/10";
const outlineBtnClass =
  "px-4 py-3 text-sm font-medium text-[#e8c682] border border-[#e8c682]/50 rounded-lg hover:bg-[#e8c682]/10 whitespace-nowrap disabled:opacity-50 transition-colors";
const solidGoldBtnClass =
  "flex items-center justify-center gap-1.5 px-4 py-3 rounded-lg font-semibold text-sm text-[#241a08] bg-gradient-to-r from-[#e8c682] to-[#a9762f] hover:brightness-110 transition disabled:opacity-60 active:scale-[0.98] whitespace-nowrap";

// Icon dùng cho từng ô thống kê (map theo thứ tự stats bên dưới)
const STAT_ICONS = [Icon.users, Icon.visa, Icon.building, Icon.plus];

function PageForAdmin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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

  // ===== 회원 목록 관리 =====
  const PAGE_SIZE = 10;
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
    loadUsers(userPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPage]);
  const hasNext = userPageInfo?.hasNext ?? false;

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

  // TODO: thay bằng dữ liệu thật từ API quản trị (VD: /admin/stats)
  const stats = [
    { label: "Tổng số người dùng", value: "—" },
    { label: "Visa sắp hết hạn (30 ngày)", value: "—" },
    { label: "Chờ xác thực trường", value: "—" },
    { label: "Đăng ký hôm nay", value: "—" },
  ];

  return (
    <div className="min-h-screen bg-[#05060a] text-[#f2ead9]">
      {/* Top bar */}
      <header className="border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-lg font-bold text-white">
              KLifeOS
            </Link>
            <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full border border-[#e8c682]/40 text-[#e8c682]">
              <Icon.shield className="w-3.5 h-3.5" />
              Admin
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-sm text-[#8a8f96]">
              <Icon.user className="w-4 h-4" />
              {username && `${username}님`}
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

      <main className="max-w-6xl mx-auto px-6 py-10 flex flex-col gap-10">
        <div>
          <h1 className="text-2xl font-semibold text-[#f5f0e6] flex items-center gap-2">
            <Icon.gear className="w-6 h-6 text-[#e8c682]" />
            관리자 대시보드
          </h1>
          <p className="text-sm text-[#8a8f96] mt-1">
            유학생 회원, 비자, TOPIK, 인증대학 현황을 이곳에서 관리하세요.
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s, i) => {
            const StatIcon = STAT_ICONS[i];
            return (
              <div key={s.label} className={cardClass}>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#8a8f96]">{s.label}</p>
                  {StatIcon && (
                    <StatIcon className="w-4 h-4 text-[#e8c682]/70 shrink-0" />
                  )}
                </div>
                <p className={`text-3xl font-semibold mt-2 ${goldText}`}>
                  {s.value}
                </p>
              </div>
            );
          })}
        </div>

        {/* 회원 목록 */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#f5f0e6] flex items-center gap-2">
              <Icon.users className="w-4.5 h-4.5 text-[#e8c682]" />
              회원 목록
            </h2>
            <span className="text-xs text-[#5c6066]">
              {userPage + 1} 페이지
            </span>
          </div>

          {actionError && (
            <div className="mb-4 px-4 py-2 bg-red-500/10 text-red-400 text-sm rounded-lg flex items-center gap-2">
              <Icon.alert className="w-4 h-4 shrink-0" />
              {actionError}
            </div>
          )}

          <div className="rounded-lg border border-white/10 overflow-hidden">
            <table className="w-full text-sm">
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
                {usersLoading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-[#5c6066]"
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
                      className="px-4 py-8 text-center text-[#5c6066]"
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
                      <td className="px-4 py-3 text-[#8a8f96]">{u.email}</td>
                      <td className="px-4 py-3 text-[#c9cdd3]">{u.visa}</td>
                      <td className="px-4 py-3 text-[#c9cdd3]">
                        {u.topikLevel}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            u.isBlocked ? "text-red-400" : "text-[#7fd99a]"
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
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {u.isBlocked ? (
                            <button
                              type="button"
                              onClick={() => handleUnblock(u)}
                              disabled={actionTargetId === u.id}
                              title="차단 해제"
                              className="p-2 rounded-lg border border-white/10 text-[#7fd99a] hover:bg-[#7fd99a]/10 disabled:opacity-50 transition-colors"
                            >
                              <Icon.unlock className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openBlockModal(u)}
                              title="차단"
                              className="p-2 rounded-lg border border-white/10 text-red-400 hover:bg-red-500/10 transition-colors"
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

          {/* Pagination */}
          <div className="flex items-center justify-end gap-3 mt-4">
            <span className="text-xs text-[#8a8f96]">
              {userPage + 1} 페이지
            </span>
            <button
              type="button"
              onClick={handlePrevPage}
              disabled={userPage === 0}
              className="p-2 rounded-lg border border-white/10 text-[#c9cdd3] hover:border-[#e8c682]/50 disabled:opacity-40 transition-colors"
            >
              <Icon.chevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextPage}
              disabled={!hasNext}
              className="p-2 rounded-lg border border-white/10 text-[#c9cdd3] hover:border-[#e8c682]/50 disabled:opacity-40 transition-colors"
            >
              <Icon.chevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 공휴일 관리: 외부 API 데이터 조회 및 DB 업데이트 */}
        <div className={cardClass}>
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
                placeholder="연도 (예: 2026)"
                value={holidayYear}
                onChange={handleHolidayYearChange}
                className={`${inputClass} w-full pl-10`}
              />
            </div>
            <div className="flex gap-2">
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

          <div className="rounded-lg border border-white/10 overflow-hidden">
            <table className="w-full text-sm">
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
                      className="px-4 py-8 text-center text-[#5c6066]"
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
                            h.isHoliday ? "text-[#e8c682]" : "text-[#5c6066]"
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
        </div>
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
