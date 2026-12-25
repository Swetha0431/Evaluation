"use client";

import { useRef, useState, type FormEvent } from "react";
import { Arrow } from "../../components/brand";

function Password({confirm = false}: {confirm?: boolean}) {
  const [show, setShow] = useState(false);
  const id = confirm ? "confirmation" : "password";
  const label = confirm ? "Confirm password" : "Password";
  return <>
    <label htmlFor={id}>{label}</label>
    <div className="rw-password">
      <input id={id} name={id} type={show ? "text" : "password"} autoComplete="new-password"
        minLength={15} maxLength={256} required aria-describedby="password-hint" />
      <button type="button" onClick={() => setShow(!show)}
        aria-label={(show ? "Hide " : "Show ") + (confirm ? "password confirmation" : "password")}>
        {show ? "Hide" : "Show"}
      </button>
    </div>
    {!confirm && <small id="password-hint">Use at least 15 characters. A passphrase works well.</small>}
  </>;
}

export default function SignupForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const value = (key: string) => String(fields.get(key) ?? "");
    function invalid(name: string, message: string) {
      setError(message);
      (form.elements.namedItem(name) as HTMLInputElement)?.focus();
    }
    const password = value("password");
    if (!value("company").trim()) return invalid("company", "Enter your company name.");
    if (!value("full_name").trim()) return invalid("full_name", "Enter your full name.");
    if (!password.trim() || Array.from(password).length < 15)
      return invalid("password", "Use a password of at least 15 characters.");
    if (password !== value("confirmation"))
      return invalid("confirmation", "Passwords don’t match. Check both entries.");

    active.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/auth/signup", {
        method: "POST", headers: {"Content-Type": "application/json"},
        redirect: "error", signal: AbortSignal.timeout(15000),
        body: JSON.stringify({company: value("company"), full_name: value("full_name"), email: value("email"), password}),
      });
      if (response.status === 201) {
        window.location.replace("/dashboard");
        return;
      }
      if (response.status === 409) invalid("email", "Unable to register this email. Try signing in.");
      else if (response.status === 422) invalid("email", "Check your work email and the fields above.");
      else if (response.status === 429) setError("Too many attempts. Wait a minute and try again.");
      else setError("Registration is unavailable. Please try again later.");
    } catch {
      setError("We couldn’t confirm your registration. Try signing in before registering again.");
    } finally {
      setBusy(false);
      active.current = false;
    }
  }

  return <form method="post" onSubmit={submit}>
    <div className="rw-signup-names">
      <div><label htmlFor="company">Company name</label>
        <input id="company" name="company" required maxLength={160} autoComplete="organization" /></div>
      <div><label htmlFor="full_name">Full name</label>
        <input id="full_name" name="full_name" required maxLength={160} autoComplete="name" /></div>
    </div>
    <label htmlFor="email">Work email</label>
    <input id="email" name="email" required maxLength={254} type="email" autoComplete="email" placeholder="you@company.com" />
    <Password />
    <Password confirm />
    <div role="alert" className="rw-error">{error}</div>
    <button type="submit" className="rw-btn" disabled={busy}>{busy ? "Creating workspace…" : "Create account"} <Arrow /></button>
  </form>;
}
