"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { ROLE_LABEL, label } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { Icon, paths } from "./icons";
import { Avatar } from "./ui";
import { Dropdown } from "./Dropdown";
import { NotificationBell, NotificationSidebar } from "./NotificationPanel";

const NAV = [
  { href: "/dashboard", label: "Home", icon: paths.home },
  { href: "/tasks?mine=1", label: "My Tasks", icon: paths.check, match: "/tasks" },
  { href: "/users", label: "Team", icon: paths.users, roles: ["admin", "manager"] },
  { href: "/profile", label: "Profile", icon: paths.calendar },
];

export function AppShell({ children }) {
  const { user, loading, logout } = useAuth();
  const { dashboardProjectId, selectDashboardProject } = useWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const [projects, setProjects] = useState([]);
  const [mineCount, setMineCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const closeNotifications = useCallback(() => setNotificationsOpen(false), []);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api.projects.list({ limit: 20 }).then((data) => {
      const items = data.items || [];
      setProjects(items);
      if (dashboardProjectId && !items.some((p) => p.id === dashboardProjectId)) {
        selectDashboardProject("");
      }
    }).catch(() => {});
    api.tasks.list({ mine: true, limit: 1 }).then((data) => setMineCount(data.total || 0)).catch(() => {});
  }, [user]);

  if (loading || !user) {
    return <div className="grid min-h-screen place-items-center bg-[#f3f1fb] text-sm text-slate-500">Loading workspace...</div>;
  }

  const canCreate = user.role !== "developer";

  function submitSearch(event) {
    event.preventDefault();
    router.push(`/tasks?search=${encodeURIComponent(query.trim())}`);
  }

  function onDashboardProjectChange(id) {
    const next = id || "";
    selectDashboardProject(next);
    const href = next ? `/dashboard?project=${encodeURIComponent(next)}` : "/dashboard";
    if (pathname === "/dashboard") router.replace(href);
    else router.push(href);
  }

  return (
    <div className="h-screen overflow-hidden bg-[#f3f1fb] text-[#221c33]">
      {open && <button className="fixed inset-0 z-20 bg-slate-900/20 md:hidden" onClick={() => setOpen(false)} aria-label="Close menu" />}
      <div className="mx-auto flex h-full max-w-[1500px]">
        <div className={`${open ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-30 w-[256px] p-3 transition md:static md:translate-x-0 md:shrink-0`}>
          <aside className="flex h-full w-full flex-col overflow-hidden rounded-3xl bg-white px-3 py-4 shadow-xl md:shadow-none">
            <Link href="/dashboard" className="mb-5 flex shrink-0 items-center gap-2 px-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#6d5efc] text-white">
                <Icon d={paths.bolt} size={18} />
              </span>
              <span className="text-lg font-semibold tracking-tight">Appzeon Connect</span>
            </Link>
            <nav className="shrink-0 space-y-1">
              {NAV.filter((item) => !item.roles || item.roles.includes(user.role)).map((item) => {
                const isActive = item.href === "/dashboard" ? pathname === "/dashboard" : item.href.startsWith("/tasks") ? false : pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${isActive ? "bg-[#f3efff] font-medium text-[#5b4cf0]" : "text-slate-600 hover:bg-slate-50"}`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon d={item.icon} size={16} />
                      {item.label}
                    </span>
                    {item.href.startsWith("/tasks") && mineCount > 0 && (
                      <span className="rounded-full bg-[#efe9ff] px-1.5 text-xs font-semibold text-[#6d5efc]">{mineCount}</span>
                    )}
                  </Link>
                );
              })}
            </nav>
            <p className="mb-2 mt-6 shrink-0 px-3 text-[11px] font-semibold tracking-wider text-slate-400">PROJECTS</p>
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${pathname.endsWith(project.id) ? "bg-[#f3efff] font-medium text-[#5b4cf0]" : "text-slate-600 hover:bg-slate-50"}`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: ["#7c6bf2", "#22c55e", "#f59e0b", "#a855f7"][project.name.length % 4] }} />
                  <span className="truncate">{project.name}</span>
                </Link>
              ))}
              {projects.length === 0 && <p className="px-3 text-sm text-slate-400">No projects yet</p>}
            </div>
            <div className="mt-3 flex shrink-0 items-center justify-between border-t border-[#f0ecf7] px-2 pt-3">
              <Link href="/profile" className="flex min-w-0 items-center gap-2">
                <Avatar name={user.name} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{user.name}</span>
                  <span className="block text-xs text-slate-400">{label(ROLE_LABEL, user.role)}</span>
                </span>
              </Link>
              <button type="button" className="shrink-0 text-xs text-slate-400 hover:text-slate-700" onClick={logout}>
                Log out
              </button>
            </div>
          </aside>
        </div>
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 py-3 md:pl-0 md:pr-3">
          <header className="mb-3 flex items-center gap-2">
            <button type="button" className="grid h-10 w-10 place-items-center rounded-xl bg-white md:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              <Icon d={paths.menu} />
            </button>
            <div className="w-52">
              <Dropdown
                value={dashboardProjectId || ""}
                onChange={onDashboardProjectChange}
                options={[
                  { value: "", label: "All projects" },
                  ...projects.map((p) => ({ value: p.id, label: p.name })),
                ]}
                placeholder="All projects"
              />
            </div>
            {user.role === "admin" && (
              <Link href="/projects?create=1" className="hidden h-10 shrink-0 items-center rounded-xl bg-white px-3 text-sm text-slate-600 lg:inline-flex">
                + New project
              </Link>
            )}
            <form onSubmit={submitSearch} className="ml-auto flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl bg-white px-3 sm:max-w-xs">
              <Icon d={paths.search} size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks..." className="w-full bg-transparent text-sm outline-none" />
            </form>
            <NotificationBell onOpen={() => setNotificationsOpen(true)} />
            {canCreate && (
              <Link href="/tasks?create=1" className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-[#6d5efc] px-3 text-sm font-medium text-white">
                <Icon d={paths.plus} size={16} /> New Task
              </Link>
            )}
          </header>
          {children}
        </div>
      </div>
      <NotificationSidebar open={notificationsOpen} onClose={closeNotifications} />
    </div>
  );
}

function TabsInner() {
  const pathname = usePathname();
  const params = useSearchParams();
  const { dashboardProjectId } = useWorkspace();
  const board = params.get("view") === "board";
  const dashboardHref = dashboardProjectId ? `/dashboard?project=${encodeURIComponent(dashboardProjectId)}` : "/dashboard";
  const items = [
    { href: dashboardHref, label: "Dashboard", icon: paths.home, active: pathname === "/dashboard" },
    { href: "/projects", label: "Overview", icon: paths.folder, active: pathname === "/projects" },
    { href: "/tasks", label: "List", icon: paths.list, active: pathname === "/tasks" && !board },
    { href: "/tasks?view=board", label: "Board", icon: paths.board, active: pathname === "/tasks" && board },
    { href: "/calendar", label: "Calendar", icon: paths.calendar, active: pathname === "/calendar" },
  ];
  return (
    <div className="mb-4 flex gap-1 overflow-auto rounded-2xl bg-white p-1">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm ${item.active ? "bg-[#f4f1fb] font-medium text-[#5b4cf0]" : "text-slate-500"}`}>
          <Icon d={item.icon} size={15} />
          {item.label}
        </Link>
      ))}
    </div>
  );
}

export function ViewTabs() {
  return (
    <Suspense fallback={<div className="mb-4 h-12 rounded-2xl bg-white" />}>
      <TabsInner />
    </Suspense>
  );
}
