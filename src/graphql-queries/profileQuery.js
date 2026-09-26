import { gql } from "@apollo/client";

/**
 * Dùng cho HomePage: cần weeklyWorkHours để vẽ vòng tròn giờ làm thêm,
 * KHÔNG cần academicYear / certifiedUniversity (chỉ ProfileSettingPage dùng).
 *
 * Schema UserDashboard KHÔNG có field fullName — chỉ có firstName/lastName
 * (đều required), nên phải query cả 2 rồi tự ghép ở phía component.
 */
export const HOME_PROFILE_QUERY = gql`
  query {
    profile {
      firstName
      lastName
      visa
      visaExpire
      topikLevel
      topikExpire
      gpa

      avatarUrl

      weeklyWorkHours {
        allowedWorkMinutes
        totalWorkMinutes
        timeStatus
      }
    }
  }
`;

/**
 * Dùng cho ProfileSettingPage: cần academicYear / certifiedUniversity để hiển thị
 * và chỉnh sửa, KHÔNG cần weeklyWorkHours (trang này không hiển thị giờ làm thêm).
 *
 * Schema UserDashboard KHÔNG có field fullName — chỉ có firstName/lastName
 * (đều required), dùng thẳng 2 field này để prefill form "기본 정보" (성/이름),
 * không cần suy đoán bằng cách tách chuỗi nữa.
 */
export const PROFILE_SETTING_QUERY = gql`
  query {
    profile {
      firstName
      lastName

      visa
      visaExpire
      topikLevel
      topikExpire
      gpa
      academicYear
      certifiedUniversity

      avatarUrl
    }
  }
`;

/**
 * Dùng cho AppShell (navbar): chỉ cần firstName/lastName + avatarUrl để hiển thị
 * góc trên, không cần visa/topik/gpa/weeklyWorkHours như HomePage hay
 * ProfileSettingPage. Schema UserDashboard không có field fullName sẵn.
 */
export const NAVBAR_PROFILE_QUERY = gql`
  query {
    profile {
      firstName
      lastName
      avatarUrl
    }
  }
`;
