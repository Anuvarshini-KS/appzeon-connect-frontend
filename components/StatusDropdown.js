"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

const GROUPS = [
  {
    label: "Not started",
    items: [
      { value: "pending", label: "TO DO", tone: "dashed", color: "#94a3b8" },
      { value: "to_be_discussed", label: "TO BE DISCUSSED", tone: "dashed", color: "#a67c52", managerOnly: true },
      { value: "on_hold", label: "ON HOLD", tone: "dashed", color: "#ef4444", managerOnly: true },
    ],
  },
  {
    label: "Active",
    items: [
      { value: "in_progress", label: "IN PROGRESS", tone: "ring", color: "#eab308" },
      { value: "in_review", label: "IN REVIEW", tone: "ring", color: "#f97316" },
    ],
  },
  {
    label: "Done",
    items: [{ value: "completed", label: "COMPLETED", tone: "check", color: "#3b82f6", managerOnly: true }],
  },
];

function StatusIcon({ tone, color }) {
  if (tone === "check") {
    return (
      <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full" style={{ background: color }}>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5 10 17.5 19 7" />
        </svg>
      </span>
    );
  }
  if (tone === "ring") {
    return (
      <span className="relative grid h-4 w-4 shrink-0 place-items-center">
        <span className="absolute inset-0 rounded-full border-2 border-white shadow-sm" style={{ background: color }} />
        <span className="absolute inset-[3px] rounded-full bg-white/40" />
      </span>
    );
  }
  return (
    <span
      className="grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 border-dashed bg-transparent"
      style={{ borderColor: color }}
    />
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#221c33" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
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

function visibleGroups(role, query) {
  const q = query.trim().toLowerCase();
  return GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.managerOnly && role === "developer") return false;
      if (!q) return true;
      return item.label.toLowerCase().includes(q) || item.value.includes(q.replace(/\s+/g, "_"));
    }),
  })).filter((group) => group.items.length > 0);
}

export function StatusDropdown({ value, onChange, role, disabled = false, className = "", size = "md" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuStyle, setMenuStyle] = useState(null);
  const ref = useRef(null);
  const menuRef = useRef(null);
  const inputRef = useRef(null);

  const allItems = useMemo(() => GROUPS.flatMap((g) => g.items), []);
  const selected = allItems.find((item) => item.value === value);
  const groups = useMemo(() => visibleGroups(role, query), [role, query]);

  function placeMenu() {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const width = Math.max(rect.width, 256);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(320, Math.max(160, openUp ? spaceAbove : spaceBelow));
    setMenuStyle({
      position: "fixed",
      left: Math.min(rect.left, window.innerWidth - width - 8),
      width,
      top: openUp ? undefined : rect.bottom + 8,
      bottom: openUp ? window.innerHeight - rect.top + 8 : undefined,
      maxHeight,
      zIndex: 80,
    });
  }

  useLayoutEffect(() => {
    if (!open) return undefined;
    placeMenu();
    function onReposition() {
      placeMenu();
    }
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  useEffect(() => {
    function onClickOutside(e) {
      const inTrigger = ref.current && ref.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inTrigger && !inMenu) setOpen(false);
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

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  function select(item) {
    if (disabled) return;
    onChange(item.value);
    setOpen(false);
  }

  const triggerHeight = size === "sm" ? "h-8 text-xs" : "h-10 text-sm";

  const menu =
    open && !disabled && menuStyle && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="flex flex-col overflow-hidden rounded-2xl border border-[#e7e2f3] bg-white shadow-xl"
            style={{ ...menuStyle, boxShadow: "0 12px 32px rgba(34,28,51,0.12)" }}
          >
            <div className="shrink-0 border-b border-[#f0ecf7] p-2">
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="h-9 w-full rounded-xl border border-[#d9d3f5] bg-white px-3 text-sm outline-none focus:border-[#6d5efc]"
              />
            </div>
            <div
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5"
              onWheel={(e) => e.stopPropagation()}
            >
              {groups.map((group, index) => (
                <div key={group.label} className={index > 0 ? "mt-1 border-t border-[#f0ecf7] pt-1" : ""}>
                  <p className="px-3 py-1.5 text-[11px] font-semibold text-slate-400">{group.label}</p>
                  <ul>
                    {group.items.map((item) => {
                      const isActive = item.value === value;
                      return (
                        <li key={item.value}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onClick={() => select(item)}
                            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition ${
                              isActive ? "bg-[#f1f0f4] font-semibold text-[#221c33]" : "text-[#221c33] hover:bg-[#f7f5ff]"
                            }`}
                          >
                            <StatusIcon tone={item.tone} color={item.color} />
                            <span className="flex-1 truncate tracking-wide">{item.label}</span>
                            {isActive ? <CheckIcon /> : <span className="h-4 w-4" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              {groups.length === 0 && <p className="px-3 py-4 text-center text-sm text-slate-400">No statuses found</p>}
            </div>
          </div>,
          document.body
        )
      : null;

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
        <span className="flex min-w-0 items-center gap-2">
          {selected ? <StatusIcon tone={selected.tone} color={selected.color} /> : null}
          <span className={`truncate ${selected ? "font-medium" : "text-slate-400"}`}>
            {selected ? selected.label : "Status"}
          </span>
        </span>
        <ChevronIcon open={open} />
      </button>
      {menu}
    </div>
  );
}

export function statusChoices(role) {
  return GROUPS.flatMap((g) => g.items).filter((item) => !(item.managerOnly && role === "developer"));
}
