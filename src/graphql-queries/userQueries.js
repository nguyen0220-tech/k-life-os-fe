import { gql } from "@apollo/client";

export const USERS_QUERY = gql`
  query Users($page: Int!, $size: Int!) {
    users(page: $page, size: $size) {
      data {
        id
        username
        email
        phone
        firstName
        lastName
        role
        visa
        visaExpire
        topikLevel
        gpa
        isBlocked
        enabled
        createdAt
      }
      page {
        page
        size
        hasNext
      }
    }
  }
`;
