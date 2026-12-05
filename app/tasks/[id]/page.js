"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { PRIORITY_LABEL, formatDay, formatWhen, label } from "../../../lib/format";
import { useAuth } from "../../../context/AuthContext";
import { AppShell } from "../../../components/Shell";
import { Avatar, Banner, Pill, Spinner, dateFieldClass } from "../../../components/ui";
import { Dropdown } from "../../../components/Dropdown";
import { StatusDropdown } from "../../../components/StatusDropdown";
import { AssigneePicker } from "../../../components/AssigneePicker";
import { MentionInput, renderMentions } from "../../../components/MentionInput";
import { TaskChecklist, proseWithoutChecklist } from "../../../components/TaskChecklist";

function MetaRow({ labelText, children }) {
  return (
    <div className="grid grid-cols-[120px_1fr] items-center gap-3 py-2">
      <span className="text-sm text-slate-400">{labelText}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** IDs a role may assign on this project (PM → developers only; admin → PM + developers). */
function allowedAssigneeIds(project, role) {
  if (!project) return [];
  const developerIds = project.developer_ids || (project.developers || []).map((person) => person.id);
  if (role === "admin") {
    return [...(project.manager_id ? [project.manager_id] : []), ...developerIds];
  }
  return developerIds;
}

function assigneeOptions(project, role) {
  if (!project) return [];
  const developers = project.developers || [];
  if (role === "admin" && project.manager_id) {
    return [{ id: project.manager_id, name: `${project.manager_name || "Project Manager"} (PM)` }, ...developers];
  }
  return developers;
}

function sanitizeAssigneeIds(ids, project, role) {
  const allowed = new Set(allowedAssigneeIds(project, role));
  return (ids || []).filter((id) => allowed.has(id));
}

export default function TaskDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feed, setFeed] = useState("comments");

  function load() {
    Promise.all([api.tasks.get(id), api.comments.list(id), api.activity.list(id)])
      .then(async ([nextTask, nextComments, nextActivity]) => {
        setTask(nextTask);
        setComments(nextComments);
        setActivity(nextActivity);
        const nextProject = nextTask.project_id ? await api.projects.get(nextTask.project_id) : null;
        if (nextProject) setProject(nextProject);
        const rawIds = nextTask.assignee_ids?.length
          ? nextTask.assignee_ids
          : nextTask.assignee_id
            ? [nextTask.assignee_id]
            : [];
        // Drop hidden IDs (e.g. admin→PM assignee) so PM save does not keep self-assign.
        setForm({
          title: nextTask.title,
          description: nextTask.description,
          priority: nextTask.priority,
          status: nextTask.status,
          assignee_ids: sanitizeAssigneeIds(rawIds, nextProject, user?.role),
          start_date: nextTask.start_date || "",
          due_date: nextTask.due_date || "",
        });
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    if (authLoading || !user || !id) return;
    load();
  }, [authLoading, user, id]);

  const manager = user && user.role !== "developer";

  async function save(event) {
    event?.preventDefault?.();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const assignee_ids = sanitizeAssigneeIds(form.assignee_ids, project, user?.role);
      const payload = manager
        ? {
            ...form,
            assignee_id: assignee_ids[0] || "",
            assignee_ids,
          }
        : { status: form.status };
      if (manager && !assignee_ids.length) {
        setError(
          user?.role === "admin"
            ? "Choose the project manager or a developer on this project"
            : "Assign the task to a developer on this project",
        );
        setSaving(false);
        return;
      }
      const updated = await api.tasks.save(id, payload);
      setTask(updated);
      setForm((current) => ({
        ...current,
        title: updated.title,
        description: updated.description,
        priority: updated.priority,
        status: updated.status,
        assignee_ids: sanitizeAssigneeIds(
          updated.assignee_ids?.length
            ? updated.assignee_ids
            : updated.assignee_id
              ? [updated.assignee_id]
              : [],
          project,
          user?.role,
        ),
        start_date: updated.start_date || "",
        due_date: updated.due_date || "",
      }));
      setNotice("Saved");
      setActivity(await api.activity.list(id));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(status) {
    setForm((current) => ({ ...current, status }));
    if (!manager) {
      setError("");
      try {
        const updated = await api.tasks.update(id, { status });
        setTask(updated);
        setNotice("Status updated");
        setActivity(await api.activity.list(id));
      } catch (err) {
        setError(err.message);
        setForm((current) => ({ ...current, status: task.status }));
      }
    }
  }

  async function addComment(event) {
    event.preventDefault();
    if (!comment.trim()) return;
    try {
      await api.comments.create({ task_id: id, content: comment.trim() });
      setComment("");
      setComments(await api.comments.list(id));
      setFeed("comments");
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this task?")) return;
    try {
      await api.tasks.delete(id);
      router.push("/tasks");
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleChecklistItem(item) {
    setError("");
    const previous = task.checklist || [];
    setTask((current) => ({
      ...current,
      checklist: (current.checklist || []).map((row) => (row.id === item.id ? { ...row, done: !row.done } : row)),
    }));
    try {
      const updated = await api.tasks.updateChecklist(id, item.id, !item.done);
      setTask(updated);
      setActivity(await api.activity.list(id));
    } catch (err) {
      setTask((current) => ({ ...current, checklist: previous }));
      setError(err.message);
    }
  }

  return (
    <AppShell>
      <Banner>{error}</Banner>
      <Banner tone="ok">{notice}</Banner>
      {error && !task ? (
        <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-sm">
          <p className="text-sm text-slate-500">Could not load this task.</p>
          <button type="button" onClick={() => { setError(""); load(); }} className="mt-4 rounded-xl bg-[#6d5efc] px-4 py-2 text-sm font-medium text-white">
            Retry
          </button>
        </div>
      ) : !task || !form ? (
        <Spinner />
      ) : (
        <div className="flex h-[calc(100vh-6.5rem)] min-h-[520px] flex-col overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-[#f0ecf7] px-5 py-3">
            <div className="flex min-w-0 items-center gap-2 text-sm text-slate-400">
              <Link href="/tasks" className="hover:text-[#6d5efc]">
                Tasks
              </Link>
              <span>/</span>
              <Link href={task.project_id ? `/projects/${task.project_id}` : "/projects"} className="truncate hover:text-[#6d5efc]">
                {task.project_name || "Project"}
              </Link>
              <span>/</span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#f4f1fb] px-2 py-0.5 text-xs font-medium text-[#5b4cf0]">
                Task
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {manager && (
                <button type="button" onClick={remove} className="rounded-xl px-3 py-1.5 text-sm text-rose-500 hover:bg-rose-50">
                  Delete
                </button>
              )}
              {manager && (
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="rounded-xl bg-[#6d5efc] px-4 py-1.5 text-sm font-medium text-white disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              )}
            </div>
          </div>

          <div className="grid min-h-0 flex-1 lg:grid-cols-[1.55fr_0.9fr]">
            <section className="min-h-0 overflow-y-auto border-r border-[#f0ecf7] px-5 py-5 sm:px-7">
              {manager ? (
                <input
                  className="w-full border-0 bg-transparent text-2xl font-semibold text-[#221c33] outline-none placeholder:text-slate-300 sm:text-3xl"
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder="Task title"
                />
              ) : (
                <h1 className="text-2xl font-semibold text-[#221c33] sm:text-3xl">{task.title}</h1>
              )}

              <div className="mt-6 max-w-xl">
                <MetaRow labelText="Status">
                  <div className="max-w-[220px]">
                    <StatusDropdown value={form.status} onChange={changeStatus} role={user?.role} size="sm" />
                  </div>
                </MetaRow>
                <MetaRow labelText="Assignees">
                  {manager ? (
                    <div className="max-w-[320px]">
                      <AssigneePicker
                        people={assigneeOptions(project, user?.role)}
                        value={form.assignee_ids}
                        onChange={(ids) =>
                          setForm({
                            ...form,
                            assignee_ids: sanitizeAssigneeIds(ids, project, user?.role),
                          })
                        }
                      />
                      {user?.role === "manager" && !(project?.developers || []).length && (
                        <p className="mt-1 text-xs text-amber-600">
                          Add developers to this project first (edit the project), then assign them here.
                        </p>
                      )}
                    </div>
                  ) : (
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#221c33]">
                      {(task.assignees?.length ? task.assignees : task.assignee_name ? [{ id: task.assignee_id, name: task.assignee_name }] : []).map((person) => (
                        <span key={person.id || person.name} className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f1fb] py-0.5 pl-0.5 pr-2">
                          <Avatar name={person.name} size={24} />
                          {person.name}
                        </span>
                      ))}
                      {!task.assignees?.length && !task.assignee_name && "Unassigned"}
                    </span>
                  )}
                </MetaRow>
                <MetaRow labelText="Dates">
                  {manager ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        className={`${dateFieldClass} h-9 max-w-[168px]`}
                        type="date"
                        value={form.start_date}
                        onChange={(event) => setForm({ ...form, start_date: event.target.value })}
                      />
                      <span className="text-slate-300">→</span>
                      <input
                        className={`${dateFieldClass} h-9 max-w-[168px]`}
                        type="date"
                        value={form.due_date}
                        onChange={(event) => setForm({ ...form, due_date: event.target.value })}
                      />
                    </div>
                  ) : (
                    <span className={`text-sm ${task.overdue ? "font-medium text-rose-500" : "text-[#221c33]"}`}>
                      {formatDay(task.start_date)} → {formatDay(task.due_date)}
                      {task.overdue ? " · Overdue" : ""}
                    </span>
                  )}
                </MetaRow>
                <MetaRow labelText="Priority">
                  {manager ? (
                    <div className="max-w-[180px]">
                      <Dropdown
                        size="sm"
                        value={form.priority}
                        onChange={(v) => setForm({ ...form, priority: v })}
                        options={Object.entries(PRIORITY_LABEL).map(([k, n]) => ({ value: k, label: n }))}
                      />
                    </div>
                  ) : (
                    <Pill kind="priority" value={task.priority}>
                      {label(PRIORITY_LABEL, task.priority)}
                    </Pill>
                  )}
                </MetaRow>
                <MetaRow labelText="Project">
                  <span className="text-sm font-medium text-[#221c33]">{task.project_name}</span>
                </MetaRow>
              </div>

              <div className="mt-8">
                <h2 className="mb-2 text-sm font-semibold text-slate-400">Description</h2>
                {manager ? (
                  <>
                    <textarea
                      className="min-h-[140px] w-full resize-y rounded-2xl border border-[#efeaf8] bg-[#faf9fd] px-4 py-3 text-sm leading-relaxed text-[#221c33] outline-none focus:border-[#6d5efc] focus:ring-2 focus:ring-[#6d5efc]/10"
                      value={form.description}
                      onChange={(event) => setForm({ ...form, description: event.target.value })}
                      placeholder={"Add a description...\n1. First checklist item\n2. Second item"}
                    />
                    <p className="mt-1.5 text-xs text-slate-400">Lines starting with 1. 2. 3. become a checklist after save.</p>
                  </>
                ) : (
                  (() => {
                    const prose = proseWithoutChecklist(task.description || "");
                    const hasChecklist = Boolean(task.checklist?.length);
                    if (!prose && !hasChecklist) {
                      return (
                        <div className="rounded-2xl border border-[#efeaf8] bg-[#faf9fd] px-4 py-3 text-sm leading-relaxed text-slate-700">
                          No description
                        </div>
                      );
                    }
                    return (
                      <div>
                        {prose ? (
                          <div className="rounded-2xl border border-[#efeaf8] bg-[#faf9fd] px-4 py-3 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                            {prose}
                          </div>
                        ) : null}
                        <TaskChecklist items={task.checklist || []} onToggle={toggleChecklistItem} />
                      </div>
                    );
                  })()
                )}
                {manager && Boolean(task.checklist?.length) && (
                  <TaskChecklist items={task.checklist || []} onToggle={toggleChecklistItem} />
                )}
              </div>
            </section>

            <aside className="flex min-h-0 flex-col bg-[#fcfbfe]">
              <div className="flex items-center gap-1 border-b border-[#f0ecf7] px-4 py-3">
                <button
                  type="button"
                  onClick={() => setFeed("comments")}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    feed === "comments" ? "bg-white text-[#5b4cf0] shadow-sm" : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  Comments
                </button>
                <button
                  type="button"
                  onClick={() => setFeed("activity")}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                    feed === "activity" ? "bg-white text-[#5b4cf0] shadow-sm" : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  Activity
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {feed === "comments" ? (
                  <>
                    {comments.map((item) => {
                      const mine = item.user_id === user?.id;
                      return (
                        <article key={item.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[92%] rounded-2xl px-3.5 py-3 ${
                              mine ? "rounded-br-md bg-[#efe9ff]" : "rounded-bl-md bg-white shadow-sm ring-1 ring-[#efeaf8]"
                            }`}
                          >
                            <div className={`flex items-center gap-2 text-sm ${mine ? "flex-row-reverse" : ""}`}>
                              <Avatar name={item.author_name} size={26} />
                              <span className="font-semibold text-[#221c33]">{item.author_name}</span>
                              <span className="text-[11px] text-slate-400">{formatWhen(item.created_at)}</span>
                            </div>
                            <p className="mt-2 text-sm leading-relaxed text-slate-700">{renderMentions(item.content)}</p>
                          </div>
                        </article>
                      );
                    })}
                    {comments.length === 0 && (
                      <p className="py-10 text-center text-sm text-slate-400">No comments yet. Type @ to mention someone.</p>
                    )}
                  </>
                ) : (
                  <ol className="space-y-4">
                    {activity.map((item) => (
                      <li key={item.id} className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#efeaf8]">
                        <div className="flex items-center gap-2">
                          <Avatar name={item.actor_name || "Someone"} size={24} />
                          <p className="text-sm font-medium text-[#221c33]">{item.actor_name || "Someone"}</p>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
                        <p className="mt-1 text-[11px] text-slate-400">{formatWhen(item.created_at)}</p>
                      </li>
                    ))}
                    {activity.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No history yet.</p>}
                  </ol>
                )}
              </div>

              <form onSubmit={addComment} className="border-t border-[#f0ecf7] bg-white p-3">
                <p className="mb-2 text-xs font-medium text-slate-400">Write a comment</p>
                <div className="flex h-10 items-stretch gap-2">
                  <MentionInput value={comment} onChange={setComment} taskId={id} placeholder="Write a comment... use @ to mention" />
                  <button
                    type="submit"
                    className="box-border inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-[#6d5efc] bg-[#6d5efc] px-5 text-sm font-medium leading-none text-white"
                  >
                    Send
                  </button>
                </div>
              </form>
            </aside>
          </div>
        </div>
      )}
    </AppShell>
  );
}
