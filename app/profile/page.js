"use client";

import { useEffect, useState } from "react";
import { ROLE_LABEL, label } from "../../lib/format";
import { useRequireAuth } from "../../context/AuthContext";
import { AppShell } from "../../components/Shell";
import { Avatar, Banner, fieldClass } from "../../components/ui";

export default function ProfilePage() {
  const { user, loading, updateProfile } = useRequireAuth();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (user) setName(user.name);
  }, [user]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (name.trim().length < 2) return setError("Name must be at least 2 characters.");
    if (password && password.length < 8) return setError("Password must be at least 8 characters.");
    const payload = { name: name.trim() };
    if (password) payload.password = password;
    try {
      await updateProfile(payload);
      setPassword("");
      setNotice("Profile saved");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AppShell>
      {loading || !user ? null : (
        <section className="max-w-lg rounded-3xl bg-white p-6">
          <div className="mb-5 flex items-center gap-3">
            <Avatar name={user.name} size={48} />
            <div>
              <h1 className="text-xl font-semibold">{user.name}</h1>
              <p className="text-sm text-slate-500">{user.email} · {label(ROLE_LABEL, user.role)}</p>
            </div>
          </div>
          <form className="space-y-3" onSubmit={submit}>
            <Banner>{error}</Banner>
            <Banner tone="ok">{notice}</Banner>
            <label className="block text-sm">
              <span className="mb-1 block text-slate-500">Name</span>
              <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-slate-500">New password</span>
              <input className={fieldClass} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Leave blank to keep the current password" />
            </label>
            <button className="h-10 rounded-xl bg-[#6d5efc] px-4 text-sm font-medium text-white">Save profile</button>
          </form>
        </section>
      )}
    </AppShell>
  );
}
