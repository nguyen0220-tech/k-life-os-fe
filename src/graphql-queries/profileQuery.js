// graphql-queries/profileQuery.js
import { gql } from "@apollo/client";

export const PROFILE_QUERY = gql`
  query {
    profile {
      fullName
      visa
      visaExpire
      topikLevel
      topikExpire
      gpa
      academicYear
      certifiedUniversity

      avatarUrl

      weeklyWorkHours {
        allowedWorkMinutes
        totalWorkMinutes
        timeStatus
      }
    }
  }
`;
