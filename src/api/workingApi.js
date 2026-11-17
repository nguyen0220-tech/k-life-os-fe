// api/workingApi.js
import { client } from "./apolloApi.js";
import {
  WORKING_CONTRACT_QUERY,
  WORKING_OVERVIEW_QUERY,
  TOTAL_WORKS_QUERY,
} from "../graphql-queries/workingQueries";
import { computePaySchedule } from "../components/payScheduleUtils";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

/**
 * 근로계약(WorkingContract) 상세 + 해당 월 근무 기록(thisMonthWorkRecords) 조회
 * @param {string|number} id - workingContract id
 * @param {string} yearMonth - "YYYY-MM" 형식, 필수
 */
export async function fetchWorkingContract(id, yearMonth) {
  if (!id || !yearMonth) {
    throw new Error("id와 yearMonth는 필수입니다.");
  }
  const { data } = await client.query({
    query: WORKING_CONTRACT_QUERY,
    variables: { id, yearMonth },
    fetchPolicy: "network-only",
  });
  return data.workingContract;
}

/**
 * JobsPage(대시보드)용 근무지 목록 조회.
 * workingContracts 쿼리는 더 이상 yearMonth를 받지 않는다 — 기준 월은
 * BE가 결정하고 응답의 thisMonth("YYYY-MM")로 내려준다.
 * BE가 thisMonthWorkLastDate/netSalary를 직접 내려주고, target(PayDayTarget
 * union: PayDayDaily/PayDayWeekly/PayDayMonthly)으로 급여 주기 정보를 내려준다.
 * 실제 "다음 급여일"은 target만으로는 BE가 계산해주지 않으므로
 * computePaySchedule(payScheduleUtils.js)로 클라이언트에서 추정한다.
 *
 * @returns {Promise<{ jobs: number, thisMonth: string|null, workplaces: Array }>}
 */
export async function fetchWorkplaces() {
  const { data } = await client.query({
    query: WORKING_OVERVIEW_QUERY,
    fetchPolicy: "network-only",
  });

  const overview = data?.workingContracts;
  const contracts = overview?.data ?? [];

  const workplaces = contracts.filter(Boolean).map((contract) => {
    const { payDate } = computePaySchedule(contract.payCycle, contract.target);

    return {
      id: contract.id,
      name: contract.workingPlace,
      note: contract.note,
      payCycle: contract.payCycle,
      thisMonthWorkLastDate: contract.thisMonthWorkLastDate,
      amount: contract.netSalary ?? 0,
      payDate,
    };
  });

  return {
    jobs: overview?.jobs ?? workplaces.length,
    thisMonth: overview?.thisMonth ?? null,
    workplaces,
  };
}

/**
 * AllWorksPage(전체보기 달력)용 — 모든 근무지의 해당 월 근무 기록 조회.
 * 시간 단위는 모두 분(minutes)으로 내려오므로 화면에서 시:분으로 변환한다.
 *
 * @param {string} yearMonth - "YYYY-MM" 형식, 필수
 * @returns {Promise<Array<{
 *   id: string,
 *   workingPlace: string,
 *   grossSalary: number,
 *   totalWorkTimeMinutes: number,
 *   workRecords: Array
 * }>>}
 */
export async function fetchTotalWorks(yearMonth) {
  if (!yearMonth) {
    throw new Error("yearMonth는 필수입니다.");
  }

  const { data } = await client.query({
    query: TOTAL_WORKS_QUERY,
    variables: { yearMonth },
    fetchPolicy: "network-only",
  });

  return (data?.totalWorks ?? []).filter(Boolean).map((contract) => ({
    ...contract,
    workRecords: (contract.workRecords ?? []).filter(Boolean),
  }));
}

/**
 * 근로계약(WorkingContract) 수정
 * @param {number|string} contractId - 수정할 계약 id (path variable)
 * @param {{ workingPlace: string, note?: string }} payload
 */
export async function updateWorkingContract(contractId, payload) {
  if (!contractId) {
    throw new Error("contractId는 필수입니다.");
  }

  const res = await fetch(`${BASE_URL}/api/working/contract/${contractId}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const message = json?.message || "근무지 수정에 실패했습니다.";
    throw new Error(message);
  }

  return json?.data;
}

/**
 * 근로계약(WorkingContract) 삭제
 * @param {number|string} contractId - 삭제할 계약 id
 */
export async function deleteWorkingContract(contractId) {
  if (!contractId) {
    throw new Error("contractId는 필수입니다.");
  }

  const res = await fetch(`${BASE_URL}/api/working/contract/${contractId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const message = json?.message || "근무지 삭제에 실패했습니다.";
    throw new Error(message);
  }

  return json?.data;
}

function authHeaders(extra = {}) {
  const token = localStorage.getItem("accessToken"); // ⚠️ 프로젝트의 실제 토큰 저장 방식에 맞게 수정 필요
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export async function createWorkingContract(payload) {
  const res = await fetch(`${BASE_URL}/api/working/contract`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const message = json?.message || "근무지 등록에 실패했습니다.";
    throw new Error(message);
  }

  return json?.data;
}

export async function createWorkRecord(payload) {
  const res = await fetch(`${BASE_URL}/api/working/contract/record`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(payload),
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const message = json?.message || "근무 기록 등록에 실패했습니다.";
    throw new Error(message);
  }

  return json?.data;
}

/**
 * 근무 기록(WorkRecord) 수정
 * PUT /api/working/contract/record/{recordId}
 * @param {number|string} recordId - 수정할 근무 기록 id
 * @param {{
 *   startTime: string,          // "HH:mm:ss" (필수)
 *   endTime: string,            // "HH:mm:ss" (필수)
 *   breakStartTime?: string|null,
 *   breakEndTime?: string|null,
 *   overtimeMinutes: number,    // 0 ~ 1000 (필수)
 *   note?: string|null
 * }} payload
 */
export async function updateWorkRecord(recordId, payload) {
  if (!recordId) {
    throw new Error("recordId는 필수입니다.");
  }

  const res = await fetch(
    `${BASE_URL}/api/working/contract/record/${recordId}`,
    {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    },
  );

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const message = json?.message || "근무 기록 수정에 실패했습니다.";
    throw new Error(message);
  }

  return json?.data;
}

/**
 * 근무 기록(WorkRecord) 삭제
 * DELETE /api/working/contract/record/{recordId}
 * @param {number|string} recordId - 삭제할 근무 기록 id
 */
export async function deleteWorkRecord(recordId) {
  if (!recordId) {
    throw new Error("recordId는 필수입니다.");
  }

  const res = await fetch(
    `${BASE_URL}/api/working/contract/record/${recordId}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    },
  );

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const message = json?.message || "근무 기록 삭제에 실패했습니다.";
    throw new Error(message);
  }

  return json?.data;
}
