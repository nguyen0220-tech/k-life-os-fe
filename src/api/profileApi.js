import { client } from "./apolloApi.js";
import {
  HOME_PROFILE_QUERY,
  PROFILE_SETTING_QUERY,
  NAVBAR_PROFILE_QUERY,
} from "../graphql-queries/profileQuery";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

function authHeaders(extra = {}) {
  const token = localStorage.getItem("accessToken");
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function handleResponse(res) {
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = body?.message ?? `요청 실패 (${res.status})`;
    throw new Error(message);
  }
  return body?.data;
}

// ---- 3 query riêng theo từng nơi dùng, tránh tải field không cần thiết ----
// Lưu ý: schema UserDashboard không có field fullName, chỉ có firstName/lastName
// (đều required) — mỗi query đều trả 2 field này, component tự ghép lại để hiển thị.

/** AppShell (navbar) — chỉ cần firstName/lastName + avatarUrl */
export async function fetchNavbarProfile() {
  const { data } = await client.query({
    query: NAVBAR_PROFILE_QUERY,
    fetchPolicy: "network-only",
  });
  return data.profile;
}

/** HomePage — cần thêm weeklyWorkHours để vẽ chart giờ làm thêm */
export async function fetchHomeProfile() {
  const { data } = await client.query({
    query: HOME_PROFILE_QUERY,
    fetchPolicy: "network-only",
  });
  return data.profile;
}

/** ProfileSettingPage — cần academicYear/certifiedUniversity, KHÔNG cần weeklyWorkHours */
export async function fetchProfileSettings() {
  const { data } = await client.query({
    query: PROFILE_SETTING_QUERY,
    fetchPolicy: "network-only",
  });
  return data.profile;
}

// ---- 4 API cập nhật profile theo từng nhóm ----

export async function uploadAvatar(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/api/profile/avatar`, {
    method: "POST",
    headers: authHeaders(), // KHÔNG set Content-Type, để browser tự set boundary cho multipart
    body: formData,
  });

  return handleResponse(res); // -> string: URL avatar mới
}

export async function updateInfo({ firstName, lastName }) {
  const res = await fetch(`${API_BASE_URL}/api/profile/info`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ firstName, lastName }),
  });

  return handleResponse(res); // -> string message
}

export async function updateVisa({ visa, visaExpire }) {
  const res = await fetch(`${API_BASE_URL}/api/profile/visa`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ visa, visaExpire }), // visaExpire dạng "YYYY-MM-DD"
  });

  return handleResponse(res);
}

export async function updateStudy({
  topikLevel,
  topikExpire,
  gpa,
  academicYear,
  certifiedUniversity,
}) {
  const res = await fetch(`${API_BASE_URL}/api/profile/study`, {
    method: "PATCH",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      topikLevel,
      topikExpire,
      gpa,
      academicYear,
      certifiedUniversity,
    }),
  });

  return handleResponse(res);
}

/**
 * Đổi mật khẩu.
 * BE: POST /api/profile/password
 *   - @AuthenticationPrincipal Long userId  -> lấy từ JWT (server tự giải mã, FE không cần gửi)
 *   - @RequestHeader("Authorization") String authHeader -> đã có sẵn qua authHeaders()
 *   - @RequestBody ChangePasswordRequest { oldPassword, newPassword, confirmPassword }
 * Response: ApiResponse<String> -> trả về message (vd: "비밀번호가 변경되었습니다")
 */
export async function changePassword({
  oldPassword,
  newPassword,
  confirmPassword,
}) {
  const res = await fetch(`${API_BASE_URL}/api/profile/password`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ oldPassword, newPassword, confirmPassword }),
  });

  return handleResponse(res); // -> string message
}
