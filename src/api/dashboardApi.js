// src/api/dashboardApi.js

import { client } from "./apolloApi.js";
import { HOME_DASHBOARD_QUERY } from "../graphql-queries/dashboardQuery";

/**
 * Lấy dữ liệu dashboard cho HomePage.
 * Trả về object `myDashboard`:
 *   { visa, visaExpire, topikLevel, topikExpire, gpa,
 *     weeklyWorkHours { allowedWorkMinutes, totalWorkMinutes, timeStatus },
 *     todayCourses [{ id, courseName, credits, type, courseTimes[] }] }
 */
export async function fetchMyDashboard() {
  const { data } = await client.query({
    query: HOME_DASHBOARD_QUERY,
    // "Hôm nay" thay đổi theo ngày và giờ làm thêm thay đổi liên tục,
    // nên luôn lấy mới từ server thay vì đọc cache.
    fetchPolicy: "network-only",
  });
  return data.myDashboard;
}
