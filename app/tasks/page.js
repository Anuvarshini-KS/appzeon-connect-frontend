"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "../../lib/api";
import { PRIORITY_LABEL, STATUS_LABEL, formatDay, label } from "../../lib/format";
import { AppShell, ViewTabs } from "../../components/Shell";
import { Avatar, Banner, Empty, Pagination, Pill, Spinner, fieldClass } from "../../components/ui";
import { Dropdown } from "../../components/Dropdown";
import { StatusDropdown } from "../../components/StatusDropdown";
import { TaskModal } from "../../components/forms";
import { useAuth } from "../../context/AuthContext";

function TasksClient() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [projects, setProjects] = useState([]);
  const [filters, setFilters] = useState({
    search: params.get("search") || "",
    status: params.get("status") || "",
    priority: "",
    project_id: params.get("project_id") || "",
    overdue: params.get("overdue") === "1",
    mine: params.get("mine") === "1",
    sort: "due_date",
    order: "asc",
    page: 1,
  });
  const board = params.get("view") === "board";
  const create = params.get("create") === "1";

  useEffect(() => {
    if (authLoading || !user) return;
    api.projects.list({ limit: 50 }).then((page) => setProjects(page.items || [])).catch(() => {});
  }, [authLoading, user]);

  useEffect(() => {
    setFilters((current) => ({
      ...current,
      search: params.get("search") || "",
      status: params.get("status") || "",
      project_id: params.get("project_id") || "",
      overdue: params.get("overdue") === "1",
      mine: params.get("mine") === "1",
      page: 1,
    }));
  }, [params]);

  useEffect(() => {
    const query = {
      search: filters.search,
      status: filters.status,
      priority: filters.priority,
      project_id: filters.project_id,
      overdue: filters.overdue || undefined,
      mine: filters.mine || undefined,
      sort: filters.sort,
      order: filters.order,
      page: filters.page,
      limit: board ? 50 : 8,
    };
    if (authLoading || !user) return undefined;
    const handle = setTimeout(() => {
      api.tasks.list(query).then(setData).catch((err) => setError(err.message));
    }, 250);
    return () => clearTimeout(handle);
  }, [filters, board, authLoading, user]);

  function setFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value, page: key === "page" ? value : 1 }));
  }

  async function move(task, status) {
    try {
      await api.tasks.update(task.id, { status });
      setFilters((current) => ({ ...current }));
    } catch (err) {
      setError(err.message);
    }
  }

  const columns = ["pending", "to_be_discussed", "on_hold", "in_progress", "in_review", "completed"];

  return (
    <AppShell>
      <ViewTabs />
      <Banner>{error}</Banner>
      <div className="mb-3 grid gap-2 rounded-3xl bg-white p-3 md:grid-cols-6">
        <input className={fieldClass} placeholder="Search title" value={filters.search} onChange={(event) => setFilter("search", event.target.value)} />
        <Dropdown
          value={filters.status || ""}
          onChange={(v) => setFilter("status", v)}
          placeholder="All statuses"
          options={[{ value: "", label: "All statuses" }, ...Object.entries(STATUS_LABEL).map(([k, n]) => ({ value: k, label: n }))]}
        />
        <Dropdown
          value={filters.priority || ""}
          onChange={(v) => setFilter("priority", v)}
          placeholder="All priorities"
          options={[{ value: "", label: "All priorities" }, ...Object.entries(PRIORITY_LABEL).map(([k, n]) => ({ value: k, label: n }))]}
        />
        <Dropdown
          value={filters.project_id || ""}
          onChange={(v) => setFilter("project_id", v)}
          placeholder="All projects"
          options={[{ value: "", label: "All projects" }, ...projects.map((p) => ({ value: p.id, label: p.name }))]}
        />
        <Dropdown
          value={`${filters.sort}:${filters.order}`}
          onChange={(v) => {
            const [sort, order] = v.split(":");
            setFilters((current) => ({ ...current, sort, order, page: 1 }));
          }}
          options={[
            { value: "due_date:asc", label: "Due date, soonest" },
            { value: "due_date:desc", label: "Due date, latest" },
            { value: "updated_at:desc", label: "Recently updated" },
          ]}
        />
        <label className="flex items-center gap-2 px-2 text-sm text-slate-600">
          <input type="checkbox" checked={filters.overdue} onChange={(event) => setFilter("overdue", event.target.checked)} />
          Overdue
        </label>
      </div>
      {!data ? <Spinner /> : board ? (
        <div className={`grid gap-3 md:grid-cols-2 ${columns.length > 4 ? "xl:grid-cols-3 2xl:grid-cols-6" : "xl:grid-cols-4"}`}>
          {columns.map((status) => {
            const items = data.items.filter((task) => task.status === status);
            return (
              <section key={status} className="rounded-3xl bg-white p-3">
                <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-semibold">
                  {label(STATUS_LABEL, status)}
                  <span className="text-slate-400">{items.length}</span>
                </h2>
                <div className="space-y-2">
                  {items.map((task) => (
                    <article key={task.id} className="rounded-2xl border border-[#f0ecf7] p-3">
                      <Link href={`/tasks/${task.id}`} className="font-medium hover:text-[#6d5efc]">{task.title}</Link>
                      <p className="mt-1 text-xs text-slate-400">{task.project_name}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <Pill kind="priority" value={task.priority}>{label(PRIORITY_LABEL, task.priority)}</Pill>
                        <Avatar name={task.assignee_name} size={24} />
                      </div>
                      <p className={`mt-2 text-xs ${task.overdue ? "text-rose-500" : "text-slate-400"}`}>{formatDay(task.due_date)}</p>
                      {user && (
                        <div className="mt-2">
                          <StatusDropdown size="sm" value={task.status} onChange={(v) => move(task, v)} role={user.role} />
                        </div>
                      )}
                    </article>
                  ))}
                  {items.length === 0 && <p className="px-1 py-6 text-center text-sm text-slate-400">Empty</p>}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="rounded-3xl bg-white">
          {data.items.length === 0 ? <Empty title="No matching tasks" text="Adjust the filters or create a task." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">Task</th>
                    <th className="px-3 py-3 font-medium">Project</th>
                    <th className="px-3 py-3 font-medium">Priority</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Due</th>
                    <th className="px-5 py-3 font-medium">Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((task) => (
                    <tr key={task.id} className="border-t border-[#f3f0f8]">
                      <td className="px-5 py-3 font-medium"><Link href={`/tasks/${task.id}`} className="hover:text-[#6d5efc]">{task.title}</Link></td>
                      <td className="px-3 py-3 text-slate-500">{task.project_name}</td>
                      <td className="px-3 py-3"><Pill kind="priority" value={task.priority}>{label(PRIORITY_LABEL, task.priority)}</Pill></td>
                      <td className="px-3 py-3"><Pill kind="status" value={task.status}>{label(STATUS_LABEL, task.status)}</Pill></td>
                      <td className={`px-3 py-3 ${task.overdue ? "font-medium text-rose-500" : "text-slate-500"}`}>{formatDay(task.due_date)}</td>
                      <td className="px-5 py-3">
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          {(task.assignees?.length ? task.assignees : task.assignee_name ? [{ name: task.assignee_name }] : []).map((person, index) => (
                            <span key={person.id || person.name || index} className="inline-flex items-center gap-1">
                              <Avatar name={person.name} size={24} />
                              <span className="text-slate-600">{person.name}</span>
                            </span>
                          ))}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={data.page} pages={data.pages} onPage={(page) => setFilter("page", page)} />
        </section>
      )}
      {create && user?.role !== "developer" && (
        <TaskModal onClose={() => router.replace("/tasks")} onSaved={() => { setFilters((current) => ({ ...current, page: 1, reload: Date.now() })); router.replace("/tasks"); }} />
      )}
    </AppShell>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <TasksClient />
    </Suspense>
  );
}
