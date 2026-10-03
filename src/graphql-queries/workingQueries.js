// graphql-queries/workingQueries.js
import { gql } from "@apollo/client";

export const WORKING_CONTRACT_QUERY = gql`
  query WorkingContract($id: ID!, $yearMonth: String!) {
    workingContract(id: $id) {
      id
      userId
      workingPlace
      note
      payCycle
      baseWage
      paidBreak
      nationalPension
      healthInsurance
      employmentInsurance
      accidentInsurance
      hasIncomeTax
      hasLocalIncomeTax
      manualEntry
      manualEntryDesc
      target {
        __typename
        ... on DailyWorking {
          payType
        }
        ... on WeeklyWorking {
          payType
          payDayOfWeek
          weekendRate
          holidayRate
          nightShiftRate
          overtimeRate
          eligibleForWeeklyHolidayAllowance
          contractualWorkingDays
        }
        ... on MonthlyWorking {
          payType
          isEndOfMonthPay
          payDayOfMonth
          weekendRate
          holidayRate
          nightShiftRate
          overtimeRate
          eligibleForWeeklyHolidayAllowance
          contractualWorkingDays
        }
      }
      thisMonthWorkRecords(yearMonth: $yearMonth) {
        data {
          id
          startTime
          endTime
          workDay
          breakStartTime
          breakEndTime
          overtimeMinutes
          note
          totalMinutes
          normalMinutes
          nightMinutes
          breakNormalMinutes
          breakNightMinutes
          wage
        }
        grossSalary
        totalWorkTimeMinutes
      }
    }
  }
`;

/**
 * "일자리" 대시보드(JobsPage) 목록용 쿼리.
 * BE가 netSalary(실수령액)와 thisMonthWorkLastDate(이번 달 마지막 근무일)를
 * WorkingContractOverview에서 직접 내려준다. 급여일 표시를 위해 target
 * (PayDayTarget union)도 함께 조회한다 — payDayOfWeek/payDayOfMonth만 있고
 * 급여 요율 등 상세 정산 정보는 더 이상 여기 포함되지 않는다.
 */
export const WORKING_OVERVIEW_QUERY = gql`
  query WorkingOverview($yearMonth: String!) {
    workingContracts(yearMonth: $yearMonth) {
      jobs
      thisMonth
      data {
        id
        workingPlace
        note
        payCycle
        thisMonthWorkLastDate
        netSalary
        target {
          __typename
          ... on PayDayDaily {
            payType
          }
          ... on PayDayWeekly {
            payDayOfWeek
          }
          ... on PayDayMonthly {
            payDayOfMonth
          }
        }
      }
    }
  }
`;

/**
 * "전체보기"(AllWorksPage) 달력용 쿼리.
 * 모든 근무지의 해당 월 근무 기록(workRecords)을 한 번에 내려준다.
 * 시간 단위는 모두 분(minutes) — 화면에서 시:분으로 변환한다.
 */
export const TOTAL_WORKS_QUERY = gql`
  query TotalWorks($yearMonth: String!) {
    totalWorks(yearMonth: $yearMonth) {
      id
      workingPlace
      grossSalary
      totalWorkTimeMinutes
      workRecords {
        id
        startTime
        endTime
        workDay
        breakStartTime
        breakEndTime
        overtimeMinutes
        note
        totalMinutes
        normalMinutes
        nightMinutes
        breakNormalMinutes
        breakNightMinutes
        wage
      }
    }
  }
`;
