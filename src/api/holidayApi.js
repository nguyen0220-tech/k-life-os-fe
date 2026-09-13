// src/api/holidayApi.js;
import { client } from "./apolloApi.js";
import { HOLIDAYS_QUERY } from "../graphql-queries/holidayQuery";

export async function fetchHolidays(yearMonth) {
  const { data } = await client.query({
    query: HOLIDAYS_QUERY,
    variables: { yearMonth }, // "YYYY-MM"
    fetchPolicy: "network-only",
  });
  return data.holidays ?? [];
}
