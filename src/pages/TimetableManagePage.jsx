// pages/TimetableManagePage.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/icons";
import {
  addCourseToTimetable,
  createTimetable,
  deleteCourse,
  deleteTimetable,
  fetchTimetables,
  SEMESTERS,
} from "../api/timetableApi";

/**
 * TimetableManagePage (LMS · 시간표 만들기 / 학기 관리)
 * -----------------------------------------------------------------------
 * Page nằm trong AppShell nên chỉ render phần nội dung (<main>).
 * Route đề xuất: /timetable/manage  (nút "시간표 만들기" ở TimetablePage trỏ tới đây)
 *
 * Gồm 3 phần:
 *   1) Form tạo thời khóa biểu (startDay, endDay, year, semester)
 *      -> `createTimetable` (POST /timetable).
 *   2) Danh sách học kỳ đã đăng ký: `fetchTimetables` (GraphQL `timetables`,
 *      kèm `courses { courseTimes }`). Mỗi dòng có 2 nút:
 *        - "과목 보기": mở hộp thoại môn học của học kỳ đó.
 *        - thùng rác: mở hộp thoại xác nhận -> `deleteTimetable`.
 *   3) Hộp thoại môn học (của một học kỳ):
 *      - Phía trên: danh sách môn ĐÃ CÓ (tên môn, tín chỉ, loại lớp,
 *        thứ / giờ / phòng học của từng buổi). Mỗi môn có nút thùng rác:
 *        bấm -> hiện thanh xác nhận ngay trong môn đó -> `deleteCourse`
 *        (DELETE /timetables/courses/{courseId}).
 *      - Phía dưới: form thêm môn mới (tên môn, tín chỉ, ONLINE/OFFLINE,
 *        danh sách giờ học có thể thêm / xóa từng dòng).
 *      - Thêm / xóa xong modal vẫn mở, danh sách tự cập nhật.
 *      - ONLINE: ô 강의실 bị khóa và tự điền "온라인".
 *      - Chỉ được "시간 추가" khi dòng giờ học cuối đã nhập đủ & hợp lệ.
 *
 * Dạng dữ liệu một học kỳ trả về:
 *   { id, startDate, endDate, year, semester, ongoing,
 *     courses: [{ id, courseName, credits, type,
 *                 courseTimes: [{ id, startTime, endTime, dayOfWeek, location }] }] }
 * -----------------------------------------------------------------------
 */

// ---------------- Helpers ----------------
// Ngày bắt đầu mặc định của học kỳ: 1 학기 -> 1/3, 2 학기 -> 1/9 (dạng "YYYY-MM-DD")
function termStartDate(year, semester) {
  const month = normalizeSemester(semester) === "SECOND" ? "09" : "03";
  return `${String(year).trim()}-${month}-01`;
}

function semesterLabel(value) {
  return SEMESTERS.find((s) => s.value === value)?.label ?? value;
}

// Đưa semester từ server ("FIRST" hoặc "1 학기") về giá trị enum ("FIRST" | "SECOND")
function normalizeSemester(value) {
  const found = SEMESTERS.find((s) => s.value === value || s.label === value);
  return found ? found.value : value;
}

function termKey(year, semester) {
  return `${String(year).trim()}-${normalizeSemester(semester)}`;
}

// Giá trị khớp enum java.time.DayOfWeek
const DAYS = [
  { value: "MONDAY", label: "월요일", short: "월" },
  { value: "TUESDAY", label: "화요일", short: "화" },
  { value: "WEDNESDAY", label: "수요일", short: "수" },
  { value: "THURSDAY", label: "목요일", short: "목" },
  { value: "FRIDAY", label: "금요일", short: "금" },
  { value: "SATURDAY", label: "토요일", short: "토" },
  { value: "SUNDAY", label: "일요일", short: "일" },
];

// LocalTime từ server có thể là "09:00:00" -> chỉ lấy "09:00"
function formatTime(value) {
  return typeof value === "string" ? value.slice(0, 5) : "";
}

// Sắp xếp giờ học theo thứ trong tuần rồi theo giờ bắt đầu
function sortCourseTimes(times) {
  const order = (d) => DAYS.findIndex((x) => x.value === d);
  return [...(times ?? [])]
    .filter(Boolean)
    .sort(
      (a, b) =>
        order(a.dayOfWeek) - order(b.dayOfWeek) ||
        String(a.startTime).localeCompare(String(b.startTime)),
    );
}

function dayShort(value) {
  return DAYS.find((d) => d.value === value)?.short ?? value;
}

// Khớp enum CourseType ở backend
const COURSE_TYPES = [
  { value: "OFFLINE", label: "대면 수업", icon: "building" },
  { value: "ONLINE", label: "온라인 수업", icon: "monitor" },
];

const ONLINE_LOCATION = "온라인";
const MAX_CREDITS = 10;

let timeRowUid = 0;
function newTimeRow(dayOfWeek = "MONDAY", location = "") {
  timeRowUid += 1;
  return {
    uid: timeRowUid,
    dayOfWeek,
    start: "09:00",
    end: "10:00",
    location,
  };
}

