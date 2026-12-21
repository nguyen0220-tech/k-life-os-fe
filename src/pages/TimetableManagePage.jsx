// pages/TimetableManagePage.jsx — 시간표 만들기 / 학기 관리 (route /timetable/manage)
// 1) 시간표 생성 폼  2) 등록된 학기 목록  3) 과목 관리 · 삭제 확인 모달
// ONLINE: 강의실 잠금 + "온라인" 자동 입력. 마지막 수업 시간이 유효해야 "시간 추가" 가능.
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
import {
  ThemeScope,
  useTheme,
  ui,
  headingFontStyle,
} from "../components/theme";

// 1학기 -> 3/1, 2학기 -> 9/1
function termStartDate(year, semester) {
  const month = normalizeSemester(semester) === "SECOND" ? "09" : "03";
  return `${String(year).trim()}-${month}-01`;
}
function semesterLabel(value) {
  return SEMESTERS.find((s) => s.value === value)?.label ?? value;
}
function normalizeSemester(value) {
  const found = SEMESTERS.find((s) => s.value === value || s.label === value);
  return found ? found.value : value;
}
function termKey(year, semester) {
  return `${String(year).trim()}-${normalizeSemester(semester)}`;
}

const DAYS = [
  ["MONDAY", "월"],
  ["TUESDAY", "화"],
  ["WEDNESDAY", "수"],
  ["THURSDAY", "목"],
  ["FRIDAY", "금"],
  ["SATURDAY", "토"],
  ["SUNDAY", "일"],
].map(([value, short]) => ({ value, short, label: `${short}요일` }));

function formatTime(value) {
  return typeof value === "string" ? value.slice(0, 5) : "";
}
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

const COURSE_TYPES = [
  { value: "OFFLINE", label: "대면 수업", icon: "building" },
  { value: "ONLINE", label: "온라인 수업", icon: "monitor" },
];
const ONLINE_LOCATION = "온라인";
const MAX_CREDITS = 10;

let timeRowUid = 0;
function newTimeRow(dayOfWeek = "MONDAY", location = "") {
  timeRowUid += 1;
  return { uid: timeRowUid, dayOfWeek, start: "09:00", end: "10:00", location };
}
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
function validateCourse(form) {
  if (!form.courseName.trim()) return "과목명을 입력해 주세요.";
  const credits = Number(form.credits);
  if (form.credits === "" || !Number.isInteger(credits))
    return "학점은 정수로 입력해 주세요.";
  if (credits < 0 || credits > MAX_CREDITS)
    return `학점은 0 이상 ${MAX_CREDITS} 이하여야 합니다.`;
  if (form.courseTimes.length === 0)
    return "수업 시간을 하나 이상 추가해 주세요.";
  for (let i = 0; i < form.courseTimes.length; i += 1) {
    const t = form.courseTimes[i];
    const n = i + 1;
    if (!t.start || !t.end)
      return `${n}번째 수업 시간의 시작/종료 시간을 입력해 주세요.`;
    if (t.end <= t.start)
      return `${n}번째 수업 시간: 종료 시간은 시작 시간 이후여야 합니다.`;
    if (form.type === "OFFLINE" && !t.location.trim())
      return `${n}번째 수업 시간의 강의실을 입력해 주세요.`;
  }
  return null;
}

// ---------- class dùng chung ----------
const FIELD_CLASS = `${ui.input} !h-10 !py-0 disabled:opacity-60`;
const SMALL_FIELD_CLASS = `${ui.input} !h-9 !rounded-lg !px-2.5 !py-0 disabled:opacity-60`;
const PRIMARY_BTN = `${ui.smallPrimaryBtn} flex h-9 items-center gap-2 !text-sm disabled:opacity-60`;
const OUTLINE_BTN = `${ui.smallOutlineBtn} flex h-9 items-center gap-1.5 bg-white !text-sm disabled:opacity-60`;
const DANGER_BTN =
  "flex h-9 items-center gap-2 rounded-full bg-red-600 px-4 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-60";
const TRASH_BTN =
  "grid shrink-0 place-items-center rounded-full text-[#7a7168] transition hover:bg-red-500/10 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#7a7168]";
const BADGE =
  "rounded-full bg-[#eee8df] px-2 py-0.5 text-[11px] font-semibold text-[#4a4239]";
const CAPTION =
  "text-[11px] font-semibold uppercase tracking-wider text-[#7a7168]";

