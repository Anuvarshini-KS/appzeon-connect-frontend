export function Avatar({ name, size = 28 }) {
  const text = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const colors = ["#7c6bf2", "#22c55e", "#f59e0b", "#3b82f6", "#ef4444", "#14b8a6", "#a855f7"];
  const color = colors[(name || "A").split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % colors.length];
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: color, fontSize: size < 32 ? 11 : 13 }}
      title={name}
    >
      {text}
    </span>
  );
}

const priorityClass = {
  low: "bg-emerald-50 text-emerald-600",
  medium: "bg-violet-50 text-violet-600",
  high: "bg-amber-50 text-amber-600",
  critical: "bg-rose-50 text-rose-600",
};

const statusClass = {
  pending: "bg-slate-100 text-slate-500",
  to_be_discussed: "bg-amber-50 text-amber-700",
  on_hold: "bg-rose-50 text-rose-600",
  in_progress: "bg-blue-50 text-blue-600",
  in_review: "bg-violet-50 text-violet-600",
  completed: "bg-emerald-50 text-emerald-600",
};

export function Pill({ kind, value, children }) {
  const map = kind === "priority" ? priorityClass : statusClass;
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${map[value] || "bg-slate-100 text-slate-600"}`}>{children}</span>;
}

export function Banner({ children, tone = "error" }) {
  if (!children) return null;
  const toneClass = tone === "error" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700";
  return <p className={`rounded-xl px-3 py-2 text-sm ${toneClass}`}>{children}</p>;
}

export function Spinner({ label = "Loading..." }) {
  return (
    <div className="grid min-h-[240px] place-items-center text-sm text-slate-500">
      <span className="inline-flex items-center gap-2">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#d9d3f5] border-t-[#6d5efc]" />
        {label}
      </span>
    </div>
  );
}

export function Empty({ title, text }) {
  return (
    <div className="grid min-h-[180px] place-items-center px-6 text-center">
      <div>
        <p className="font-medium text-slate-700">{title}</p>
        <p className="mt-1 text-sm text-slate-500">{text}</p>
      </div>
    </div>
  );
}

export function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/30 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-2xl bg-white p-6 shadow-xl [scrollbar-gutter:stable]" onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const fieldClass = "h-10 w-full rounded-xl border border-[#e7e2f3] bg-white px-3 text-sm text-[#221c33] outline-none focus:border-[#6d5efc] focus:ring-2 focus:ring-[#6d5efc]/10";
export const dateFieldClass = `${fieldClass} date-field`;
export const selectClass = fieldClass;

export function Pagination({ page, pages, onPage }) {
  if (!pages || pages < 2) return null;
  return (
    <div className="flex items-center justify-end gap-2 px-4 py-3 text-sm">
      <button type="button" className="rounded-lg border border-[#e7e2f3] px-3 py-1 disabled:opacity-40" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <span className="text-slate-500">
        {page} / {pages}
      </span>
      <button type="button" className="rounded-lg border border-[#e7e2f3] px-3 py-1 disabled:opacity-40" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </div>
  );
}
