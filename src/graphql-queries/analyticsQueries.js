// graphql-queries/analyticsQueries.js

import { gql } from "@apollo/client";

/**
 * Dùng cho AnalyticsPage: phân tích thu nhập theo tháng trong 1 request
 * qua root field `incomeAnalytics`.
 *   - currency  : đơn vị tiền (won / $)
 *   - months    : luôn đủ các tháng trong khoảng [from, to]; tháng không có dữ liệu = 0
 *       + changeRate  : so với tháng trước, dạng PHẦN TRĂM (12.25 = +12.25%),
 *                       null nếu không tính được. FE chuyển thành tỉ lệ ở analyticsApi.js
 *       + isEstimated : tháng hiện tại, chưa chốt cuối tháng
 *       + workplaces  : chi tiết từng nơi làm trong tháng (dùng cho cột chồng)
 *   - summary   : tổng, trung bình tháng, tháng cao nhất
 *
 * Biến: from / to là tháng bắt đầu / kết thúc (vd "2026-06").
 */
export const INCOME_ANALYTICS_QUERY = gql`
  query IncomeAnalytics($from: String!, $to: String!) {
    incomeAnalytics(from: $from, to: $to) {
      currency
      summary {
        totalIncome
        averageMonthlyIncome
        bestMonth
      }
      months {
        yearMonth
        totalIncome
        totalWorkMinutes
        changeRate
        isEstimated
        workplaces {
          workplaceId
          workplaceName
          income
          workMinutes
        }
      }
    }
  }
`;