function FieldLabel({ icon: IconCmp, children }) {
  return (
    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#4a4239]">
      <IconCmp className="h-3.5 w-3.5 text-[#7a7168]" />
      {children}
    </span>
  );
}
function SectionTitle({ icon: IconCmp, children, right }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <p className={`flex items-center gap-2 ${CAPTION}`}>
        <IconCmp className="h-4 w-4" />
        {children}
      </p>
      {right}
    </div>
  );
}
function Message({ type = "error", className = "", children }) {
  const isError = type === "error";
  const Cmp = isError ? Icon.alert : Icon.check;
  return (
    <p
      role={isError ? "alert" : "status"}
      className={`${isError ? ui.error : ui.success} ${className}`}
    >
      <Cmp className="h-4 w-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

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
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!locked) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onClick={(e) => e.stopPropagation()}
        className={`my-auto w-full ${maxWidth} rounded-2xl border border-black/5 bg-[#faf7f2] p-5 shadow-xl`}
      >
        {children}
      </div>
    </div>
  );
}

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
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#4a4239]">
        <Icon.grid className="h-3.5 w-3.5 text-[#7a7168]" />
        등록된 과목
        <span className={BADGE}>{list.length}</span>
      </p>

      {notice && (
        <Message type={notice.type} className="mb-2">
          {notice.text}
        </Message>
      )}

      {list.length === 0 ? (
        <p className={ui.emptyBox}>아직 등록된 과목이 없습니다.</p>
      ) : (
        <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
          {list.map((c) => {
            const isConfirming = confirmId === c.id;
            const isDeleting = deletingId === c.id;
            return (
              <li
                key={c.id}
                className="rounded-xl border border-black/10 bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#17110b]">
                      {c.courseName}
                    </p>
                    <span className={BADGE}>{c.credits}학점</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${c.type === "ONLINE" ? "bg-[#e3eee9] text-[#2f5a4e]" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}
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
                    className={`${TRASH_BTN} h-7 w-7`}
                  >
                    <Icon.trash className="h-4 w-4" />
                  </button>
                </div>

                <ul className="mt-2 space-y-1">
                  {sortCourseTimes(c.courseTimes).map((t) => (
                    <li
                      key={t.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#4a4239]"
                    >
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--accent)] text-[11px] font-semibold text-white">
                        {dayShort(t.dayOfWeek)}
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <Icon.clock className="h-3 w-3 text-[#7a7168]" />
                        {formatTime(t.startTime)} – {formatTime(t.endTime)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Icon.mapPin className="h-3 w-3 text-[#7a7168]" />
                        {t.location}
                      </span>
                    </li>
                  ))}
                </ul>

                {isConfirming && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-500/10 px-3 py-2">
                    <p className="text-xs text-red-700">
                      이 과목을 삭제할까요? 삭제한 후에는 되돌릴 수 없습니다.
                    </p>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={onCancelDelete}
                        disabled={isDeleting}
                        className={`${OUTLINE_BTN} !h-8 !text-xs`}
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={() => onConfirmDelete(c)}
                        disabled={isDeleting}
                        className={`${DANGER_BTN} !h-8 !px-3 !text-xs`}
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
  const { themeKey } = useTheme(); // mặc định: cam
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

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // lưu id (không lưu object) để modal luôn có dữ liệu mới
  const [courseTargetId, setCourseTargetId] = useState(null);
  const [courseForm, setCourseForm] = useState(emptyCourseForm);
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [courseError, setCourseError] = useState(null);
  const [courseSuccess, setCourseSuccess] = useState(null);

  const [confirmCourseId, setConfirmCourseId] = useState(null);
  const [deletingCourseId, setDeletingCourseId] = useState(null);
  const [courseListNotice, setCourseListNotice] = useState(null);

  const courseTarget = useMemo(
    () => semesters.find((s) => s.id === courseTargetId) ?? null,
    [semesters, courseTargetId],
  );
  const takenKeys = useMemo(
    () => new Set(semesters.map((s) => termKey(s.year, s.semester))),
    [semesters],
  );
  const isTaken = useCallback(
    (year, semester) => takenKeys.has(termKey(year, semester)),
    [takenKeys],
  );
  const allTaken = SEMESTERS.every((s) => isTaken(form.year, s.value));

  useEffect(() => {
    if (!isTaken(form.year, form.semester)) return;
    const free = SEMESTERS.find((s) => !isTaken(form.year, s.value));
    if (free) setForm((f) => ({ ...f, semester: free.value }));
  }, [isTaken, form.year, form.semester]);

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

  // thông báo tự ẩn sau 4 giây
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (!courseSuccess) return;
    const t = setTimeout(() => setCourseSuccess(null), 4000);
    return () => clearTimeout(t);
  }, [courseSuccess]);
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
      fetchSemesters({ silent: true });
    } catch (err) {
      setFormError(err.message ?? "시간표를 만들지 못했습니다");
    } finally {
      setIsSubmitting(false);
    }
  };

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
      await fetchSemesters({ silent: true });
    } catch (err) {
      setDeleteError(err.message ?? "시간표를 삭제하지 못했습니다");
    } finally {
      setIsDeleting(false);
    }
  };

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
        location: isOnline ? ONLINE_LOCATION : t.location.trim(),
      })),
    };
    setIsAddingCourse(true);
    try {
      await addCourseToTimetable(courseTarget.id, payload);
      const name = courseForm.courseName.trim();
      setCourseSuccess(`'${name}' 과목이 추가되었습니다.`);
      setCourseForm(emptyCourseForm());
      await fetchSemesters({ silent: true });
    } catch (err) {
      setCourseError(err.message ?? "과목을 추가하지 못했습니다");
    } finally {
      setIsAddingCourse(false);
    }
  };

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
      await fetchSemesters({ silent: true });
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
  const courseBusy = isAddingCourse || deletingCourseId !== null;

  return (
    <ThemeScope themeKey={themeKey}>
      <main className="min-w-0 flex-1 space-y-4 sm:space-y-5">
        {/* ---------- Header ---------- */}
        <section
          className={`${ui.panel} flex flex-wrap items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent)] text-white">
              <Icon.calendar className="h-5 w-5" />
            </div>
            <div>
              <h1 style={headingFontStyle} className="text-lg text-[#17110b]">
                시간표 만들기
              </h1>
              <p className="text-xs text-[#7a7168]">
                학기를 등록하고 시간표와 과목을 관리합니다.
              </p>
            </div>
          </div>
          <Link to="/timetable" className={OUTLINE_BTN}>
            <Icon.chevronLeft className="h-4 w-4" />
            시간표로 돌아가기
          </Link>
        </section>

        {notice && (
          <div role="status" className={ui.success}>
            <Icon.check className="h-5 w-5 shrink-0" />
            <span className="flex-1">{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="닫기"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full hover:bg-green-700/10"
            >
              <Icon.close className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ---------- Form tạo thời khóa biểu ---------- */}
        <section className={ui.panel}>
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
              <p className="flex items-start gap-2 rounded-xl bg-[var(--accent-soft)] px-3 py-2 text-sm text-[#4a4239]">
                <Icon.lock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {form.year}학년도는 1학기와 2학기가 모두 등록되어 있습니다.
                  다른 학년도를 선택해 주세요.
                </span>
              </p>
            )}
            {formError && <Message>{formError}</Message>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting || allTaken}
                className={PRIMARY_BTN}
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
        <section className={ui.panel}>
          <SectionTitle
            icon={Icon.grid}
            right={
              !isListLoading &&
              !listError &&
              semesters.length > 0 && (
                <span className={BADGE}>{semesters.length}</span>
              )
            }
          >
            등록된 학기
          </SectionTitle>

          {listError ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-full bg-red-500/10">
                <Icon.alert className="h-7 w-7 text-red-600" />
              </div>
              <p className="text-sm text-[#4a4239]">{listError}</p>
              <button
                type="button"
                onClick={() => fetchSemesters()}
                className={PRIMARY_BTN}
              >
                다시 시도
              </button>
            </div>
          ) : isListLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#7a7168]">
              <Icon.spinner className="h-5 w-5 animate-spin text-[var(--accent)]" />
              불러오는 중...
            </div>
          ) : semesters.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-full bg-[var(--accent-soft)]">
                <Icon.inbox className="h-7 w-7 text-[var(--accent)]" />
              </div>
              <p className="mt-1 text-sm font-medium text-[#4a4239]">
                등록된 학기가 없습니다
              </p>
              <p className="text-xs text-[#7a7168]">
                시간표를 만들면 이곳에 학기가 표시됩니다.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {semesters.map((s) => {
                const courseCount = (s.courses ?? []).filter(Boolean).length;
                const title = `${s.year}학년도 ${semesterLabel(s.semester)}`;
                return (
                  <li
                    key={s.id}
                    className="group flex items-center gap-3 rounded-xl border border-black/10 bg-white p-3 transition hover:border-[var(--accent)] hover:shadow-sm"
                  >
                    <div
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${s.ongoing ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[#eee8df] text-[#6b625a]"}`}
                    >
                      <Icon.graduationCap className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#17110b]">
                          {title}
                        </p>
                        {s.ongoing && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
                            진행 중
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-[#7a7168]">
                        <Icon.clock className="h-3.5 w-3.5 shrink-0" />
                        {s.startDate} – {s.endDate}
                      </p>
                      <p className="mt-0.5 text-xs text-[#7a7168]">
                        과목 {courseCount}개
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openCourse(s)}
                      aria-label={`${title} 과목 보기`}
                      title="과목 보기"
                      className={`${OUTLINE_BTN} !px-3`}
                    >
                      <Icon.bookPlus className="h-4 w-4" />
                      <span className="hidden sm:inline">과목 보기</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDelete(s)}
                      aria-label={`${title} 삭제`}
                      title="삭제"
                      className={`${TRASH_BTN} h-9 w-9`}
                    >
                      <Icon.trash className="h-[18px] w-[18px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* ---------- Hộp thoại môn học ---------- */}
        {courseTarget && (
          <Modal
            onClose={closeCourse}
            locked={courseBusy}
            labelledBy="add-course-title"
            maxWidth="max-w-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--accent)] text-white">
                  <Icon.book className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="add-course-title"
                    style={headingFontStyle}
                    className="text-base text-[#17110b]"
                  >
                    과목 관리
                  </h2>
                  <p className="flex items-center gap-1.5 text-xs text-[#7a7168]">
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
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#7a7168] transition hover:bg-[var(--accent-soft)] disabled:opacity-60"
              >
                <Icon.close className="h-4 w-4" />
              </button>
            </div>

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

            <div className="mb-4 border-t border-black/10" />

            <form onSubmit={handleAddCourse} className="space-y-4">
              <p className={CAPTION}>새 과목</p>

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
                        className={`flex h-10 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition disabled:opacity-60 ${active ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-black/10 bg-white text-[#4a4239] hover:bg-[var(--accent-soft)]"}`}
                      >
                        <TypeIcon className="h-4 w-4" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#4a4239]">
                    <Icon.clock className="h-3.5 w-3.5 text-[#7a7168]" />
                    수업 시간
                    <span className={BADGE}>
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
                    className={`${OUTLINE_BTN} !h-8 !text-xs disabled:cursor-not-allowed`}
                  >
                    <Icon.clockPlus className="h-4 w-4" />
                    시간 추가
                  </button>
                </div>

                {!canAddTime && (
                  <p className="mb-2 text-[11px] text-[#7a7168]">
                    현재 수업 시간을 모두 입력하면 다음 시간을 추가할 수
                    있습니다.
                  </p>
                )}

                <ul className="space-y-2">
                  {courseForm.courseTimes.map((t, idx) => (
                    <li
                      key={t.uid}
                      className="rounded-xl border border-black/10 bg-white p-3"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span
                          className={`flex items-center gap-1.5 ${CAPTION}`}
                        >
                          <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--accent-soft)] text-[11px] text-[var(--accent)]">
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
                          className={`${TRASH_BTN} h-7 w-7`}
                        >
                          <Icon.trash className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-[7rem_1fr_1fr]">
                        <label className="block">
                          <span className="mb-1 flex items-center gap-1 text-[11px] text-[#7a7168]">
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
                          <span className="mb-1 flex items-center gap-1 text-[11px] text-[#7a7168]">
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
                          <span className="mb-1 flex items-center gap-1 text-[11px] text-[#7a7168]">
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
                        <span className="mb-1 flex items-center gap-1 text-[11px] text-[#7a7168]">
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
                          className={`${SMALL_FIELD_CLASS} ${isOnlineCourse ? "cursor-not-allowed !bg-[#eee8df]" : ""}`}
                        />
                      </label>
                    </li>
                  ))}
                </ul>
              </div>

              {courseSuccess && (
                <Message type="success">{courseSuccess}</Message>
              )}
              {courseError && <Message>{courseError}</Message>}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeCourse}
                  disabled={courseBusy}
                  className={OUTLINE_BTN}
                >
                  <Icon.close className="h-4 w-4" />
                  닫기
                </button>
                <button
                  type="submit"
                  disabled={courseBusy}
                  className={PRIMARY_BTN}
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
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-500/10 text-red-600">
                <Icon.trash className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id="delete-timetable-title"
                  className="text-base font-semibold text-[#17110b]"
                >
                  시간표를 삭제할까요?
                </h2>
                <p className="mt-1 text-sm text-[#4a4239]">
                  <span className="font-semibold">
                    {deleteTarget.year}학년도{" "}
                    {semesterLabel(deleteTarget.semester)}
                  </span>{" "}
                  시간표를 삭제합니다. 삭제한 후에는 되돌릴 수 없습니다.
                </p>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-[#7a7168]">
                  <Icon.calendar className="h-3.5 w-3.5 shrink-0" />
                  {deleteTarget.startDate} – {deleteTarget.endDate}
                </p>
              </div>
            </div>

            {deleteError && <Message className="mt-4">{deleteError}</Message>}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeDelete}
                disabled={isDeleting}
                className={OUTLINE_BTN}
              >
                <Icon.close className="h-4 w-4" />
                취소
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                autoFocus
                className={DANGER_BTN}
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
    </ThemeScope>
  );
}
