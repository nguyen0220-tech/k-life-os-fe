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
        <span className="block text-sm font-medium text-[#3C4557]">
          {label}
        </span>
        {description && (
          <span className="block text-xs text-[#9A927C]">{description}</span>
        )}
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-[#6E9C8F]" : "bg-[#D8CFB6]"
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
