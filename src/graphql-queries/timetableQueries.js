// src/graphql-queries/timetableQueries.js
import { gql } from "@apollo/client";

/** Danh sách tất cả thời khóa biểu (học kỳ) đã đăng ký, kèm môn học & giờ học */
export const TIMETABLES_QUERY = gql`
  query Timetables {
    timetables {
      id
      startDate
      endDate
      year
      semester
      ongoing
      courses {
        id
        courseName
        credits
        type
        courseTimes {
          id
          startTime
          endTime
          dayOfWeek
          location
        }
      }
    }
  }
`;

/** Thời khóa biểu của học kỳ hiện tại (có thể là null nếu chưa có) */
export const CURRENT_TIMETABLE_QUERY = gql`
  query CurrentTimetable {
    currentTimetable {
      id
      startDate
      endDate
      year
      semester
      ongoing
      courses {
        id
        courseName
        credits
        type
        courseTimes {
          id
          startTime
          endTime
          dayOfWeek
          location
        }
      }
    }
  }
`;
