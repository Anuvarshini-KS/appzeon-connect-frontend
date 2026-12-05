"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { PRIORITY_LABEL, PROJECT_LABEL, STATUS_LABEL, formatDay, label } from "../../../lib/format";
import { useAuth } from "../../../context/AuthContext";
import { AppShell } from "../../../components/Shell";
import { Avatar, Banner, Empty, Pill, Spinner } from "../../../components/ui";
import { ProjectModal } from "../../../components/forms";

export default function ProjectDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  function load() {
    Promise.all([api.projects.get(id), api.tasks.list({ project_id: id, limit: 50, sort: "due_date", order: "asc" })])
      .then(([nextProject, page]) => {
        setProject(nextProject);
        setTasks(page.items || []);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    if (authLoading || !user || !id) return;
    load();
  }, [authLoading, user, id]);

  async function remove() {
    if (!window.confirm("Delete this project and its tasks?")) return;
    try {
      await api.projects.delete(id);
      router.push("/projects");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AppShell>
      <Link href="/projects" className="mb-3 inline-block text-sm text-[#6d5efc]">All projects</Link>
      <Banner>{error}</Banner>
      {!project ? <Spinner /> : (
        <div className="space-y-4">
          <section className="rounded-3xl bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold">{project.name}</h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-600">{project.description || "No description"}</p>
              </div>
              <span className="rounded-full bg-[#f4f1fb] px-3 py-1 text-sm text-[#5b4cf0]">{label(PROJECT_LABEL, project.status)}</span>
            </div>
            <p className="mt-4 text-sm text-slate-500">
              Manager {project.manager_name} · {formatDay(project.start_date)} to {formatDay(project.end_date)} · {project.completed_count}/{project.task_count} complete
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {project.developers.map((person) => (
                <span key={person.id} className="inline-flex items-center gap-2 rounded-full bg-[#f7f5fb] px-2 py-1 text-sm">
                  <Avatar name={person.name} size={22} /> {person.name}
                </span>
              ))}
            </div>
            {user?.role === "admin" && (
              <div className="mt-4 flex gap-2">
                <button type="button" className="h-10 rounded-xl bg-[#6d5efc] px-4 text-sm text-white" onClick={() => setEditing(true)}>Edit</button>
                <button type="button" className="h-10 rounded-xl border border-rose-200 px-4 text-sm text-rose-600" onClick={remove}>Delete</button>
              </div>
            )}
          </section>
          <section className="rounded-3xl bg-white">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="font-semibold">Tasks</h2>
              <Link href={`/tasks?project_id=${project.id}`} className="text-sm text-[#6d5efc]">Open in list</Link>
            </div>
            {tasks.length === 0 ? <Empty title="No tasks" text="Tasks for this project will appear here." /> : (
              <div className="divide-y divide-[#f3f0f8]">
                {tasks.map((task) => (
                  <Link key={task.id} href={`/tasks/${task.id}`} className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-[#fbfaff]">
                    <span className="font-medium">{task.title}</span>
                    <span className="flex items-center gap-2">
                      <Pill kind="priority" value={task.priority}>{label(PRIORITY_LABEL, task.priority)}</Pill>
                      <Pill kind="status" value={task.status}>{label(STATUS_LABEL, task.status)}</Pill>
                      <span className={task.overdue ? "text-rose-500" : "text-slate-400"}>{formatDay(task.due_date)}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
      {editing && project && <ProjectModal project={project} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />}
    </AppShell>
  );
}
