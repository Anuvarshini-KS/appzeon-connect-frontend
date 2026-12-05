export const STATUS_LABEL = {
  pending: "To Do",
  to_be_discussed: "To Be Discussed",
  on_hold: "On Hold",
  in_progress: "In Progress",
  in_review: "In Review",
  completed: "Completed",
};

export const PRIORITY_LABEL = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const ROLE_LABEL = {
  admin: "Admin",
  manager: "Project Manager",
  developer: "Developer",
};

/** Roles admin can assign on Team (Admin itself is fixed / seeded). */
export const ASSIGNABLE_ROLES = {
  manager: "Project Manager",
  developer: "Developer",
};

export const PROJECT_LABEL = {
  planning: "Planning",
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
};

export function label(map, value) {
  return map[value] || value || "";
}

export function formatDay(value) {
  if (!value) return "-";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const index = Number(month) - 1;
  if (!year || !day || index < 0 || index > 11) return value;
  return `${months[index]} ${Number(day)}`;
}

export function formatWhen(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return formatDay(value);
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function initials(name) {
  return (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

const COLORS = ["#7c6bf2", "#22c55e", "#f59e0b", "#3b82f6", "#ef4444", "#14b8a6"];

export function colorFor(name) {
  const text = name || "A";
  const index = text.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return COLORS[index % COLORS.length];
}

export function todayInput() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function shiftInput(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