// Dòng giờ học đã nhập đủ & hợp lệ chưa? (việc trùng giờ do BE kiểm tra)
function isTimeRowReady(times, index, type) {
  const t = times[index];
  if (!t || !t.start || !t.end || t.end <= t.start) return false;
  if (type === "OFFLINE" && !t.location.trim()) return false;
  return true;
}

function emptyCourseForm() {
  return {
    courseName: "",
    credits: "3",
    type: "OFFLINE",
    courseTimes: [newTimeRow()],
  };
}

// Trả về thông báo lỗi (string) hoặc null nếu hợp lệ
function validateCourse(form) {
  if (!form.courseName.trim()) return "과목명을 입력해 주세요.";

  const credits = Number(form.credits);
  if (form.credits === "" || !Number.isInteger(credits)) {
    return "학점은 정수로 입력해 주세요.";
  }
  if (credits < 0 || credits > MAX_CREDITS) {
    return `학점은 0 이상 ${MAX_CREDITS} 이하여야 합니다.`;
  }

  if (form.courseTimes.length === 0)
    return "수업 시간을 하나 이상 추가해 주세요.";

  for (let i = 0; i < form.courseTimes.length; i += 1) {
    const t = form.courseTimes[i];
    const n = i + 1;
    if (!t.start || !t.end)
      return `${n}번째 수업 시간의 시작/종료 시간을 입력해 주세요.`;
    if (t.end <= t.start)
      return `${n}번째 수업 시간: 종료 시간은 시작 시간 이후여야 합니다.`;
    if (form.type === "OFFLINE" && !t.location.trim()) {
      return `${n}번째 수업 시간의 강의실을 입력해 주세요.`;
    }
  }

  return null;
}

const FIELD_CLASS =
  "h-10 w-full rounded-xl border border-[#E3DAC4] bg-white px-3 text-base text-[#1F2A44] outline-none transition focus:border-[#1F2A44] focus:ring-2 focus:ring-[#1F2A44]/15 disabled:opacity-60";

const SMALL_FIELD_CLASS =
  "h-9 w-full rounded-lg border border-[#E3DAC4] bg-white px-2.5 text-base text-[#1F2A44] outline-none transition focus:border-[#1F2A44] focus:ring-2 focus:ring-[#1F2A44]/15 disabled:opacity-60";

// Nhãn nhỏ phía trên mỗi ô nhập, kèm icon
function FieldLabel({ icon: IconCmp, children }) {
  return (
    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#3C4557]">
      <IconCmp className="h-3.5 w-3.5 text-[#9A927C]" />
      {children}
    </span>
  );
}

// Tiêu đề nhỏ của mỗi section
function SectionTitle({ icon: IconCmp, children, right }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
        <IconCmp className="h-4 w-4" />
        {children}
      </p>
      {right}
    </div>
  );
}

// Hộp thoại chung: nền mờ, nhấn Esc / bấm ra ngoài để đóng (trừ khi `locked`)
function Modal({
  onClose,
  locked = false,
  labelledBy,
  maxWidth = "max-w-sm",
  children,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !locked) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, locked]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#1F2A44]/40 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!locked) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onClick={(e) => e.stopPropagation()}
        className={`my-auto w-full ${maxWidth} rounded-2xl border border-[#E3DAC4] bg-[#FBF8F0] p-5 shadow-xl`}
      >
        {children}
      </div>
    </div>
  );
}

