// graphql-queries/dashboardQuery.js

import { gql } from "@apollo/client";

/**
 * Dùng cho HomePage: lấy toàn bộ dữ liệu dashboard trong 1 request qua
 * root field `myDashboard`.
 *   - visa / topik / gpa : khối 비자 정보 + 학업 정보
 *   - week.workSummary   : vòng tròn giờ làm thêm (phút)
 *   - week.days          : lịch tuần (7 phần tử, thứ Hai → Chủ nhật),
 *                          mỗi ngày có courses + shifts
 *   - week.alerts        : khối 지금 해야 할 일 (trùng lịch, sắp vượt giờ, visa/topik sắp hết hạn)
 *
 * HomePage KHÔNG hiển thị tên / avatar (AppShell lo phần đó bằng
 * NAVBAR_PROFILE_QUERY) và không cần academicYear / certifiedUniversity.
 */
export const HOME_DASHBOARD_QUERY = gql`
  query HomeDashboard {
    myDashboard {
      visa
      visaExpire
      visaRemainingDays
      topikLevel
      topikExpire
      topikRemainingDays
      gpa

      week {
        today
        weekStart
        weekEnd

        workSummary {
          allowedWorkMinutes
          completedWorkMinutes
          plannedWorkMinutes
        }

        days {
          date
          dayOfWeek

          courses {
            timetableId
            courseId
            courseName
            startTime
            endTime
            location
            type
          }

          shifts {
            id
            contractId
            workPlace
            startTime
            endTime
            durationMinutes
            status
            conflictCourse
            conflictShift
            endsNextDay
          }
        }

        alerts {
          code
          severity
          message
          contractId
        }
      }
    }
  }
`;
