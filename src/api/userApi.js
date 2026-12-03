// src/api/userApi.js
import { client } from "./apolloApi.js";
import {
  USERS_QUERY,
  ADMIN_DASHBOARD_QUERY,
} from "../graphql-queries/userQueries";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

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

/**
 * 관리자 대시보드 조회
 * @param {number} days - 조회 일수 (3, 7, 10, 14)
 */
export async function fetchAdminDashboard(days) {
  const { data } = await client.query({
    query: ADMIN_DASHBOARD_QUERY,
    variables: { days },
    fetchPolicy: "network-only",
  });
  return data.adminDashboard;
}

/**
 * 회원 목록 조회 (페이지네이션)
 * @param {number} page - 0-base 페이지 번호
 * @param {number} size - 페이지당 개수
 */
export async function fetchUsers(page, size) {
  const { data } = await client.query({
    query: USERS_QUERY,
    variables: { page, size },
    fetchPolicy: "network-only",
  });
  return data.users; // { data: User[], page: { page, size, hasNext } }
}

/**
 * 회원 차단
 * POST /user/manager/{userId}/block
 * @param {number|string} userId
 * @param {string} reason
 */
export async function blockUser(userId, reason) {
  const res = await fetch(`${BASE_URL}/api/user/manager/${userId}/block`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ reason }),
  });

  return handleResponse(res);
}

/**
 * 회원 차단 해제
 * POST /user/manager/{userId}/unblock
 * @param {number|string} userId
 */
export async function unblockUser(userId) {
  const res = await fetch(`${BASE_URL}/api/user/manager/${userId}/unblock`, {
    method: "POST",
    headers: authHeaders(),
  });

  return handleResponse(res);
}
