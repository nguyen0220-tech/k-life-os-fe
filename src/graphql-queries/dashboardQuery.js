// graphql-queries/dashboardQuery.js;

import { gql } from "@apollo/client";

/**
 * Dùng cho HomePage: lấy toàn bộ dữ liệu dashboard trong 1 request qua
 * root field `myDashboard`.
 *   - visa / topik / gpa      : khối 비자 정보 + 학업 정보
 *   - weeklyWorkHours         : vòng tròn giờ làm thêm
 *   - todayCourses            : khối 오늘의 수업
 *
 * HomePage KHÔNG hiển thị tên / avatar (AppShell lo phần đó bằng
 * NAVBAR_PROFILE_QUERY) và không cần academicYear / certifiedUniversity.
 */
export const HOME_DASHBOARD_QUERY = gql`
  query {
    myDashboard {
      visa
      visaExpire
      topikLevel
      topikExpire
      gpa

      weeklyWorkHours {
        allowedWorkMinutes
        totalWorkMinutes
        timeStatus
      }

      todayCourses {
        id
        courseName
        credits
        type
        courseTimes {
          id
          dayOfWeek
          startTime
          endTime
          location
        }
      }
    }
  }
`;
