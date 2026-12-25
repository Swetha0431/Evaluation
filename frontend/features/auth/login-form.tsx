"use client";
import { text as copy } from "../../constants/text/auth";
import { Button } from "../../components/ui/actions";
import { FormField } from "../../components/ui/form-field";

import { login } from "../../api/auth";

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
      const response = await login({email: String(fields.get("email")).trim(), password: fields.get("password")}, controller.signal);
      if (response.ok) {
        window.location.replace("/dashboard");
        return;
      }
      if (response.status === 503) {
        setError(copy.signInIsUnavailableAskYourAdministrator);
      } else if (response.status === 429) {
        setError(copy.tooManyAttemptsWaitAFewMinutes);
      } else if (response.status >= 500) {
        setError(copy.theSignInServiceIsTemporarilyUnavailable);
      } else {
        setError(copy.checkYourWorkEmailAndPasswordAnd);
      }
    } catch {
      setError(copy.weCouldntReachTheSignInService);
    } finally {
      window.clearTimeout(timer);
      active.current = false;
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={signIn}>
      <FormField htmlFor="email">{copy.workEmail}</FormField>
      <input id="email" name="email" autoComplete="username" type="email" required maxLength={254} placeholder={copy.youCompanyCom} />
      <FormField htmlFor="password">{copy.password}</FormField>
      <div className="rw-password">
        <input id="password" name="password" autoComplete="current-password" required type={visible ? "text" : "password"} />
        <Button type="button" aria-label={visible ? copy.hidePassword : copy.showPassword} onClick={() => setVisible(!visible)}>{visible ? copy.hide : copy.show}</Button>
      </div>
      <div role="alert" className="rw-error">{error}</div>
      <Button disabled={pending} className="rw-btn" type="submit">{pending ? copy.signingIn : copy.signIn} <Arrow /></Button>
    </form>
  );
}
