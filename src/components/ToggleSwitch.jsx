// components/ToggleSwitch.jsx
import React from "react";

export default function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled,
}) {
  return (
    <label
      className={`flex items-center justify-between gap-4 py-2.5 ${disabled ? "opacity-50" : ""}`}
    >
      <span className="pr-4">
        <span className="block text-sm font-medium text-[#4a4239]">
          {label}
        </span>
        {description && (
          <span className="block text-xs text-[#7a7168]">{description}</span>
        )}
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-[var(--accent,#c9683a)]" : "bg-black/15"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </button>
    </label>
  );
}
