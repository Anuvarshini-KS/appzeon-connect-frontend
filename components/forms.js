"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { PRIORITY_LABEL, PROJECT_LABEL, STATUS_LABEL, label, shiftInput, todayInput } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { Banner, Modal, dateFieldClass, fieldClass } from "./ui";
import { Dropdown } from "./Dropdown";
import { StatusDropdown } from "./StatusDropdown";
import { AssigneePicker } from "./AssigneePicker";

const emptyTask = {
  title: "",
  description: "",
  project_id: "",
  assignee_ids: [],
  priority: "medium",
  status: "pending",
  start_date: todayInput(),
  due_date: shiftInput(7),
};

function assigneePeople(project, role) {
  if (!project) return [];
  const developers = project.developers || [];
  if (role === "admin" && project.manager_id) {
    return [{ id: project.manager_id, name: `${project.manager_name || "Project Manager"} (PM)` }, ...developers];
  }
  return developers;
}

function defaultAssignees(project, role) {
  const people = assigneePeople(project, role);
  return people[0]?.id ? [people[0].id] : [];
}

export function TaskModal({ onClose, onSaved }) {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyTask);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.projects.list({ limit: 50 }).then((data) => {
      const items = data.items || [];
      setProjects(items);
      if (items[0]) {
        setForm((current) => ({
          ...current,
          project_id: items[0].id,
          assignee_ids: defaultAssignees(items[0], user?.role),
        }));
      }
    }).catch((err) => setError(err.message));
  }, [user?.role]);

  const project = useMemo(() => projects.find((item) => item.id === form.project_id), [projects, form.project_id]);
  const people = useMemo(() => assigneePeople(project, user?.role), [project, user?.role]);

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (form.title.trim().length < 2) return setError("Title must be at least 2 characters.");
    if (!form.project_id) return setError("Choose a project.");
    if (!form.assignee_ids.length) {
      return setError(user?.role === "admin" ? "Choose the project manager or a developer." : "Choose at least one developer on this project.");
    }
    if (form.due_date < form.start_date) return setError("Due date cannot be before the start date.");
    setSaving(true);
    setError("");
    try {
      await api.tasks.create({
        ...form,
        assignee_id: form.assignee_ids[0],
        assignee_ids: form.assignee_ids,
      });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="New task" onClose={onClose}>
      <form className="space-y-3" onSubmit={submit}>
        <Banner>{error}</Banner>
        <input className={fieldClass} placeholder="Task title" value={form.title} onChange={(event) => set("title", event.target.value)} />
        <textarea
          className={`${fieldClass} h-28 py-2`}
          placeholder={"Description\n1. First checklist item\n2. Second item\n3. Third item"}
          value={form.description}
          onChange={(event) => set("description", event.target.value)}
        />
        <p className="text-xs text-slate-400">Tip: start lines with 1. 2. 3. to create a checklist developers can tick off.</p>
        <Dropdown
          value={form.project_id}
          onChange={(v) => {
            const next = projects.find((item) => item.id === v);
            setForm((current) => ({
              ...current,
              project_id: v,
              assignee_ids: defaultAssignees(next, user?.role),
            }));
          }}
          options={projects.map((item) => ({ value: item.id, label: item.name }))}
          placeholder="Project"
        />
        <AssigneePicker people={people} value={form.assignee_ids} onChange={(ids) => set("assignee_ids", ids)} />
        <p className="text-xs text-slate-400">
          {user?.role === "admin" ? "Admin typically assigns work to the project manager." : "Assign this task to developers on the project."}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Dropdown value={form.priority} onChange={(v) => set("priority", v)} options={Object.entries(PRIORITY_LABEL).map(([k, n]) => ({ value: k, label: n }))} />
          <StatusDropdown value={form.status} onChange={(v) => set("status", v)} role={user?.role || "admin"} />
          <input className={dateFieldClass} type="date" value={form.start_date} onChange={(event) => set("start_date", event.target.value)} />
          <input className={dateFieldClass} type="date" value={form.due_date} onChange={(event) => set("due_date", event.target.value)} />
        </div>
        <button className="h-10 w-full rounded-xl bg-[#6d5efc] text-sm font-medium text-white disabled:opacity-60" disabled={saving}>
          {saving ? "Saving..." : "Create task"}
        </button>
      </form>
    </Modal>
  );
}

