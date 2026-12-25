"use client";

import { useRef, useState, type FormEvent } from "react";
import { Arrow } from "../../components/brand";

export default function LoginForm() {
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current) return;
    active.current = true;
    setPending(true);
    setError("");
    const fields = new FormData(event.currentTarget);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/v1/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: String(fields.get("email")).trim(), password: fields.get("password") }),
        signal: controller.signal,
        redirect: "error",
      });
      if (response.ok) {
        window.location.replace("/dashboard");
        return;
      }
      if (response.status === 503) {
        setError("Sign-in is unavailable. Ask your administrator to check the workspace configuration.");
      } else if (response.status === 429) {
        setError("Too many attempts. Wait a few minutes before trying again.");
      } else if (response.status >= 500) {
        setError("The sign-in service is temporarily unavailable. Try again later.");
      } else {
        setError("Check your work email and password and try again.");
      }
    } catch {
      setError("We couldn’t reach the sign-in service. Check your connection and try again.");
    } finally {
      window.clearTimeout(timer);
      active.current = false;
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={signIn}>
      <label htmlFor="email">Work email</label>
      <input id="email" name="email" autoComplete="username" type="email" required maxLength={254} placeholder="you@company.com" />
      <label htmlFor="password">Password</label>
      <div className="rw-password">
        <input id="password" name="password" autoComplete="current-password" required type={visible ? "text" : "password"} />
        <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button>
      </div>
      <div role="alert" className="rw-error">{error}</div>
      <button disabled={pending} className="rw-btn" type="submit">{pending ? "Signing in…" : "Sign in"} <Arrow /></button>
    </form>
  );
}
