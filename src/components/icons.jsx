// components/icons.jsx
import React from "react";

/**
 * Bộ icon dùng chung toàn app. Inline SVG, không phụ thuộc thư viện ngoài.
 */
export const Icon = {
  home: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M3 11.5 12 4l9 7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  book: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // dùng cho nút đăng xuất
  logout: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M9 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 16 20 12l-4.5-4M9.5 12H20"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // dùng cho họ tên / username
  user: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7" strokeLinecap="round" />
    </svg>
  ),

  // dùng cho số điện thoại
  phone: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M6.5 3.5h3l1.2 4-2 1.3a11 11 0 0 0 5.5 5.5l1.3-2 4 1.2v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // dùng cho học vấn / học kỳ
  graduationCap: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M2 9.5 12 5l10 4.5-10 4.5-10-4.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 11.7v4.3c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21 9.5v5.5" strokeLinecap="round" />
    </svg>
  ),
  visa: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" strokeLinecap="round" />
      <path d="M6.5 14h4" strokeLinecap="round" />
    </svg>
  ),
  briefcase: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3" y="7.5" width="18" height="12" rx="2" />
      <path
        d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M3 12.5h18" strokeLinecap="round" />
      <path
        d="M10.5 12.5v1.6h3v-1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  chart: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4 20V10M12 20V4M20 20v-7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  calendar: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" strokeLinecap="round" />
    </svg>
  ),
  users: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="9" cy="8" r="3.2" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" strokeLinecap="round" />
      <path
        d="M16 4.5a3.2 3.2 0 0 1 0 6.4M21.5 20c0-3-2-5.3-4.8-5.9"
        strokeLinecap="round"
      />
    </svg>
  ),
  gear: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="12" cy="12" r="3.2" />
      <path
        d="M19 12a7 7 0 0 0-.14-1.4l2-1.5-2-3.4-2.36.8a7 7 0 0 0-2.4-1.4L13.6 3h-3.2l-.5 2.1a7 7 0 0 0-2.4 1.4l-2.36-.8-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .48.05.94.14 1.4l-2 1.5 2 3.4 2.36-.8a7 7 0 0 0 2.4 1.4l.5 2.1h3.2l.5-2.1a7 7 0 0 0 2.4-1.4l2.36.8 2-3.4-2-1.5c.09-.46.14-.92.14-1.4Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  bell: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9.7 18.5a2.3 2.3 0 0 0 4.6 0" strokeLinecap="round" />
    </svg>
  ),
  search: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-3.6-3.6" strokeLinecap="round" />
    </svg>
  ),
  chevronLeft: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path d="m14.5 5-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  chevronRight: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path d="m9.5 5 7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  plus: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  ),
  grid: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
    </svg>
  ),
  building: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="5" y="3.5" width="14" height="17" rx="1.2" />
      <path
        d="M9 7.5h1.5M13.5 7.5H15M9 11.5h1.5M13.5 11.5H15M9 15.5h1.5M13.5 15.5H15"
        strokeLinecap="round"
      />
    </svg>
  ),
  edit: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4 20h4l10.5-10.5a2 2 0 0 0 0-2.8L16.8 5a2 2 0 0 0-2.8 0L3.5 15.5V20Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  trash: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4.5 7h15M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M18 7l-.8 12.2A2 2 0 0 1 15.2 21H8.8a2 2 0 0 1-2-1.8L6 7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 11v6M14 11v6" strokeLinecap="round" />
    </svg>
  ),
  play: (p) => (
    <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" {...p}>
      <path d="M8 5.5v13l11-6.5-11-6.5Z" />
    </svg>
  ),
  clock: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  won: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="12" cy="12" r="8.5" />
      <path
        d="M8 9.3 10 15l2-4 2 4 2-5.7M7.4 11.6h9.2M7.9 13.9h8.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  check: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <circle cx="12" cy="12" r="8.5" />
      <path
        d="m8.2 12.3 2.5 2.5 5-5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  alert: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      {...p}
    >
      <path
        d="M12 3.5 21 19.5H3L12 3.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 10v4" strokeLinecap="round" />
      <circle cx="12" cy="16.7" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  ),

  lock: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="5" y="10.5" width="14" height="9" rx="1.8" />
      <path
        d="M8 10.5V7.5a4 4 0 0 1 8 0v3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  unlock: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="5" y="10.5" width="14" height="9" rx="1.8" />
      <path
        d="M8 10.5V7.5a4 4 0 0 1 7.2-2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  //  dùng cho mục liên hệ / email trong IntroPage
  mail: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  // dùng cho mục thuế / bảo hiểm / bảo vệ
  shield: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M12 3.5 19.5 6.5V11c0 5-3.2 8.3-7.5 9.5C7.7 19.3 4.5 16 4.5 11V6.5L12 3.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m8.7 12 2.2 2.2 4.4-4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // dùng cho các trường tỷ lệ phần trăm (수당, 공제율...)
  percent: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path d="M5 19 19 5" strokeLinecap="round" />
      <circle cx="7.2" cy="7.2" r="2.4" />
      <circle cx="16.8" cy="16.8" r="2.4" />
    </svg>
  ),
};