const emptyProject = {
  name: "",
  description: "",
  status: "active",
  manager_id: "",
  developer_ids: [],
  start_date: todayInput(),
  end_date: shiftInput(30),
};

export function ProjectModal({ project, onClose, onSaved }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [form, setForm] = useState(project ? {
    name: project.name,
    description: project.description || "",
    status: project.status,
    manager_id: project.manager_id || "",
    developer_ids: project.developer_ids || [],
    start_date: project.start_date,
    end_date: project.end_date,
  } : {
    ...emptyProject,
    manager_id: user?.role === "manager" ? user.id : "",
  });
  const [managers, setManagers] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.users.list({ role: "manager", limit: 50 }), api.users.list({ role: "developer", limit: 50 })])
      .then(([managerPage, developerPage]) => {
        setManagers(managerPage.items || []);
        setDevelopers(developerPage.items || []);
        if (!project) {
          setForm((current) => ({
            ...current,
            manager_id:
              current.manager_id
              || (user?.role === "manager" ? user.id : "")
              || managerPage.items?.[0]?.id
              || "",
          }));
        }
      })
      .catch((err) => setError(err.message));
  }, [project, user?.id, user?.role]);

  function toggleDeveloper(id) {
    setForm((current) => ({
      ...current,
      developer_ids: current.developer_ids.includes(id)
        ? current.developer_ids.filter((item) => item !== id)
        : [...current.developer_ids, id],
    }));
  }

  async function submit(event) {
    event.preventDefault();
    if (form.name.trim().length < 2) return setError("Name must be at least 2 characters.");
    const managerId = isAdmin ? form.manager_id : user?.id;
    if (!managerId) return setError("Choose a project manager.");
    if (form.end_date < form.start_date) return setError("End date cannot be before the start date.");
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        manager_id: managerId,
        // Admin create: PM only (no developer checklist). Edit keeps existing developers.
        developer_ids: isAdmin && !project ? [] : form.developer_ids,
      };
      if (project) await api.projects.save(project.id, payload);
      else await api.projects.create(payload);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={project ? "Edit project" : "New project"} onClose={onClose}>
      <form className="space-y-3" onSubmit={submit}>
        <Banner>{error}</Banner>
        <input className={fieldClass} placeholder="Project name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <textarea className={`${fieldClass} h-24 py-2`} placeholder="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        {isAdmin ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-500">Project Manager</p>
            <Dropdown
              value={form.manager_id}
              onChange={(v) => setForm({ ...form, manager_id: v })}
              options={managers.map((person) => ({ value: person.id, label: person.name }))}
              placeholder="Select project manager"
            />
          </div>
        ) : (
          <p className="rounded-xl border border-[#e7e2f3] bg-[#faf9fd] px-3 py-2 text-sm text-slate-600">
            You will be the project manager for this project.
          </p>
        )}
        <Dropdown
          value={form.status}
          onChange={(v) => setForm({ ...form, status: v })}
          options={Object.entries(PROJECT_LABEL).map(([k, n]) => ({ value: k, label: n }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <input className={dateFieldClass} type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} />
          <input className={dateFieldClass} type="date" value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} />
        </div>
        {!isAdmin && (
          <div className="rounded-xl border border-[#e7e2f3] p-3">
            <p className="mb-2 text-xs font-medium text-slate-500">Developers</p>
            <div className="grid gap-1">
              {developers.map((person) => (
                <label key={person.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.developer_ids.includes(person.id)} onChange={() => toggleDeveloper(person.id)} />
                  {person.name}
                </label>
              ))}
              {developers.length === 0 && <p className="text-sm text-slate-400">No developers yet</p>}
            </div>
          </div>
        )}
        <button className="h-10 w-full rounded-xl bg-[#6d5efc] text-sm font-medium text-white disabled:opacity-60" disabled={saving}>
          {saving ? "Saving..." : project ? "Save project" : "Create project"}
        </button>
      </form>
    </Modal>
  );
}

export function statusOptions(role) {
  const blocked = role === "developer" ? ["to_be_discussed", "on_hold", "completed"] : [];
  return Object.entries(STATUS_LABEL).filter(([key]) => !blocked.includes(key));
}

export { label };
