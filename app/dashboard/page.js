"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "../../lib/api";
import { PRIORITY_LABEL, STATUS_LABEL, formatDay, label } from "../../lib/format";
import { AppShell, ViewTabs } from "../../components/Shell";
import { Icon } from "../../components/icons";
import { Avatar, Banner, Empty, Pill, Spinner } from "../../components/ui";
import { Donut, LineChart } from "../../components/charts";
import { useAuth } from "../../context/AuthContext";
import { useWorkspace } from "../../context/WorkspaceContext";

const glyphs = {
  tasks: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  completed: "M8.5 12.5 11 15l4.5-5.5M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  in_progress: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  overdue: "M12 8v4M12 16h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
};

function CheckPoint({ checked, enabled, onClick }) {
  return (
    <button
      type="button"
      aria-label={checked ? "Checked" : "Tick task"}
      disabled={!enabled}
      onClick={onClick}
      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
        checked ? "border-[#1a73e8] bg-[#1a73e8] text-white" : "border-[#c5c9d2] bg-white text-transparent"
      } ${enabled ? "cursor-pointer hover:border-[#1a73e8]" : "cursor-default"}`}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5 10 17.5 19 7" />
      </svg>
    </button>
  );
}

const cards = [
  { key: "tasks", label: "Total Tasks", tone: "text-emerald-600", icon: "bg-violet-50 text-violet-600", hint: (data) => `+${data.created_this_week} this week` },
  { key: "completed", label: "Completed", tone: "text-emerald-600", icon: "bg-emerald-50 text-emerald-600", hint: (data) => `+${data.completion_rate}%` },
  { key: "in_progress", label: "In Progress", tone: "text-emerald-600", icon: "bg-amber-50 text-amber-600", hint: (data) => `+${data.in_review} in review` },
  { key: "overdue", label: "Overdue", tone: "text-rose-500", icon: "bg-rose-50 text-rose-500", hint: () => "past due" },
];

function DashboardClient() {
  const { user, loading: authLoading } = useAuth();
  const { dashboardProjectId, selectDashboardProject, ready } = useWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const projectFromUrl = params.get("project") || "";
  // Dropdown / workspace selection is the source of truth; URL is a shareable mirror.
  const projectId = ready ? dashboardProjectId || "" : projectFromUrl || "";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState(false);
  const [loadingDash, setLoadingDash] = useState(true);
  const tookUrlOnce = useRef(false);

  useEffect(() => {
    if (!ready || tookUrlOnce.current) return;
    tookUrlOnce.current = true;
    if (projectFromUrl && !dashboardProjectId) selectDashboardProject(projectFromUrl);
  }, [ready, projectFromUrl, dashboardProjectId, selectDashboardProject]);

  useEffect(() => {
    if (!ready) return;
    const expected = dashboardProjectId ? `/dashboard?project=${encodeURIComponent(dashboardProjectId)}` : "/dashboard";
    const current = projectFromUrl ? `/dashboard?project=${encodeURIComponent(projectFromUrl)}` : "/dashboard";
    if (expected !== current) router.replace(expected);
  }, [ready, projectFromUrl, dashboardProjectId, router]);

  useEffect(() => {
    if (authLoading || !user || !ready) return undefined;
    let cancelled = false;
    setLoadingDash(true);
    setData(null);
    setError("");
    api
      .dashboard.get(projectId ? { project_id: projectId } : {})
      .then((next) => {
        if (!cancelled) {
          setData(next);
          setLoadingDash(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setData(null);
          setLoadingDash(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, ready, projectId]);

  function taskChecked(task) {
    if (user?.role === "developer") return task.status === "in_review" || task.status === "completed";
    return task.status === "completed";
  }

  function canTick(task) {
    if (user?.role === "developer") {
      const assigned = task.assignee_id === user.id || (task.assignee_ids || []).includes(user.id);
      return assigned && task.status !== "completed";
    }
    return true;
  }

  async function toggleComplete(task) {
    if (!canTick(task)) return;
    // Developers submit for review; admin/PM mark completed.
    let status;
    if (user?.role === "developer") {
      status = task.status === "in_review" ? "in_progress" : "in_review";
    } else {
      status = task.status === "completed" ? "in_progress" : "completed";
    }
    try {
      await api.tasks.update(task.id, { status });
      const next = await api.dashboard.get(projectId ? { project_id: projectId } : {});
      setData(next);
    } catch (err) {
      setError(err.message);
    }
  }

  function clearProjectFilter() {
    selectDashboardProject("");
    router.replace("/dashboard");
  }

  return (
    <AppShell>
      <ViewTabs />
      <Banner>{error}</Banner>
      {loadingDash || !data ? (
        <Spinner />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <h1 className="text-lg font-semibold text-[#221c33]">
                {data.project_name ? `${data.project_name} dashboard` : "All projects dashboard"}
              </h1>
              <p className="text-xs text-slate-400">
                {data.project_name
                  ? "Stats, charts, and recent tasks for this project only"
                  : "Combined stats across every project you can access"}
              </p>
            </div>
            {data.project_name && (
              <button type="button" onClick={clearProjectFilter} className="text-sm font-medium text-[#6d5efc]">
                Show all projects
              </button>
            )}
          </div>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <article key={card.key} className="rounded-3xl bg-white p-4">
                <div className="flex items-start justify-between">
                  <span className={`grid h-9 w-9 place-items-center rounded-xl ${card.icon}`}>
                    <Icon d={glyphs[card.key]} size={16} />
                  </span>
                  <span className={`text-xs font-medium ${card.tone}`}>{card.hint(data)}</span>
                </div>
                <p className="mt-4 text-3xl font-semibold tracking-tight">{data[card.key]}</p>
                <p className="text-sm text-slate-400">{card.label}</p>
              </article>
            ))}
          </section>
          {!hidden && (
            <section className="grid gap-3 xl:grid-cols-[1.7fr_0.9fr]">
              <article className="rounded-3xl bg-white p-5">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold">Task Progress</h2>
                    <p className="text-xs text-slate-400">Weekly activity overview</p>
                  </div>
                  <button type="button" className="text-xs text-slate-400" onClick={() => setHidden(true)}>
                    Hide
                  </button>
                </div>
                <LineChart labels={data.weekly.labels} created={data.weekly.created} completed={data.weekly.completed} />
              </article>
              <article className="rounded-3xl bg-white p-5">
                <h2 className="font-semibold">By Status</h2>
                <p className="mb-2 text-xs text-slate-400">Task distribution</p>
                <Donut byStatus={data.by_status} total={data.tasks} />
              </article>
            </section>
          )}
          <section className="grid gap-3 xl:grid-cols-[1.7fr_0.9fr]">
            <article className="rounded-3xl bg-white">
              <div className="flex items-center justify-between px-5 py-4">
                <div>
                  <h2 className="font-semibold">Recent Tasks</h2>
                  <p className="text-xs text-slate-400">Latest activity</p>
                </div>
                <Link
                  href={projectId ? `/tasks?project_id=${projectId}` : "/tasks"}
                  className="text-sm text-[#6d5efc]"
                >
                  View all
                </Link>
              </div>
              {data.recent_tasks.length === 0 ? (
                <Empty title="No tasks yet" text="Create a task to see it here." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="text-xs text-slate-400">
                      <tr>
                        <th className="px-5 py-2 font-medium">Task</th>
                        <th className="px-3 py-2 font-medium">Priority</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Due</th>
                        <th className="px-5 py-2 font-medium">Assignee</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent_tasks.map((task) => (
                        <tr key={task.id} className="border-t border-[#f3f0f8]">
                          <td className="px-5 py-3">
                            <span className="flex items-center gap-3">
                              <CheckPoint
                                checked={taskChecked(task)}
                                enabled={canTick(task)}
                                onClick={() => toggleComplete(task)}
                              />
                              <Link href={`/tasks/${task.id}`} className="font-medium hover:text-[#6d5efc]">
                                {task.title}
                              </Link>
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <Pill kind="priority" value={task.priority}>
                              {label(PRIORITY_LABEL, task.priority)}
                            </Pill>
                          </td>
                          <td className="px-3 py-3">
                            <Pill kind="status" value={task.status}>
                              {label(STATUS_LABEL, task.status)}
                            </Pill>
                          </td>
                          <td className={`px-3 py-3 ${task.overdue ? "text-rose-500" : "text-slate-500"}`}>
                            {formatDay(task.due_date)}
                          </td>
                          <td className="px-5 py-3">
                            <span className="inline-flex items-center gap-2">
                              <Avatar name={task.assignee_name} size={26} />
                              <span className="text-slate-500">{task.assignee_name}</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
            <article className="rounded-3xl bg-white p-5">
              <h2 className="font-semibold">Team Workload</h2>
              <p className="mb-4 text-xs text-slate-400">Active members - {data.workload.length} people</p>
              <div className="space-y-4">
                {data.workload.map((person) => {
                  const width = person.total ? Math.round((person.completed / person.total) * 100) : 0;
                  return (
                    <div key={person.id || person.name}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="inline-flex items-center gap-2">
                          <Avatar name={person.name} size={24} />
                          {person.name}
                        </span>
                        <span className="text-slate-400">
                          {person.completed}/{person.total}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#f1eef8]">
                        <div className="h-1.5 rounded-full bg-[#6d5efc]" style={{ width: `${width}%` }} />
                      </div>
                    </div>
                  );
                })}
                {data.workload.length === 0 && (
                  <Empty title="No assignments" text="Workload appears after tasks are assigned." />
                )}
              </div>
              <div className="mt-5 rounded-2xl bg-[#f6f3ff] p-4">
                <p className="text-sm font-semibold">Current cycle</p>
                <p className="mt-1 text-xs text-slate-500">
                  {data.completed}/{data.tasks} tasks done
                </p>
                <div className="mt-3 h-2 rounded-full bg-white">
                  <div className="h-2 rounded-full bg-[#6d5efc]" style={{ width: `${data.completion_rate}%` }} />
                </div>
              </div>
            </article>
          </section>
        </div>
      )}
    </AppShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <DashboardClient />
    </Suspense>
  );
}
