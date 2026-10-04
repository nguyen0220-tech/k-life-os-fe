// components/TimePicker.jsx
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";

/**
 * TimePicker 12 giờ (오전/오후) với 2 chế độ:
 *  - "dial":     chọn bằng đồng hồ quay (giờ -> phút)
 *  - "keyboard": nhập số trực tiếp
 *
 * Props
 *  open            boolean   hiện/ẩn hộp thoại
 *  value           "HH:mm"   giá trị 24h ban đầu (mặc định: giờ hiện tại)
 *  onConfirm(v)    gọi khi bấm 확인, v là "HH:mm" (24h)
 *  onCancel()      gọi khi bấm 취소 / nhấn Esc / bấm nền mờ
 *  initialView     "dial" | "keyboard"   (mặc định "dial")
 *  closeOnBackdrop boolean   (mặc định true)
 *  labels          ghi đè chữ hiển thị
 *  theme           ghi đè màu sắc
 */

const DEFAULT_THEME = {
  backdrop: "rgba(0,0,0,0.5)",
  surface: "#e0e0e0",
  dial: "#c8c8c8",
  field: "#c8c8c8",
  fieldText: "#1c1c1e",
  fieldActive: "#d5d0d9",
  accent: "#f28a0f",
  handle: "#ffbb6e",
  handleText: "#ffffff",
  label: "#2b2b2b",
  action: "#5b4bb5",
  muted: "#6b6b6b",
  outline: "#8d8d8d",
};

const DEFAULT_LABELS = {
  am: "오전",
  pm: "오후",
  cancel: "취소",
  confirm: "확인",
  title: "시간 선택",
  hour: "시",
  minute: "분",
  useKeyboard: "키보드로 입력",
  useDial: "시계로 입력",
};

/* ---------- helpers ---------- */

const pad2 = (n) => String(n).padStart(2, "0");

function nowValue() {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** "HH:mm" (24h) -> { period, hour (1-12), minute } */
export function parseValue(value) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value || "");
  const h24 = m ? Math.min(23, Number(m[1])) : 0;
  const minute = m ? Math.min(59, Number(m[2])) : 0;
  return {
    period: h24 >= 12 ? "PM" : "AM",
    hour: h24 % 12 === 0 ? 12 : h24 % 12,
    minute,
  };
}

/** { period, hour (1-12), minute } -> "HH:mm" (24h) */
export function toValue({ period, hour, minute }) {
  const h = hour % 12; // 12 -> 0
  const h24 = period === "PM" ? h + 12 : h;
  return `${pad2(h24)}:${pad2(minute)}`;
}

/* ---------- đồng hồ quay ---------- */

const SIZE = 232;
const C = SIZE / 2;
const LABEL_R = 90;
const HANDLE_R = 21;

