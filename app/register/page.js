"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { Banner } from "../../components/ui";

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-[#221c33]">{label}</span>
      <div className="flex h-12 items-center gap-2 rounded-xl border border-[#e7e2f3] bg-[#f7f5ff] px-3 focus-within:border-[#6d5efc] focus-within:ring-2 focus-within:ring-[#6d5efc]/15">
        {children}
      </div>
    </label>
  );
}

const inputClass = "w-full bg-transparent text-sm text-[#221c33] outline-none placeholder:text-slate-400";

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  function set(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (form.name.trim().length < 2) return setError("Name must be at least 2 characters.");
    if (!email.endsWith("@appzeon.dev")) return setError("Only @appzeon.dev email addresses are allowed.");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setBusy(true);
    setError("");
    try {
      await register({ name: form.name.trim(), email, password: form.password });
      router.replace("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen overflow-auto lg:grid-cols-2">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <img
          src="/login-team.jpg"
          alt="Team collaborating in the office"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1430]/90 via-[#221c33]/45 to-[#221c33]/25" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 text-lg font-bold backdrop-blur">A</span>
            <div>
              <p className="text-lg font-semibold tracking-tight">Appzeon Connect</p>
              <p className="text-sm text-white/80">Plan · Assign · Deliver</p>
            </div>
          </div>
        </div>
        <div className="relative z-10 max-w-md pb-8">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Join your team workspace</h1>
          <p className="mt-4 text-base leading-relaxed text-white/85">
            Create a developer account with your company email
            <br />
            and start collaborating on Appzeon Connect.
          </p>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center bg-white px-6 py-10">
        <form onSubmit={submit} className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#6d5efc] text-white">A</span>
            <span className="text-lg font-semibold">Appzeon Connect</span>
          </div>
          <div className="mb-2 inline-flex rounded-xl bg-[#6d5efc] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
            Appzeon Connect
          </div>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#221c33]">Create your account</h2>
          <p className="mt-2 text-sm text-slate-500">Use your @appzeon.dev email. Public signup creates a developer account.</p>

          <div className="mt-8 space-y-4">
            <Banner>{error}</Banner>
            <Field label="Full name">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b83a8" strokeWidth="2" aria-hidden="true">
                <path d="M20 21a8 8 0 0 0-16 0" />
                <circle cx="12" cy="8" r="4" />
              </svg>
              <input className={inputClass} placeholder="Enter your full name" value={form.name} onChange={(event) => set("name", event.target.value)} required />
            </Field>
            <Field label="Email">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b83a8" strokeWidth="2" aria-hidden="true">
                <path d="M4 6h16v12H4z" />
                <path d="m4 7 8 6 8-6" />
              </svg>
              <input
                className={inputClass}
                type="email"
                placeholder="name@appzeon.dev"
                value={form.email}
                onChange={(event) => set("email", event.target.value)}
                required
              />
            </Field>
            <Field label="Password">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b83a8" strokeWidth="2" aria-hidden="true">
                <rect x="4" y="11" width="16" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              <input
                className={inputClass}
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                value={form.password}
                onChange={(event) => set("password", event.target.value)}
                required
              />
              <button type="button" className="text-slate-400 hover:text-[#6d5efc]" onClick={() => setShowPassword((v) => !v)} aria-label="Toggle password">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </Field>
            <Field label="Confirm password">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b83a8" strokeWidth="2" aria-hidden="true">
                <rect x="4" y="11" width="16" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              <input
                className={inputClass}
                type="password"
                placeholder="Confirm your password"
                value={form.confirm}
                onChange={(event) => set("confirm", event.target.value)}
                required
              />
            </Field>
            <button
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6d5efc] text-sm font-semibold text-white transition hover:bg-[#5b4cf0] disabled:opacity-60"
              disabled={busy}
            >
              {busy ? "Creating..." : "Create account"}
            </button>
          </div>

          <p className="mt-5 text-sm text-slate-500">
            Already have an account?{" "}
            <Link className="font-medium text-[#6d5efc]" href="/login">
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
