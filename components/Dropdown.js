"use client";

import { useEffect, useRef, useState } from "react";

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6d5efc" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d="M5 12.5 10 17.5 19 7" />
    </svg>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#6d5efc"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function Dropdown({
  value,
  onChange,
  options = [],
  placeholder = "Select",
  disabled = false,
  className = "",
  size = "md",
  align = "left",
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const selected = options.find((o) => String(o.value) === String(value));
  const label = selected ? selected.label : placeholder;

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function onEsc(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  function select(opt) {
    if (disabled) return;
    onChange(opt.value);
    setOpen(false);
  }

  const triggerHeight = size === "sm" ? "h-8 text-xs" : "h-10 text-sm";

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-[#e7e2f3] bg-white px-3 ${triggerHeight} text-[#221c33] outline-none transition hover:border-[#d9d3f5] hover:bg-[#fcfbff] focus:border-[#6d5efc] focus:ring-2 focus:ring-[#6d5efc]/10 disabled:cursor-not-allowed disabled:opacity-50 ${open ? "border-[#6d5efc] ring-2 ring-[#6d5efc]/10" : ""}`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className={`truncate ${!selected ? "text-slate-400" : "font-medium"}`}>{label}</span>
        <ChevronIcon open={open} />
      </button>

      {open && !disabled && (
        <div
          role="listbox"
          className={`absolute z-40 mt-2 min-w-full overflow-hidden rounded-2xl border border-[#e7e2f3] bg-white p-1.5 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
          style={{ boxShadow: "0 12px 32px rgba(34,28,51,0.12)" }}
        >
          <ul className="max-h-64 overflow-auto">
            {options.map((opt) => {
              const isActive = String(opt.value) === String(value);
              return (
                <li key={String(opt.value) + String(opt.label)}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => select(opt)}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${
                      isActive ? "bg-[#f4f1fb] font-medium text-[#221c33]" : "text-slate-600 hover:bg-[#f7f5ff] hover:text-[#221c33]"
                    }`}
                  >
                    <span className="grid w-4 shrink-0 place-items-center">
                      {isActive ? <CheckIcon /> : <span className="h-4 w-4" />}
                    </span>
                    <span className="flex-1 truncate">{opt.label}</span>
                    {opt.count !== undefined && <span className="text-xs text-slate-400">{opt.count}</span>}
                  </button>
                </li>
              );
            })}
            {options.length === 0 && <li className="px-3 py-2 text-sm text-slate-400">No options</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