// Danh sách môn học đã có trong học kỳ (hiện trong modal) + xóa từng môn
//   confirmId : id môn đang hiện thanh xác nhận xóa
//   deletingId: id môn đang được xóa (gọi API)
//   busy      : đang có thao tác khác (thêm / xóa môn) -> khóa các nút xóa
//   notice    : { type: "success" | "error", text } thông báo kết quả xóa
function ExistingCourses({
  courses,
  confirmId,
  deletingId,
  busy,
  notice,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}) {
  const list = (courses ?? []).filter(Boolean);

  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#3C4557]">
        <Icon.grid className="h-3.5 w-3.5 text-[#9A927C]" />
        등록된 과목
        <span className="rounded-full bg-[#EFE8D5] px-2 py-0.5 text-[11px] font-semibold text-[#5E573F]">
          {list.length}
        </span>
      </p>

      {notice && (
        <p
          role={notice.type === "error" ? "alert" : "status"}
          className={`mb-2 flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${
            notice.type === "error"
              ? "bg-[#F6E1D8] text-[#8A3318]"
              : "bg-[#DDEBE6] text-[#2F5A4E]"
          }`}
        >
          {notice.type === "error" ? (
            <Icon.alert className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <Icon.check className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </p>
      )}

      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#E3DAC4] bg-white/60 px-3 py-4 text-center text-xs text-[#9A927C]">
          아직 등록된 과목이 없습니다.
        </p>
      ) : (
        <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
          {list.map((c) => {
            const isConfirming = confirmId === c.id;
            const isDeleting = deletingId === c.id;
            return (
              <li
                key={c.id}
                className="rounded-xl border border-[#E3DAC4] bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#1F2A44]">
                      {c.courseName}
                    </p>
                    <span className="rounded-full bg-[#EFE8D5] px-2 py-0.5 text-[11px] font-medium text-[#5E573F]">
                      {c.credits}학점
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        c.type === "ONLINE"
                          ? "bg-[#DDEBE6] text-[#2F5A4E]"
                          : "bg-[#E6E9F2] text-[#1F2A44]"
                      }`}
                    >
                      {c.type === "ONLINE" ? "온라인" : "대면"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAskDelete(c.id)}
                    disabled={busy || isConfirming}
                    aria-label={`${c.courseName} 과목 삭제`}
                    title="과목 삭제"
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#9A927C] transition hover:bg-[#F6E1D8] hover:text-[#C1502E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C1502E]/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#9A927C]"
                  >
                    <Icon.trash className="h-4 w-4" />
                  </button>
                </div>

                <ul className="mt-2 space-y-1">
                  {sortCourseTimes(c.courseTimes).map((t) => (
                    <li
                      key={t.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#3C4557]"
                    >
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-[#1F2A44] text-[11px] font-semibold text-[#F7F3EA]">
                        {dayShort(t.dayOfWeek)}
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <Icon.clock className="h-3 w-3 text-[#9A927C]" />
                        {formatTime(t.startTime)} – {formatTime(t.endTime)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Icon.mapPin className="h-3 w-3 text-[#9A927C]" />
                        {t.location}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Thanh xác nhận xóa ngay trong môn học */}
                {isConfirming && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F6E1D8] px-3 py-2">
                    <p className="text-xs text-[#8A3318]">
                      이 과목을 삭제할까요? 삭제한 후에는 되돌릴 수 없습니다.
                    </p>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={onCancelDelete}
                        disabled={isDeleting}
                        className="flex h-8 items-center rounded-full border border-[#E3DAC4] bg-white px-3 text-xs font-medium text-[#1F2A44] transition hover:bg-[#EFE8D5] disabled:opacity-60"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={() => onConfirmDelete(c)}
                        disabled={isDeleting}
                        className="flex h-8 items-center gap-1.5 rounded-full bg-[#C1502E] px-3 text-xs font-medium text-white transition hover:bg-[#A8431F] disabled:opacity-60"
                      >
                        {isDeleting ? (
                          <Icon.spinner className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Icon.trash className="h-3.5 w-3.5" />
                        )}
                        {isDeleting ? "삭제 중..." : "삭제"}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ---------------- Page ----------------
export default function TimetableManagePage() {
  const [form, setForm] = useState(() => ({
    year: String(new Date().getFullYear()),
    semester: SEMESTERS[0].value,
    startDay: termStartDate(new Date().getFullYear(), SEMESTERS[0].value),
    endDay: "",
  }));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);

  const [semesters, setSemesters] = useState([]);
  const [isListLoading, setIsListLoading] = useState(true);
  const [listError, setListError] = useState(null);

  // Xóa: học kỳ đang chờ xác nhận, trạng thái đang xóa, lỗi khi xóa
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Môn học: lưu id học kỳ (không lưu cả object) để dữ liệu trong modal
  // luôn mới sau mỗi lần refresh danh sách.
  const [courseTargetId, setCourseTargetId] = useState(null);
  const [courseForm, setCourseForm] = useState(emptyCourseForm);
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [courseError, setCourseError] = useState(null);
  const [courseSuccess, setCourseSuccess] = useState(null);

  // Xóa môn học: môn đang chờ xác nhận, môn đang xóa, thông báo kết quả
  const [confirmCourseId, setConfirmCourseId] = useState(null);
  const [deletingCourseId, setDeletingCourseId] = useState(null);
  const [courseListNotice, setCourseListNotice] = useState(null);

  const courseTarget = useMemo(
    () => semesters.find((s) => s.id === courseTargetId) ?? null,
    [semesters, courseTargetId],
  );

  // Các cặp (학년도, 학기) đã đăng ký -> không cho tạo trùng
  const takenKeys = useMemo(
    () => new Set(semesters.map((s) => termKey(s.year, s.semester))),
    [semesters],
  );
  const isTaken = useCallback(
    (year, semester) => takenKeys.has(termKey(year, semester)),
    [takenKeys],
  );
  // Cả 2 học kỳ của năm đang chọn đều đã đăng ký
  const allTaken = SEMESTERS.every((s) => isTaken(form.year, s.value));

  // Nếu học kỳ đang chọn đã đăng ký -> tự chuyển sang học kỳ còn trống (nếu có)
  useEffect(() => {
    if (!isTaken(form.year, form.semester)) return;
    const free = SEMESTERS.find((s) => !isTaken(form.year, s.value));
    if (free) setForm((f) => ({ ...f, semester: free.value }));
  }, [isTaken, form.year, form.semester]);

  // Đổi 학년도 / 학기 -> ngày bắt đầu nhảy về đầu học kỳ tương ứng (1/3 hoặc 1/9)
  useEffect(() => {
    if (!/^\d{4}$/.test(form.year)) return;
    const start = termStartDate(form.year, form.semester);
    setForm((f) =>
      f.startDay === start
        ? f
        : {
            ...f,
            startDay: start,
            endDay: f.endDay && f.endDay < start ? "" : f.endDay,
          },
    );
  }, [form.year, form.semester]);

  // silent = true: refresh âm thầm (không bật spinner làm nháy danh sách)
  const fetchSemesters = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsListLoading(true);
    setListError(null);
    try {
      const data = await fetchTimetables();
      setSemesters(Array.isArray(data) ? data : []);
    } catch (err) {
      setListError(err.message ?? "등록된 학기를 불러오지 못했습니다");
    } finally {
      if (!silent) setIsListLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSemesters();
  }, [fetchSemesters]);

  // Tự ẩn thông báo thành công sau 4 giây
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  // Tự ẩn thông báo thêm môn thành công trong modal sau 4 giây
  useEffect(() => {
    if (!courseSuccess) return;
    const t = setTimeout(() => setCourseSuccess(null), 4000);
    return () => clearTimeout(t);
  }, [courseSuccess]);

  // Tự ẩn thông báo xóa môn trong danh sách sau 4 giây
  useEffect(() => {
    if (!courseListNotice) return;
    const t = setTimeout(() => setCourseListNotice(null), 4000);
    return () => clearTimeout(t);
  }, [courseListNotice]);

  const setField = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);

    if (!form.startDay || !form.endDay || !form.year || !form.semester) {
      setFormError("모든 항목을 입력해 주세요.");
      return;
    }
    if (form.endDay < form.startDay) {
      setFormError("종료일은 시작일 이후여야 합니다.");
      return;
    }
    if (isTaken(form.year, form.semester)) {
      setFormError("이미 등록된 학년도/학기입니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      await createTimetable(form);
      setNotice("시간표가 만들어졌습니다.");
      setForm((f) => ({ ...f, endDay: "" }));
      fetchSemesters({ silent: true }); // làm mới danh sách học kỳ đã đăng ký
    } catch (err) {
      setFormError(err.message ?? "시간표를 만들지 못했습니다");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------- Xóa thời khóa biểu ----------------
  const openDelete = (semester) => {
    setDeleteError(null);
    setDeleteTarget(semester);
  };

  const closeDelete = useCallback(() => {
    setDeleteTarget(null);
    setDeleteError(null);
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const message = await deleteTimetable(deleteTarget.id);
      setDeleteTarget(null);
      setNotice(
        typeof message === "string" && message
          ? message
          : "시간표가 삭제되었습니다.",
      );
      await fetchSemesters({ silent: true }); // học kỳ vừa xóa có thể tạo lại
    } catch (err) {
      setDeleteError(err.message ?? "시간표를 삭제하지 못했습니다");
    } finally {
      setIsDeleting(false);
    }
  };

  // ---------------- Môn học ----------------
  const openCourse = (semester) => {
    setCourseError(null);
    setCourseSuccess(null);
    setCourseListNotice(null);
    setConfirmCourseId(null);
    setCourseForm(emptyCourseForm());
    setCourseTargetId(semester.id);
  };

  const closeCourse = useCallback(() => {
    setCourseTargetId(null);
    setCourseError(null);
    setCourseSuccess(null);
    setCourseListNotice(null);
    setConfirmCourseId(null);
  }, []);

  const setCourseField = (key) => (e) =>
    setCourseForm((f) => ({ ...f, [key]: e.target.value }));

  // Đổi loại lớp: ONLINE -> khóa & tự điền "온라인"; quay lại OFFLINE -> xóa giá trị đó
  const setCourseType = (type) =>
    setCourseForm((f) => ({
      ...f,
      type,
      courseTimes: f.courseTimes.map((t) => ({
        ...t,
        location:
          type === "ONLINE"
            ? ONLINE_LOCATION
            : t.location === ONLINE_LOCATION
              ? ""
              : t.location,
      })),
    }));

  const updateTimeRow = (uid, key, value) =>
    setCourseForm((f) => ({
      ...f,
      courseTimes: f.courseTimes.map((t) =>
        t.uid === uid ? { ...t, [key]: value } : t,
      ),
    }));

  // Thêm dòng giờ học mới: chỉ khi dòng cuối đã hợp lệ; mặc định sang thứ kế tiếp
  const addTimeRow = () =>
    setCourseForm((f) => {
      const lastIdx = f.courseTimes.length - 1;
      if (!isTimeRowReady(f.courseTimes, lastIdx, f.type)) return f;
      const last = f.courseTimes[lastIdx];
      const dayIdx = DAYS.findIndex((d) => d.value === last?.dayOfWeek);
      const next = DAYS[(dayIdx + 1) % DAYS.length].value;
      return {
        ...f,
        courseTimes: [
          ...f.courseTimes,
          newTimeRow(next, f.type === "ONLINE" ? ONLINE_LOCATION : ""),
        ],
      };
    });

  const removeTimeRow = (uid) =>
    setCourseForm((f) =>
      f.courseTimes.length <= 1
        ? f
        : { ...f, courseTimes: f.courseTimes.filter((t) => t.uid !== uid) },
    );

  const handleAddCourse = async (e) => {
    e.preventDefault();
    if (!courseTarget) return;
    setCourseError(null);
    setCourseSuccess(null);
    setCourseListNotice(null);
    setConfirmCourseId(null);

    const problem = validateCourse(courseForm);
    if (problem) {
      setCourseError(problem);
      return;
    }

    const isOnline = courseForm.type === "ONLINE";
    const payload = {
      courseName: courseForm.courseName,
      credits: courseForm.credits,
      type: courseForm.type,
      courseTimes: courseForm.courseTimes.map((t) => ({
        start: t.start,
        end: t.end,
        dayOfWeek: t.dayOfWeek,
        // BE bắt buộc location không rỗng -> lớp online mặc định "온라인"
        location: isOnline ? ONLINE_LOCATION : t.location.trim(),
      })),
    };

    setIsAddingCourse(true);
    try {
      await addCourseToTimetable(courseTarget.id, payload);
      const name = courseForm.courseName.trim();
      setCourseSuccess(`'${name}' 과목이 추가되었습니다.`);
      setCourseForm(emptyCourseForm()); // sẵn sàng nhập môn tiếp theo
      await fetchSemesters({ silent: true }); // cập nhật danh sách môn trong modal
    } catch (err) {
      setCourseError(err.message ?? "과목을 추가하지 못했습니다");
    } finally {
      setIsAddingCourse(false);
    }
  };

  // ---------------- Xóa môn học ----------------
  const askDeleteCourse = (courseId) => {
    setCourseListNotice(null);
    setConfirmCourseId(courseId);
  };

  const cancelDeleteCourse = () => setConfirmCourseId(null);

  const handleDeleteCourse = async (course) => {
    setCourseListNotice(null);
    setDeletingCourseId(course.id);
    try {
      const message = await deleteCourse(course.id);
      setConfirmCourseId(null);
      setCourseListNotice({
        type: "success",
        text:
          typeof message === "string" && message
            ? message
            : `'${course.courseName}' 과목이 삭제되었습니다.`,
      });
      await fetchSemesters({ silent: true }); // cập nhật danh sách môn trong modal
    } catch (err) {
      setCourseListNotice({
        type: "error",
        text: err.message ?? "과목을 삭제하지 못했습니다",
      });
    } finally {
      setDeletingCourseId(null);
    }
  };

  const isOnlineCourse = courseForm.type === "ONLINE";
  const canAddTime = isTimeRowReady(
    courseForm.courseTimes,
    courseForm.courseTimes.length - 1,
    courseForm.type,
  );
  // Đang thêm hoặc xóa môn -> khóa modal & các nút liên quan
  const courseBusy = isAddingCourse || deletingCourseId !== null;

  return (
    <main className="min-w-0 flex-1 space-y-4 sm:space-y-5">
      {/* ---------- Header ---------- */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#1F2A44] text-[#EFE8D5]">
            <Icon.calendar className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#1F2A44]">
              시간표 만들기
            </h1>
            <p className="text-xs text-[#9A927C]">
              학기를 등록하고 시간표와 과목을 관리합니다.
            </p>
          </div>
        </div>

        <Link
          to="/timetable"
          className="flex h-9 items-center gap-1.5 rounded-full border border-[#E3DAC4] bg-white px-3.5 text-sm font-medium text-[#1F2A44] transition hover:bg-[#EFE8D5]"
        >
          <Icon.chevronLeft className="h-4 w-4" />
          시간표로 돌아가기
        </Link>
      </section>

      {/* ---------- Thông báo thành công ---------- */}
      {notice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-[#6E9C8F] bg-[#DDEBE6] px-4 py-3 text-sm font-medium text-[#2F5A4E]"
        >
          <Icon.check className="h-5 w-5 shrink-0" />
          <span className="flex-1">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="닫기"
            className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[#2F5A4E]/70 transition hover:bg-[#2F5A4E]/10 hover:text-[#2F5A4E]"
          >
            <Icon.close className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ---------- Form tạo thời khóa biểu ---------- */}
      <section className="rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 sm:p-5">
        <SectionTitle icon={Icon.calendarPlus}>새 시간표</SectionTitle>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <FieldLabel icon={Icon.graduationCap}>학년도</FieldLabel>
              <input
                type="number"
                inputMode="numeric"
                min={2000}
                max={2100}
                value={form.year}
                onChange={setField("year")}
                disabled={isSubmitting}
                required
                className={FIELD_CLASS}
              />
            </label>
            <label className="block">
              <FieldLabel icon={Icon.book}>학기</FieldLabel>
              <select
                value={form.semester}
                onChange={setField("semester")}
                disabled={isSubmitting}
                required
                className={FIELD_CLASS}
              >
                {SEMESTERS.map((s) => {
                  const taken = isTaken(form.year, s.value);
                  return (
                    <option key={s.value} value={s.value} disabled={taken}>
                      {s.label}
                      {taken ? " (이미 등록됨)" : ""}
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="block">
              <FieldLabel icon={Icon.today}>시작일</FieldLabel>
              <input
                type="date"
                value={form.startDay}
                onChange={setField("startDay")}
                disabled={isSubmitting}
                required
                className={FIELD_CLASS}
              />
            </label>
            <label className="block">
              <FieldLabel icon={Icon.calendar}>종료일</FieldLabel>
              <input
                type="date"
                value={form.endDay}
                min={form.startDay || undefined}
                onChange={setField("endDay")}
                disabled={isSubmitting}
                required
                className={FIELD_CLASS}
              />
            </label>
          </div>

          {allTaken && (
            <p className="flex items-start gap-2 rounded-xl bg-[#EFE8D5] px-3 py-2 text-sm text-[#5E573F]">
              <Icon.lock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {form.year}학년도는 1학기와 2학기가 모두 등록되어 있습니다. 다른
                학년도를 선택해 주세요.
              </span>
            </p>
          )}

          {formError && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-[#F6E1D8] px-3 py-2 text-sm text-[#8A3318]"
            >
              <Icon.alert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || allTaken}
              className="flex h-9 items-center gap-2 rounded-full bg-[#1F2A44] px-4 text-sm font-medium text-[#F7F3EA] transition hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? (
                <Icon.spinner className="h-4 w-4 animate-spin" />
              ) : (
                <Icon.calendarPlus className="h-4 w-4" />
              )}
              {isSubmitting ? "만드는 중..." : "만들기"}
            </button>
          </div>
        </form>
      </section>

      {/* ---------- Học kỳ đã đăng ký ---------- */}
      <section className="rounded-2xl border border-[#E3DAC4] bg-white/70 p-4 sm:p-5">
        <SectionTitle
          icon={Icon.grid}
          right={
            !isListLoading &&
            !listError &&
            semesters.length > 0 && (
              <span className="rounded-full bg-[#EFE8D5] px-2.5 py-0.5 text-[11px] font-semibold text-[#5E573F]">
                {semesters.length}
              </span>
            )
          }
        >
          등록된 학기
        </SectionTitle>

        {listError ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#F6E1D8]">
              <Icon.alert className="h-7 w-7 text-[#C1502E]" />
            </div>
            <p className="text-sm text-[#3C4557]">{listError}</p>
            <button
              type="button"
              onClick={() => fetchSemesters()}
              className="rounded-full bg-[#1F2A44] px-4 py-2 text-sm font-medium text-[#F7F3EA] transition hover:opacity-90"
            >
              다시 시도
            </button>
          </div>
        ) : isListLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#9A927C]">
            <Icon.spinner className="h-5 w-5 animate-spin text-[#6E9C8F]" />
            불러오는 중...
          </div>
        ) : semesters.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#EFE8D5]">
              <Icon.inbox className="h-7 w-7 text-[#9A927C]" />
            </div>
            <p className="mt-1 text-sm font-medium text-[#3C4557]">
              등록된 학기가 없습니다
            </p>
            <p className="text-xs text-[#9A927C]">
              시간표를 만들면 이곳에 학기가 표시됩니다.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {semesters.map((s) => {
              const courseCount = (s.courses ?? []).filter(Boolean).length;
              return (
                <li
                  key={s.id}
                  className="group flex items-center gap-3 rounded-xl border border-[#E3DAC4] bg-white p-3 transition hover:border-[#1F2A44]/30 hover:shadow-sm"
                >
                  <div
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                      s.ongoing
                        ? "bg-[#DDEBE6] text-[#2F5A4E]"
                        : "bg-[#EFE8D5] text-[#5E573F]"
                    }`}
                  >
                    <Icon.graduationCap className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#1F2A44]">
                        {s.year}학년도 {semesterLabel(s.semester)}
                      </p>
                      {s.ongoing && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDEBE6] px-2 py-0.5 text-[11px] font-medium text-[#2F5A4E]">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2F5A4E]" />
                          진행 중
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-[#9A927C]">
                      <Icon.clock className="h-3.5 w-3.5 shrink-0" />
                      {s.startDate} – {s.endDate}
                    </p>
                    <p className="mt-0.5 text-xs text-[#9A927C]">
                      과목 {courseCount}개
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCourse(s)}
                    aria-label={`${s.year}학년도 ${semesterLabel(s.semester)} 과목 보기`}
                    title="과목 보기"
                    className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#E3DAC4] bg-white px-3 text-sm font-medium text-[#1F2A44] transition hover:border-[#1F2A44] hover:bg-[#1F2A44] hover:text-[#F7F3EA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1F2A44]/30"
                  >
                    <Icon.bookPlus className="h-4 w-4" />
                    <span className="hidden sm:inline">과목 보기</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDelete(s)}
                    aria-label={`${s.year}학년도 ${semesterLabel(s.semester)} 삭제`}
                    title="삭제"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#9A927C] transition hover:bg-[#F6E1D8] hover:text-[#C1502E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C1502E]/40"
                  >
                    <Icon.trash className="h-[18px] w-[18px]" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ---------- Hộp thoại môn học (danh sách có sẵn + xóa + thêm mới) ---------- */}
      {courseTarget && (
        <Modal
          onClose={closeCourse}
          locked={courseBusy}
          labelledBy="add-course-title"
          maxWidth="max-w-2xl"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#1F2A44] text-[#EFE8D5]">
                <Icon.book className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="add-course-title"
                  className="text-base font-semibold text-[#1F2A44]"
                >
                  과목 관리
                </h2>
                <p className="flex items-center gap-1.5 text-xs text-[#9A927C]">
                  <Icon.graduationCap className="h-3.5 w-3.5 shrink-0" />
                  {courseTarget.year}학년도{" "}
                  {semesterLabel(courseTarget.semester)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeCourse}
              disabled={courseBusy}
              aria-label="닫기"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#9A927C] transition hover:bg-[#EFE8D5] hover:text-[#1F2A44] disabled:opacity-60"
            >
              <Icon.close className="h-4 w-4" />
            </button>
          </div>

          {/* Môn đã có: tên môn, thứ, giờ, phòng học + nút xóa */}
          <div className="mb-4">
            <ExistingCourses
              courses={courseTarget.courses}
              confirmId={confirmCourseId}
              deletingId={deletingCourseId}
              busy={courseBusy}
              notice={courseListNotice}
              onAskDelete={askDeleteCourse}
              onCancelDelete={cancelDeleteCourse}
              onConfirmDelete={handleDeleteCourse}
            />
          </div>

          <div className="mb-4 border-t border-[#E3DAC4]" />

          <form onSubmit={handleAddCourse} className="space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
              새 과목
            </p>

            {/* Tên môn + tín chỉ */}
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
              <label className="block">
                <FieldLabel icon={Icon.book}>과목명</FieldLabel>
                <input
                  type="text"
                  value={courseForm.courseName}
                  onChange={setCourseField("courseName")}
                  disabled={courseBusy}
                  placeholder="예: 자료구조"
                  autoFocus
                  className={FIELD_CLASS}
                />
              </label>
              <label className="block">
                <FieldLabel icon={Icon.chart}>학점</FieldLabel>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_CREDITS}
                  step={1}
                  value={courseForm.credits}
                  onChange={setCourseField("credits")}
                  disabled={courseBusy}
                  className={FIELD_CLASS}
                />
              </label>
            </div>

            {/* Loại lớp: ONLINE / OFFLINE */}
            <div>
              <FieldLabel icon={Icon.grid}>수업 유형</FieldLabel>
              <div
                role="radiogroup"
                aria-label="수업 유형"
                className="grid grid-cols-2 gap-2"
              >
                {COURSE_TYPES.map((t) => {
                  const TypeIcon = Icon[t.icon];
                  const active = courseForm.type === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={courseBusy}
                      onClick={() => setCourseType(t.value)}
                      className={`flex h-10 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition disabled:opacity-60 ${
                        active
                          ? "border-[#1F2A44] bg-[#1F2A44] text-[#F7F3EA]"
                          : "border-[#E3DAC4] bg-white text-[#3C4557] hover:bg-[#EFE8D5]"
                      }`}
                    >
                      <TypeIcon className="h-4 w-4" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Danh sách giờ học (courseTimes) */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#3C4557]">
                  <Icon.clock className="h-3.5 w-3.5 text-[#9A927C]" />
                  수업 시간
                  <span className="rounded-full bg-[#EFE8D5] px-2 py-0.5 text-[11px] font-semibold text-[#5E573F]">
                    {courseForm.courseTimes.length}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={addTimeRow}
                  disabled={courseBusy || !canAddTime}
                  title={
                    canAddTime
                      ? "수업 시간 추가"
                      : "현재 수업 시간을 먼저 올바르게 입력해 주세요"
                  }
                  className="flex h-8 items-center gap-1.5 rounded-full border border-[#E3DAC4] bg-white px-3 text-xs font-medium text-[#1F2A44] transition hover:bg-[#EFE8D5] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white"
                >
                  <Icon.clockPlus className="h-4 w-4" />
                  시간 추가
                </button>
              </div>

              {!canAddTime && (
                <p className="mb-2 text-[11px] text-[#9A927C]">
                  현재 수업 시간을 모두 입력하면 다음 시간을 추가할 수 있습니다.
                </p>
              )}

              <ul className="space-y-2">
                {courseForm.courseTimes.map((t, idx) => (
                  <li
                    key={t.uid}
                    className="rounded-xl border border-[#E3DAC4] bg-white p-3"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9A927C]">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-[#EFE8D5] text-[11px] text-[#5E573F]">
                          {idx + 1}
                        </span>
                        수업 시간
                      </span>
                      <button
                        type="button"
                        onClick={() => removeTimeRow(t.uid)}
                        disabled={
                          courseBusy || courseForm.courseTimes.length <= 1
                        }
                        aria-label={`${idx + 1}번째 수업 시간 삭제`}
                        title={
                          courseForm.courseTimes.length <= 1
                            ? "수업 시간은 하나 이상 필요합니다"
                            : "이 시간 삭제"
                        }
                        className="grid h-7 w-7 place-items-center rounded-full text-[#9A927C] transition hover:bg-[#F6E1D8] hover:text-[#C1502E] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#9A927C]"
                      >
                        <Icon.trash className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-[7rem_1fr_1fr]">
                      <label className="block">
                        <span className="mb-1 flex items-center gap-1 text-[11px] text-[#9A927C]">
                          <Icon.calendar className="h-3 w-3" />
                          요일
                        </span>
                        <select
                          value={t.dayOfWeek}
                          onChange={(e) =>
                            updateTimeRow(t.uid, "dayOfWeek", e.target.value)
                          }
                          disabled={courseBusy}
                          className={SMALL_FIELD_CLASS}
                        >
                          {DAYS.map((d) => (
                            <option key={d.value} value={d.value}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1 flex items-center gap-1 text-[11px] text-[#9A927C]">
                          <Icon.play className="h-3 w-3" />
                          시작
                        </span>
                        <input
                          type="time"
                          value={t.start}
                          onChange={(e) =>
                            updateTimeRow(t.uid, "start", e.target.value)
                          }
                          disabled={courseBusy}
                          className={SMALL_FIELD_CLASS}
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 flex items-center gap-1 text-[11px] text-[#9A927C]">
                          <Icon.check className="h-3 w-3" />
                          종료
                        </span>
                        <input
                          type="time"
                          value={t.end}
                          min={t.start || undefined}
                          onChange={(e) =>
                            updateTimeRow(t.uid, "end", e.target.value)
                          }
                          disabled={courseBusy}
                          className={SMALL_FIELD_CLASS}
                        />
                      </label>
                    </div>

                    <label className="mt-2 block">
                      <span className="mb-1 flex items-center gap-1 text-[11px] text-[#9A927C]">
                        {isOnlineCourse ? (
                          <Icon.lock className="h-3 w-3" />
                        ) : (
                          <Icon.mapPin className="h-3 w-3" />
                        )}
                        강의실
                      </span>
                      <input
                        type="text"
                        value={t.location}
                        onChange={(e) =>
                          updateTimeRow(t.uid, "location", e.target.value)
                        }
                        disabled={courseBusy || isOnlineCourse}
                        placeholder={
                          isOnlineCourse
                            ? ONLINE_LOCATION
                            : "예: 김수환관 301호"
                        }
                        className={`${SMALL_FIELD_CLASS} ${
                          isOnlineCourse
                            ? "cursor-not-allowed bg-[#EFE8D5]"
                            : ""
                        }`}
                      />
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            {courseSuccess && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-xl bg-[#DDEBE6] px-3 py-2 text-sm text-[#2F5A4E]"
              >
                <Icon.check className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{courseSuccess}</span>
              </p>
            )}

            {courseError && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-[#F6E1D8] px-3 py-2 text-sm text-[#8A3318]"
              >
                <Icon.alert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{courseError}</span>
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeCourse}
                disabled={courseBusy}
                className="flex h-9 items-center gap-1.5 rounded-full border border-[#E3DAC4] bg-white px-4 text-sm font-medium text-[#1F2A44] transition hover:bg-[#EFE8D5] disabled:opacity-60"
              >
                <Icon.close className="h-4 w-4" />
                닫기
              </button>
              <button
                type="submit"
                disabled={courseBusy}
                className="flex h-9 items-center gap-2 rounded-full bg-[#1F2A44] px-4 text-sm font-medium text-[#F7F3EA] transition hover:opacity-90 disabled:opacity-60"
              >
                {isAddingCourse ? (
                  <Icon.spinner className="h-4 w-4 animate-spin" />
                ) : (
                  <Icon.bookPlus className="h-4 w-4" />
                )}
                {isAddingCourse ? "추가하는 중..." : "과목 추가"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ---------- Hộp thoại xác nhận xóa ---------- */}
      {deleteTarget && (
        <Modal
          onClose={closeDelete}
          locked={isDeleting}
          labelledBy="delete-timetable-title"
        >
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#F6E1D8] text-[#C1502E]">
              <Icon.trash className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="delete-timetable-title"
                className="text-base font-semibold text-[#1F2A44]"
              >
                시간표를 삭제할까요?
              </h2>
              <p className="mt-1 text-sm text-[#3C4557]">
                <span className="font-semibold">
                  {deleteTarget.year}학년도{" "}
                  {semesterLabel(deleteTarget.semester)}
                </span>{" "}
                시간표를 삭제합니다. 삭제한 후에는 되돌릴 수 없습니다.
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-[#9A927C]">
                <Icon.calendar className="h-3.5 w-3.5 shrink-0" />
                {deleteTarget.startDate} – {deleteTarget.endDate}
              </p>
            </div>
          </div>

          {deleteError && (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl bg-[#F6E1D8] px-3 py-2 text-sm text-[#8A3318]"
            >
              <Icon.alert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{deleteError}</span>
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={closeDelete}
              disabled={isDeleting}
              className="flex h-9 items-center gap-1.5 rounded-full border border-[#E3DAC4] bg-white px-4 text-sm font-medium text-[#1F2A44] transition hover:bg-[#EFE8D5] disabled:opacity-60"
            >
              <Icon.close className="h-4 w-4" />
              취소
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              autoFocus
              className="flex h-9 items-center gap-2 rounded-full bg-[#C1502E] px-4 text-sm font-medium text-white transition hover:bg-[#A8431F] disabled:opacity-60"
            >
              {isDeleting ? (
                <Icon.spinner className="h-4 w-4 animate-spin" />
              ) : (
                <Icon.trash className="h-4 w-4" />
              )}
              {isDeleting ? "삭제 중..." : "삭제"}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
