// graphql-queries/holidayQuery.js
import { gql } from "@apollo/client";

export const HOLIDAYS_QUERY = gql`
  query Holidays($yearMonth: String!) {
    holidays(yearMonth: $yearMonth) {
      dateName
      date
    }
  }
`;
