// src/api/timetableApi.js
//
// Cùng cấu trúc với profileApi.js:
//   - Truy vấn dữ liệu (đọc): qua Apollo (client.query).
//   - Thao tác ghi (tạo / xóa / thêm môn / xóa môn): qua fetch REST + authHeaders + handleResponse.

import { client } from "./apolloApi.js";
import {
  TIMETABLES_QUERY,
  CURRENT_TIMETABLE_QUERY,
} from "../graphql-queries/timetableQueries";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

// Giá trị khớp với enum Semester ở backend (dùng cho form tạo)
export const SEMESTERS = [
  { value: "FIRST", label: "1 학기" },
  { value: "SECOND", label: "2 학기" },
];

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

// ---- Truy vấn (Apollo) ----
// Lưu ý: dữ liệu trả về dùng startDate/endDate (GraphQL), trong khi request tạo
// (REST) dùng startDay/endDay. year và semester đều là String ở schema GraphQL.

/**
 * Danh sách tất cả học kỳ đã đăng ký.
 * -> [{ id, startDate, endDate, year, semester, ongoing }]
 */
export async function fetchTimetables() {
  const { data } = await client.query({
    query: TIMETABLES_QUERY,
    fetchPolicy: "network-only",
  });
  // schema là [Timetable] (phần tử có thể null) -> lọc bỏ null cho an toàn
  return (data.timetables ?? []).filter(Boolean);
}

/**
 * Thời khóa biểu của học kỳ hiện tại.
 * -> { id, startDate, endDate, year, semester, ongoing, courses: [...] } | null
 * (null khi chưa có học kỳ nào đang diễn ra)
 */
export async function fetchCurrentTimetable() {
  const { data } = await client.query({
    query: CURRENT_TIMETABLE_QUERY,
    fetchPolicy: "network-only",
  });
  return data.currentTimetable ?? null;
}

// ---- Thao tác ghi (REST) ----

/**
 * Tạo thời khóa biểu.
 * BE: POST /api/timetable
 *   - @AuthenticationPrincipal Long userId -> lấy từ JWT (FE không cần gửi)
 *   - @RequestBody TimetableRequest { startDay, endDay, year, semester }
 *       startDay / endDay: LocalDate -> "YYYY-MM-DD"
 *       year: java.time.Year -> số, vd 2026
 *       semester: enum Semester -> "FIRST" | "SECOND"
 * Response: ApiResponse<Void> -> không có data (handleResponse trả về undefined)
 */
export async function createTimetable({ startDay, endDay, year, semester }) {
  const res = await fetch(`${API_BASE_URL}/api/timetable`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      startDay,
      endDay,
      year: Number(year),
      semester,
    }),
  });

  return handleResponse(res);
}

/**
 * Xóa thời khóa biểu.
 * BE: DELETE /api/timetable/{timetableId}
 * Response: ApiResponse<String> -> trả về message
 */
export async function deleteTimetable(timetableId) {
  const res = await fetch(`${API_BASE_URL}/api/timetable/${timetableId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  return handleResponse(res); // -> string message
}

/**
 * Thêm môn học vào thời khóa biểu.
 * BE: POST /api/timetables/{timetableId}/courses
 *   body: CourseRequest { courseName, credits, type, courseTimes[] }
 *     type: "ONLINE" | "OFFLINE"
 *     courseTimes[]: CourseTimeRequest
 *       { startTime: "HH:mm", endTime: "HH:mm", dayOfWeek: "MONDAY"…, location }
 *
 * Lưu ý: trong form (TimetableManagePage) mỗi dòng giờ học vẫn dùng tên nội bộ
 * `start` / `end`; hàm này đổi sang `startTime` / `endTime` khi gửi lên BE.
 * Nếu BE đặt tên khác, chỉ cần sửa hai dòng được đánh dấu bên dưới.
 *
 * Response: ApiResponse<Void> -> không có data
 */
export async function addCourseToTimetable(
  timetableId,
  { courseName, credits, type, courseTimes },
) {
  const res = await fetch(
    `${API_BASE_URL}/api/timetables/${timetableId}/courses`,
    {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        courseName: courseName.trim(),
        credits: Number(credits),
        type,
        courseTimes: courseTimes.map((t) => ({
          startTime: t.start,
          endTime: t.end,
          dayOfWeek: t.dayOfWeek,
          location: t.location.trim(),
        })),
      }),
    },
  );

  return handleResponse(res);
}

/**
 * Xóa một môn học.
 * BE: DELETE /api/timetables/courses/{courseId}
 *   - @AuthenticationPrincipal Long userId -> lấy từ JWT (FE không cần gửi)
 * Response: ApiResponse<String> -> trả về message
 */
export async function deleteCourse(courseId) {
  const res = await fetch(
    `${API_BASE_URL}/api/timetables/courses/${courseId}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    },
  );

  return handleResponse(res); // -> string message
}
