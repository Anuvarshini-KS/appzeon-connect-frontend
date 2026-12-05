"use client";

import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { ASSIGNABLE_ROLES, ROLE_LABEL, label } from "../../lib/format";
import { useRequireAuth } from "../../context/AuthContext";
import { AppShell } from "../../components/Shell";
import { Avatar, Banner, Empty, Modal, Pagination, Spinner, fieldClass } from "../../components/ui";
import { Dropdown } from "../../components/Dropdown";

const ASSIGNABLE_OPTIONS = Object.entries(ASSIGNABLE_ROLES).map(([k, n]) => ({ value: k, label: n }));

export default function UsersPage() {
  const { user, loading } = useRequireAuth(["admin", "manager"]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "developer" });

  function load() {
    api.users.list({ search, role, page, limit: 8 }).then(setData).catch((err) => setError(err.message));
  }

  useEffect(() => {
    if (loading || !user || (user.role !== "admin" && user.role !== "manager")) return;
    const handle = setTimeout(load, 250);
    return () => clearTimeout(handle);
  }, [search, role, page, loading, user]);

  async function create(event) {
    event.preventDefault();
    setError("");
    try {
      await api.users.create(form);
      setOpen(false);
      setForm({ name: "", email: "", password: "", role: "developer" });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeRole(person, nextRole) {
    try {
      await api.users.update(person.id, { role: nextRole });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(person) {
    if (!window.confirm(`Remove ${person.name}?`)) return;
    try {
      await api.users.delete(person.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AppShell>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input className={`${fieldClass} max-w-xs`} placeholder="Search by name" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        <div className="w-44">
          <Dropdown
            value={role || ""}
            onChange={(v) => { setRole(v); setPage(1); }}
            placeholder="All roles"
            options={[
              { value: "", label: "All roles" },
              { value: "admin", label: "Admin" },
              ...ASSIGNABLE_OPTIONS,
            ]}
          />
        </div>
        {user?.role === "admin" && (
          <button type="button" className="ml-auto h-10 rounded-xl bg-[#6d5efc] px-4 text-sm text-white" onClick={() => setOpen(true)}>
            Add user
          </button>
        )}
      </div>
      <Banner>{error}</Banner>
      {!data ? (
        <Spinner />
      ) : (
        <section className="rounded-3xl bg-white">
          {data.items.length === 0 ? (
            <Empty title="No people" text="Try another search." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="text-xs text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">Name</th>
                    <th className="px-3 py-3 font-medium">Email</th>
                    <th className="px-3 py-3 font-medium">Role</th>
                    {user?.role === "admin" && <th className="px-5 py-3 font-medium"> </th>}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((person) => {
                    const isAdminRow = person.role === "admin";
                    const canEditRole = user?.role === "admin" && !isAdminRow;
                    return (
                      <tr key={person.id} className="border-t border-[#f3f0f8]">
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Avatar name={person.name} size={28} />
                            {person.name}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-slate-500">{person.email}</td>
                        <td className="px-3 py-3">
                          {canEditRole ? (
                            <div className="w-44">
                              <Dropdown value={person.role} onChange={(v) => changeRole(person, v)} options={ASSIGNABLE_OPTIONS} />
                            </div>
                          ) : (
                            <span className="font-medium text-[#221c33]">{label(ROLE_LABEL, person.role)}</span>
                          )}
                        </td>
                        {user?.role === "admin" && (
                          <td className="px-5 py-3 text-right">
                            {!isAdminRow && (
                              <button type="button" className="text-rose-500" onClick={() => remove(person)}>
                                Remove
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={data.page} pages={data.pages} onPage={setPage} />
        </section>
      )}
      {open && (
        <Modal title="Add user" onClose={() => setOpen(false)}>
          <form className="space-y-3" onSubmit={create}>
            <input className={fieldClass} placeholder="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <input className={fieldClass} type="email" placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            <input className={fieldClass} type="password" placeholder="Password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            <Dropdown value={form.role} onChange={(v) => setForm({ ...form, role: v })} options={ASSIGNABLE_OPTIONS} />
            <p className="text-xs text-slate-400">Only Project Manager or Developer. There is a single Admin account.</p>
            <button className="h-10 w-full rounded-xl bg-[#6d5efc] text-sm text-white">Create user</button>
          </form>
        </Modal>
      )}
    </AppShell>
  );
}
