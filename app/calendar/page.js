"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { AppShell, ViewTabs } from "../../components/Shell";
import { Banner, Spinner } from "../../components/ui";

export default function CalendarPage() {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [tasks, setTasks] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.tasks({ limit: 50, sort: "due_date", order: "asc" }).then((page) => setTasks(page.items || [])).catch((err) => setError(err.message));
  }, []);
    api.tasks.list({ limit: 50, sort: "due_date", order: "asc" }).then((page) => setTasks(page.items || [])).catch((err) => setError(err.message));
  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const items = [];
    for (let i = 0; i < first; i += 1) items.push(null);
    for (let day = 1; day <= days; day += 1) items.push(new Date(year, month, day));
    return items;
  }, [cursor]);

  function keyFor(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  const title = cursor.toLocaleString(undefined, { month: "long", year: "numeric" });

  return (
    <AppShell>
      <ViewTabs />
      <Banner>{error}</Banner>
      <section className="rounded-3xl bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-lg font-semibold">{title}</h1>
          <div className="flex gap-2">
            <button type="button" className="rounded-xl border border-[#e7e2f3] px-3 py-1 text-sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>Prev</button>
            <button type="button" className="rounded-xl border border-[#e7e2f3] px-3 py-1 text-sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>Next</button>
          </div>
        </div>
        {!tasks ? <Spinner /> : (
          <>
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day} className="py-2">{day}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((date, index) => {
                const due = date ? tasks.filter((task) => task.due_date === keyFor(date)) : [];
                return (
                  <div key={date ? keyFor(date) : `empty-${index}`} className="min-h-[88px] rounded-xl bg-[#faf9fd] p-1">
                    {date && <p className="px-1 text-xs text-slate-400">{date.getDate()}</p>}
                    {due.slice(0, 2).map((task) => (
                      <Link key={task.id} href={`/tasks/${task.id}`} className={`mt-1 block truncate rounded-lg px-1 py-0.5 text-[11px] ${task.overdue ? "bg-rose-50 text-rose-600" : "bg-[#efeaff] text-[#5b4cf0]"}`}>
                        {task.title}
                      </Link>
                    ))}
                    {due.length > 2 && <p className="px-1 text-[11px] text-slate-400">+{due.length - 2}</p>}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
}
