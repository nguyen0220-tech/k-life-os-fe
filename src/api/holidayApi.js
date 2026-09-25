// src/api/holidayApi.js
import { client } from "./apolloApi.js";
import { HOLIDAYS_QUERY } from "../graphql-queries/holidayQuery";

// 2개의 REST 관리자 API를 호출하는 함수. (HolidayOpenApiController: GET/POST open-api/holiday?year=YYYY)
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ""; // 프로젝트 환경변수명에 맞게 수정

function authHeaders(extra = {}) {
  const token = localStorage.getItem("accessToken"); // ⚠️ 프로젝트의 실제 토큰 저장 방식에 맞게 수정 필요
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function handleResponse(res) {
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const message = body?.message ?? `요청 실패 (${res.status})`;
    throw new Error(message);
  }
  return body?.data;
}

export async function fetchHolidays(yearMonth) {
  const { data } = await client.query({
    query: HOLIDAYS_QUERY,
    variables: { yearMonth }, // "YYYY-MM"
    fetchPolicy: "network-only",
  });
  return data.holidays ?? [];
}

/**
 * 특정 연도의 공휴일 목록을 조회한다. (GET open-api/holiday?year=YYYY)
 * @param {string|number} year - "2026" 형태의 연도
 * @returns {Promise<Array>} Holiday 배열
 */
export async function fetchYearlyHolidays(year) {
  const params = new URLSearchParams({ year });

  const res = await fetch(`${BASE_URL}/open-api/holiday?${params}`, {
    method: "GET",
    headers: authHeaders(),
  });

  const data = await handleResponse(res);
  return data ?? [];
}

/**
 * 특정 연도의 공휴일 데이터를 외부 API에서 가져와 DB에 업데이트한다. (POST open-api/holiday?year=YYYY)
 * @param {string|number} year - "2026" 형태의 연도
 * @returns {Promise<string>} 서버가 반환한 결과 메시지
 */
export async function updateYearlyHolidays(year) {
  const params = new URLSearchParams({ year });

  const res = await fetch(`${BASE_URL}/open-api/holiday?${params}`, {
    method: "POST",
    headers: authHeaders(),
  });

  return handleResponse(res);
}
