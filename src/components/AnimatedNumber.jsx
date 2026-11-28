// components/AnimatedNumber.jsx
import { useEffect, useRef, useState } from "react";

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

/**
 * Hiệu ứng số chạy: khi xuất hiện, số chạy từ 0 lên giá trị thật.
 * Khi `value` đổi (đổi kỳ hạn, lọc nơi làm), số chạy tiếp từ giá trị đang hiển thị
 * sang giá trị mới thay vì quay lại 0.
 *
 * Props:
 * - value: số cần hiển thị
 * - format: hàm định dạng, ví dụ money.full hoặc formatRate
 * - duration: thời gian chạy (ms)
 *
 * Người dùng bật "giảm chuyển động" (prefers-reduced-motion) sẽ thấy ngay số cuối.
 * Trình đọc màn hình chỉ đọc giá trị cuối, không đọc các số đang chạy.
 */
export default function AnimatedNumber({
  value,
  format = (v) => String(Math.round(v)),
  duration = 1200,
}) {
  const target = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState(0);
  const shownRef = useRef(0); // giá trị đang hiển thị, làm điểm bắt đầu cho lần chạy sau

  useEffect(() => {
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduceMotion) {
      shownRef.current = target;
      setDisplay(target);
      return undefined;
    }

    const from = shownRef.current;
    if (from === target) return undefined;

    let raf;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const v = from + (target - from) * easeOutCubic(t);
      shownRef.current = v;
      setDisplay(v);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return (
    <>
      <span aria-hidden="true" className="tabular-nums">
        {format(display)}
      </span>
      <span className="sr-only">{format(target)}</span>
    </>
  );
}
