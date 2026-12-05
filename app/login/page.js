"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { Banner } from "../../components/ui";

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password);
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
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Your projects, our priority</h1>
          <p className="mt-4 text-base leading-relaxed text-white/85">
            Fast. Clear. Connected.
            <br />
            From backlog to done, keep your team updated in one workspace.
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
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#221c33]">Welcome Back</h2>
          <p className="mt-2 text-sm text-slate-500">Sign in to your account to manage your projects and tasks.</p>

          <div className="mt-8 space-y-4">
            <Banner>{error}</Banner>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-[#221c33]">Email</span>
              <div className="flex h-12 items-center gap-2 rounded-xl border border-[#e7e2f3] bg-[#f7f5ff] px-3 focus-within:border-[#6d5efc] focus-within:ring-2 focus-within:ring-[#6d5efc]/15">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b83a8" strokeWidth="2" aria-hidden="true">
                  <path d="M20 21a8 8 0 0 0-16 0" />
                  <circle cx="12" cy="8" r="4" />
                </svg>
                <input
                  className="w-full bg-transparent text-sm text-[#221c33] outline-none placeholder:text-slate-400"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  required
                />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-[#221c33]">Password</span>
              <div className="flex h-12 items-center gap-2 rounded-xl border border-[#e7e2f3] bg-[#f7f5ff] px-3 focus-within:border-[#6d5efc] focus-within:ring-2 focus-within:ring-[#6d5efc]/15">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8b83a8" strokeWidth="2" aria-hidden="true">
                  <rect x="4" y="11" width="16" height="9" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                <input
                  className="w-full bg-transparent text-sm text-[#221c33] outline-none placeholder:text-slate-400"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button type="button" className="text-slate-400 hover:text-[#6d5efc]" onClick={() => setShowPassword((v) => !v)} aria-label="Toggle password">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    {showPassword ? (
                      <>
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                        <path d="M9.9 5.1A10.5 10.5 0 0 1 12 5c5 0 9.3 3.1 11 7-1.1 2.5-3.1 4.5-5.6 5.7" />
                        <path d="M6.1 6.1C4.2 7.4 2.7 9.2 2 12c1.7 3.9 6 7 10 7 1.4 0 2.7-.3 3.9-.7" />
                      </>
                    ) : (
                      <>
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </label>
            <div className="flex items-center justify-between text-sm">
              <label className="inline-flex items-center gap-2 text-slate-600">
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="accent-[#6d5efc]" />
                Remember me
              </label>
              <span className="font-medium text-[#6d5efc]">Forgot password?</span>
            </div>
            <button
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6d5efc] text-sm font-semibold text-white transition hover:bg-[#5b4cf0] disabled:opacity-60"
              disabled={busy}
            >
              {busy ? "Signing in..." : "Login"}
              {!busy && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              )}
            </button>
          </div>

          <p className="mt-5 text-sm text-slate-500">
            New here?{" "}
            <Link className="font-medium text-[#6d5efc]" href="/register">
              Create a developer account
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
