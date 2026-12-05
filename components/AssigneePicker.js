"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "./ui";

export function AssigneePicker({ people = [], value = [], onChange, disabled = false, className = "" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const allowed = new Set(people.map((person) => person.id));
  const selected = people.filter((person) => value.includes(person.id));

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Drop IDs that are not in the selectable list (e.g. prior PM self-assign left in the form).
  useEffect(() => {
    if (!onChange || !value?.length) return;
    const next = value.filter((id) => allowed.has(id));
    if (next.length !== value.length) onChange(next);
  }, [people, value, onChange]);

  function toggle(id) {
    if (disabled) return;
    if (value.includes(id)) onChange(value.filter((item) => item !== id));
    else onChange([...value, id]);
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`flex min-h-9 w-full items-center gap-2 rounded-xl border border-[#e7e2f3] bg-white px-3 py-1.5 text-left text-sm outline-none transition hover:border-[#d9d3f5] focus:border-[#6d5efc] focus:ring-2 focus:ring-[#6d5efc]/10 disabled:opacity-50 ${open ? "border-[#6d5efc] ring-2 ring-[#6d5efc]/10" : ""}`}
      >
        {selected.length === 0 ? (
          <span className="text-slate-400">Select assignees</span>
        ) : (
          <span className="flex flex-wrap items-center gap-1.5">
            {selected.map((person) => (
              <span key={person.id} className="inline-flex items-center gap-1 rounded-full bg-[#f4f1fb] py-0.5 pl-0.5 pr-2 text-xs font-medium text-[#221c33]">
                <Avatar name={person.name} size={18} />
                {person.name}
              </span>
            ))}
          </span>
        )}
      </button>
      {open && !disabled && (
        <div className="absolute left-0 z-40 mt-2 w-full min-w-[240px] overflow-hidden rounded-2xl border border-[#e7e2f3] bg-white p-1.5 shadow-xl">
          <ul className="max-h-56 overflow-auto">
            {people.map((person) => {
              const checked = value.includes(person.id);
              return (
                <li key={person.id}>
                  <label className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm ${checked ? "bg-[#f4f1fb]" : "hover:bg-[#f7f5ff]"}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(person.id)}
                      className="h-4 w-4 rounded border-[#d9d3f5] text-[#6d5efc] accent-[#6d5efc]"
                    />
                    <Avatar name={person.name} size={24} />
                    <span className="font-medium text-[#221c33]">{person.name}</span>
                  </label>
                </li>
              );
            })}
            {people.length === 0 && <li className="px-3 py-2 text-sm text-slate-400">No developers on this project</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