function Dial({ mode, hour, minute, onChange, onCommit, colors, ariaLabel }) {
  const ref = useRef(null);
  const dragging = useRef(false);

  const isHour = mode === "hour";
  const angle = isHour ? (hour % 12) * 30 : minute * 6;
  const rad = (angle * Math.PI) / 180;
  const hx = C + LABEL_R * Math.sin(rad);
  const hy = C - LABEL_R * Math.cos(rad);

  const onLabel = isHour || minute % 5 === 0;
  const handleText = isHour ? String(hour) : pad2(minute);

  const labels = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 * Math.PI) / 180;
    return {
      key: i,
      text: isHour ? String(i === 0 ? 12 : i) : pad2(i * 5),
      x: C + LABEL_R * Math.sin(a),
      y: C - LABEL_R * Math.cos(a),
    };
  });

  const pick = (e) => {
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    if (isHour) {
      const h = Math.round(deg / 30) % 12;
      onChange(h === 0 ? 12 : h);
    } else {
      onChange(Math.round(deg / 6) % 60);
    }
  };

  const end = () => {
    if (!dragging.current) return;
    dragging.current = false;
    onCommit?.();
  };

  return (
    <svg
      ref={ref}
      role="slider"
      aria-label={ariaLabel}
      aria-valuenow={isHour ? hour : minute}
      width={SIZE}
      height={SIZE}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      style={{
        display: "block",
        touchAction: "none",
        userSelect: "none",
        cursor: "pointer",
        fontFamily: "inherit",
      }}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        pick(e);
      }}
      onPointerMove={(e) => dragging.current && pick(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <circle cx={C} cy={C} r={C} fill={colors.dial} />

      {labels.map((l) => (
        <text
          key={l.key}
          x={l.x}
          y={l.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="16"
          fill={colors.label}
          style={{ pointerEvents: "none" }}
        >
          {l.text}
        </text>
      ))}

      {/* kim + đầu kim */}
      <line
        x1={C}
        y1={C}
        x2={hx}
        y2={hy}
        stroke={colors.handle}
        strokeWidth="2"
        style={{ pointerEvents: "none" }}
      />
      <circle cx={C} cy={C} r="4" fill={colors.handle} />
      <circle
        cx={hx}
        cy={hy}
        r={HANDLE_R}
        fill={colors.handle}
        style={{ pointerEvents: "none" }}
      />
      {onLabel ? (
        <text
          x={hx}
          y={hy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="16"
          fill={colors.handleText}
          style={{ pointerEvents: "none" }}
        >
          {handleText}
        </text>
      ) : (
        <circle
          cx={hx}
          cy={hy}
          r="2.5"
          fill={colors.handleText}
          style={{ pointerEvents: "none" }}
        />
      )}
    </svg>
  );
}

/* ---------- component chính ---------- */

export default function TimePicker({
  open = false,
  value,
  onConfirm,
  onCancel,
  initialView = "dial",
  closeOnBackdrop = true,
  labels,
  theme,
}) {
  const t = { ...DEFAULT_THEME, ...theme };
  const l = { ...DEFAULT_LABELS, ...labels };

  const [period, setPeriod] = useState("AM");
  const [hour, setHour] = useState(12);
  const [minute, setMinute] = useState(0);
  const [field, setField] = useState("hour"); // ô đang chọn ở chế độ dial
  const [view, setView] = useState(initialView);
  const [kbFocus, setKbFocus] = useState(null); // ô đang focus ở chế độ bàn phím
  const [texts, setTexts] = useState({ h: "12", m: "00" });
  const minuteInputRef = useRef(null);

  // nạp lại giá trị mỗi lần mở
  useEffect(() => {
    if (!open) return;
    const init = parseValue(value || nowValue());
    setPeriod(init.period);
    setHour(init.hour);
    setMinute(init.minute);
    setField("hour");
    setView(initialView);
    setKbFocus(null);
    setTexts({ h: String(init.hour), m: pad2(init.minute) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Esc để đóng
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onCancel?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open || typeof document === "undefined") return null;

  const toggleView = () => {
    if (view === "dial") {
      setTexts({ h: String(hour), m: pad2(minute) });
      setKbFocus(null);
      setView("keyboard");
    } else {
      setView("dial");
    }
  };

  const confirm = () => onConfirm?.(toValue({ period, hour, minute }));

  /* nhập số bằng bàn phím */
  const onHourText = (e) => {
    const s = e.target.value.replace(/\D/g, "").slice(0, 2);
    setTexts((x) => ({ ...x, h: s }));
    const n = Number(s);
    if (s !== "" && n >= 1 && n <= 12) {
      setHour(n);
      if (s.length === 2 || n > 1) minuteInputRef.current?.focus();
    }
  };
  const onMinuteText = (e) => {
    const s = e.target.value.replace(/\D/g, "").slice(0, 2);
    setTexts((x) => ({ ...x, m: s }));
    const n = Number(s);
    if (s !== "" && n >= 0 && n <= 59) setMinute(n);
  };
  const resetTexts = () => setTexts({ h: String(hour), m: pad2(minute) });

  /* style */
  const boxStyle = (active) => ({
    width: 88,
    height: 72,
    borderRadius: 8,
    border: 0,
    padding: 0,
    margin: 0,
    background: active ? t.fieldActive : t.field,
    color: active ? t.accent : t.fieldText,
    fontSize: 44,
    fontWeight: 400,
    fontFamily: "inherit",
    textAlign: "center",
    outline: "none",
    cursor: "pointer",
    appearance: "none",
    transition: "background .15s, color .15s",
  });

  const periodStyle = (selected) => ({
    flex: 1,
    border: 0,
    padding: 0,
    background: selected ? t.fieldActive : "transparent",
    color: selected ? t.accent : t.muted,
    fontSize: 16,
    fontFamily: "inherit",
    cursor: "pointer",
    transition: "background .15s, color .15s",
  });

  const actionStyle = {
    border: 0,
    background: "transparent",
    color: t.action,
    fontSize: 15,
    fontWeight: 500,
    fontFamily: "inherit",
    padding: "10px 12px",
    borderRadius: 20,
    cursor: "pointer",
  };

  const hourActive = view === "dial" ? field === "hour" : kbFocus === "hour";
  const minuteActive =
    view === "dial" ? field === "minute" : kbFocus === "minute";

  return createPortal(
    <div
      role="presentation"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onCancel?.();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: t.backdrop,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={l.title}
        style={{
          width: "min(300px, calc(100vw - 32px))",
          boxSizing: "border-box",
          background: t.surface,
          borderRadius: 28,
          padding: "32px 0 6px",
          fontFamily: "inherit",
          boxShadow: "0 8px 32px rgba(0,0,0,0.25)",
        }}
      >
        {/* hàng trên: 오전/오후 + giờ : phút */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 46,
              height: 72,
              boxSizing: "border-box",
              borderRadius: 10,
              border: `1px solid ${t.outline}`,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              marginRight: 12,
            }}
          >
            <button
              type="button"
              aria-pressed={period === "AM"}
              onClick={() => setPeriod("AM")}
              style={periodStyle(period === "AM")}
            >
              {l.am}
            </button>
            <button
              type="button"
              aria-pressed={period === "PM"}
              onClick={() => setPeriod("PM")}
              style={{
                ...periodStyle(period === "PM"),
                borderTop: `1px solid ${t.outline}`,
              }}
            >
              {l.pm}
            </button>
          </div>

          {view === "dial" ? (
            <button
              type="button"
              aria-label={l.hour}
              onClick={() => setField("hour")}
              style={boxStyle(hourActive)}
            >
              {hour}
            </button>
          ) : (
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              aria-label={l.hour}
              value={texts.h}
              onChange={onHourText}
              onFocus={(e) => {
                setKbFocus("hour");
                e.target.select();
              }}
              onBlur={() => {
                setKbFocus(null);
                resetTexts();
              }}
              style={boxStyle(hourActive)}
            />
          )}

          <div
            aria-hidden="true"
            style={{
              width: 20,
              textAlign: "center",
              fontSize: 44,
              lineHeight: "72px",
              color: t.fieldText,
            }}
          >
            :
          </div>

          {view === "dial" ? (
            <button
              type="button"
              aria-label={l.minute}
              onClick={() => setField("minute")}
              style={boxStyle(minuteActive)}
            >
              {pad2(minute)}
            </button>
          ) : (
            <input
              ref={minuteInputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              aria-label={l.minute}
              value={texts.m}
              onChange={onMinuteText}
              onFocus={(e) => {
                setKbFocus("minute");
                e.target.select();
              }}
              onBlur={() => {
                setKbFocus(null);
                resetTexts();
              }}
              style={boxStyle(minuteActive)}
            />
          )}
        </div>

        {/* đồng hồ quay */}
        {view === "dial" && (
          <div
            style={{ display: "flex", justifyContent: "center", marginTop: 33 }}
          >
            <Dial
              mode={field}
              hour={hour}
              minute={minute}
              colors={t}
              ariaLabel={field === "hour" ? l.hour : l.minute}
              onChange={field === "hour" ? setHour : setMinute}
              onCommit={() => field === "hour" && setField("minute")}
            />
          </div>
        )}

        {/* hàng dưới: đổi chế độ + 취소 / 확인 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: view === "dial" ? 24 : 44,
            padding: "0 12px 0 18px",
          }}
        >
          <button
            type="button"
            aria-label={view === "dial" ? l.useKeyboard : l.useDial}
            onClick={toggleView}
            style={{
              width: 48,
              height: 48,
              border: 0,
              background: "transparent",
              color: t.muted,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              padding: 0,
              marginLeft: -12,
            }}
          >
            {view === "dial" ? (
              <Icon.keyboard width={26} height={26} />
            ) : (
              <Icon.clock width={26} height={26} />
            )}
          </button>

          <div style={{ display: "flex", gap: 4 }}>
            <button type="button" onClick={onCancel} style={actionStyle}>
              {l.cancel}
            </button>
            <button type="button" onClick={confirm} style={actionStyle}>
              {l.confirm}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
