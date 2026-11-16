// src/graphql-queries/timetableQueries.js
import { gql } from "@apollo/client";

/** Danh sách tất cả thời khóa biểu (học kỳ) đã đăng ký */
export const TIMETABLES_QUERY = gql`
  query Timetables {
    timetables {
      id
      startDate
      endDate
      year
      semester
      ongoing
    }
  }
`;
