"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "../../lib/api";
import { PROJECT_LABEL, formatDay, label } from "../../lib/format";
import { useAuth } from "../../context/AuthContext";
import { AppShell, ViewTabs } from "../../components/Shell";
import { Banner, Empty, Pagination, Spinner, fieldClass } from "../../components/ui";
import { Dropdown } from "../../components/Dropdown";
import { ProjectModal } from "../../components/forms";

function ProjectsClient() {
  const { user, loading: authLoading } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  function load() {
    api.projects.list({ search, status, page, limit: 8 }).then(setData).catch((err) => setError(err.message));
  }

  useEffect(() => {
    if (authLoading || !user) return undefined;
    const handle = setTimeout(load, 250);
    return () => clearTimeout(handle);
  }, [search, status, page, authLoading, user]);

  return (
    <AppShell>
      <ViewTabs />
      <Banner>{error}</Banner>
      <div className="mb-3 flex flex-wrap gap-2">
        <input className={`${fieldClass} max-w-xs`} placeholder="Search projects" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        <div className="w-44">
          <Dropdown
            value={status || ""}
            onChange={(v) => { setStatus(v); setPage(1); }}
            placeholder="All statuses"
            options={[{ value: "", label: "All statuses" }, ...Object.entries(PROJECT_LABEL).map(([k, n]) => ({ value: k, label: n }))]}
          />
        </div>
      </div>
      {!data ? <Spinner /> : data.items.length === 0 ? (
        <section className="rounded-3xl bg-white"><Empty title="No projects" text="Projects you can access will show up here." /></section>
      ) : (
        <section className="grid gap-3 md:grid-cols-2">
          {data.items.map((project) => {
            const rate = project.task_count ? Math.round((project.completed_count / project.task_count) * 100) : 0;
            return (
              <Link key={project.id} href={`/projects/${project.id}`} className="rounded-3xl bg-white p-5 hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-semibold">{project.name}</h2>
                  <span className="rounded-full bg-[#f4f1fb] px-2 py-1 text-xs text-[#5b4cf0]">{label(PROJECT_LABEL, project.status)}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-slate-500">{project.description || "No description"}</p>
                <p className="mt-3 text-xs text-slate-400">{formatDay(project.start_date)} - {formatDay(project.end_date)} · {project.manager_name}</p>
                <div className="mt-3 h-1.5 rounded-full bg-[#f1eef8]">
                  <div className="h-1.5 rounded-full bg-[#6d5efc]" style={{ width: `${rate}%` }} />
                </div>
                <p className="mt-2 text-xs text-slate-400">{project.completed_count}/{project.task_count} tasks complete</p>
              </Link>
            );
          })}
        </section>
      )}
      {data && <Pagination page={data.page} pages={data.pages} onPage={setPage} />}
      {params.get("create") === "1" && user?.role === "admin" && (
        <ProjectModal onClose={() => router.push("/projects")} onSaved={() => { router.push("/projects"); load(); }} />
      )}
    </AppShell>
  );
}

export default function ProjectsPage() {
  return <Suspense fallback={<Spinner />}><ProjectsClient /></Suspense>;
}
