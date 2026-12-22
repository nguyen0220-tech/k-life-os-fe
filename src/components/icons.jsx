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
  // dùng cho mục "소개" (trang intro)
  info: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" strokeLinecap="round" />
      <circle cx="12" cy="7.9" r="0.9" fill="currentColor" stroke="none" />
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

  // dùng cho menu 분석 (trục tọa độ + đường xu hướng đi lên)
  analytics: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4 4v15a1 1 0 0 0 1 1h15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m8 15 3.5-4 3 2.5L19 8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M16 8h3v3" strokeLinecap="round" strokeLinejoin="round" />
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

  // sao chép ca làm / 복사 (hai tờ giấy chồng nhau)
  copy: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path
        d="M5 15V6a2 2 0 0 1 2-2h9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // dán ca làm / 붙여넣기 (bảng kẹp giấy)
  paste: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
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

  // chuyển sang chế độ nhập bàn phím
  keyboard: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect
        x="2.5"
        y="6"
        width="19"
        height="12"
        rx="2"
        strokeLinejoin="round"
      />
      <path
        d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6 13.5h.01M18 13.5h.01M9 14.5h6"
        strokeLinecap="round"
      />
    </svg>
  ),

  // đồng hồ / giờ (dùng chung, cả chế độ đồng hồ của TimePicker)
  clock: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  // nút "오늘" (lịch có chấm đánh dấu ngày hôm nay)
  today: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" strokeLinecap="round" />
      <circle cx="12" cy="15.2" r="1.7" fill="currentColor" stroke="none" />
    </svg>
  ),

  // giờ nghỉ / 휴게
  coffee: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 11.5h1.5a2 2 0 0 1 0 4H16"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 3.5c0 1 1 1.2 1 2.2M12 3.5c0 1 1 1.2 1 2.2"
        strokeLinecap="round"
      />
    </svg>
  ),

  // giờ làm thêm / 연장
  hourglass: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path d="M7 3.5h10M7 20.5h10" strokeLinecap="round" />
      <path
        d="M8 3.5v3.2a4 4 0 0 0 1.6 3.2L12 12l-2.4 2.1A4 4 0 0 0 8 17.3v3.2M16 3.5v3.2a4 4 0 0 1-1.6 3.2L12 12l2.4 2.1a4 4 0 0 1 1.6 3.2v3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // giờ làm ban đêm / 야간
  moon: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // trạng thái trống (chưa có bản ghi / chưa có nơi làm việc)
  inbox: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M4 13.5 6.4 6a2 2 0 0 1 1.9-1.4h7.4A2 2 0 0 1 17.6 6L20 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18v-4.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 13.5h4.5l1 2h5l1-2H20"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  // nút hủy / đóng
  close: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  ),

  spinner: (p) => (
    <svg viewBox="0 0 24 24" fill="none" {...p}>
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  ),

  // địa điểm / 강의실
  mapPin: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  ),

  // lớp học online / 온라인 수업
  monitor: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3" y="4.5" width="18" height="12" rx="2" />
      <path d="M8.5 20h7M12 16.5V20" strokeLinecap="round" />
    </svg>
  ),

  // 시간표 만들기: lịch có dấu +
  calendarPlus: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" strokeLinecap="round" />
      <path d="M12 12.6v4.8M9.6 15h4.8" strokeLinecap="round" />
    </svg>
  ),

  // 과목 추가: sách có dấu +
  bookPlus: (p) => (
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
      <path d="M13 7v6M10 10h6" strokeLinecap="round" />
    </svg>
  ),

  // 시간 추가: đồng hồ có dấu +
  clockPlus: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="11" cy="13" r="8" />
      <path d="M11 8.5V13l3 2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 2v6M16 5h6" strokeLinecap="round" />
    </svg>
  ),

  // xu hướng tăng / giảm (badge so với tháng trước)
  trendUp: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path
        d="m3.5 16.5 6-6 4 4 7-7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M15 7.5h5.5V13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  trendDown: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      {...p}
    >
      <path
        d="m3.5 7.5 6 6 4-4 7 7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M15 16.5h5.5V11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),

  // tháng thu nhập cao nhất
  trophy: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M8 4h8v5a4 4 0 0 1-8 0V4Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 6H5a2 2 0 0 0 0 4h3M16 6h3a2 2 0 0 1 0 4h-3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 13v4M10 17h4M8.5 20h7" strokeLinecap="round" />
    </svg>
  ),

  eye: (props) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),

  eyeOff: (props) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      <line x1="3" y1="3" x2="21" y2="21" />
    </svg>
  ),

  google: (props) => (
    <svg viewBox="0 0 48 48" {...props}>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  ),

  // Logo mặt trời + đồi, lấy màu từ biến CSS --accent của trang login
  sunrise: (props) => (
    <svg viewBox="0 0 48 48" fill="none" {...props}>
      <clipPath id="auth-logo-clip">
        <circle cx="24" cy="24" r="21" />
      </clipPath>
      <circle
        cx="24"
        cy="24"
        r="22"
        fill="#fff"
        stroke="var(--accent)"
        strokeWidth="2"
      />
      <circle cx="24" cy="17" r="5" fill="var(--accent)" />
      <g clipPath="url(#auth-logo-clip)">
        <path
          d="M0 30 C8 25 16 33 24 29 C32 25 40 31 48 27 V48 H0Z"
          fill="var(--accent)"
          opacity="0.35"
        />
        <path
          d="M0 37 C8 33 16 40 24 36 C32 32 40 38 48 35 V48 H0Z"
          fill="var(--accent)"
          opacity="0.65"
        />
      </g>
    </svg>
  ),

  userPlus: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" strokeLinecap="round" />
      <path d="M19 8v6M16 11h6" strokeLinecap="round" />
    </svg>
  ),

  refresh: (p) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      {...p}
    >
      <path
        d="M20 11a8 8 0 0 0-14.3-4.6L4 8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M4 4v4.5h4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M4 13a8 8 0 0 0 14.3 4.6L20 15.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M20 20v-4.5h-4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};
