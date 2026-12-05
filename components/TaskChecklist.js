"use client";

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
      <path d="M3.5 8.2 6.4 11l6-6.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function proseWithoutChecklist(description = "") {
  return description
    .split("\n")
    .filter((line) => {
      if (!line.trim()) return true;
      if (/^\s*\d+[.)]\s/.test(line)) return false;
      if (/^\s{2,}(?:[-*•]\s*)?/.test(line) && line.trim()) return false;
      return true;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function TaskChecklist({ items = [], onToggle, disabled = false }) {
  if (!items.length) return null;
  const doneCount = items.filter((item) => item.done).length;

  return (
    <div className="mt-3">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold uppercase tracking-wide">Checklist</span>
        <span>
          {doneCount}/{items.length}
        </span>
      </div>
      <ul className="overflow-hidden rounded-2xl border border-[#efeaf8] bg-white">
        {items.map((item, index) => {
          const nested = (item.level || 0) > 0;
          return (
            <li
              key={item.id}
              className={`border-[#f3eff9] ${index > 0 ? "border-t" : ""} ${nested ? "bg-[#fcfbfe]" : ""}`}
            >
              <button
                type="button"
                disabled={disabled}
                onClick={() => onToggle?.(item)}
                className={`flex w-full items-start gap-3 px-3 py-3 text-left transition hover:bg-[#faf8ff] disabled:cursor-default disabled:hover:bg-transparent ${
                  nested ? "pl-10" : ""
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    item.done ? "border-[#6d5efc] bg-[#6d5efc]" : "border-[#cfc8e0] bg-white"
                  }`}
                >
                  {item.done ? <CheckIcon /> : null}
                </span>
                <span
                  className={`text-sm leading-relaxed ${
                    item.done ? "text-slate-400 line-through" : "text-[#221c33]"
                  }`}
                >
                  {item.text}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
