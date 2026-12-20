// src/api/dashboardApi.js

import { client } from "./apolloApi.js";
import { HOME_DASHBOARD_QUERY } from "../graphql-queries/dashboardQuery";

/**
 * Lấy dữ liệu dashboard cho HomePage.
 * Trả về object `myDashboard`:
 *   {
 *     visa, visaExpire, visaRemainingDays,
 *     topikLevel, topikExpire, topikRemainingDays,
 *     gpa,
 *     week: {
 *       today, weekStart, weekEnd,
 *       workSummary { allowedWorkMinutes, completedWorkMinutes, plannedWorkMinutes },
 *       days [{ date, dayOfWeek, courses[], shifts[] }],   // 7 phần tử, Thứ Hai → Chủ nhật
 *       alerts [{ code, severity, message, contractId }]
 *     }
 *   }
 */
export async function fetchMyDashboard() {
  const { data } = await client.query({
    query: HOME_DASHBOARD_QUERY,
    // Lịch tuần và giờ làm thêm thay đổi liên tục (ca làm mới, đổi trạng thái
    // PLANNED → TODAY → COMPLETED), nên luôn lấy mới từ server thay vì đọc cache.
    fetchPolicy: "network-only",
  });
  return data.myDashboard;
}
