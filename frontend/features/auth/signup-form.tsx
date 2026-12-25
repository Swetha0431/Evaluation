"use client";
import { text as copy } from "../../constants/text/auth";
import { Button } from "../../components/ui/actions";
import { FormField } from "../../components/ui/form-field";

import { signup } from "../../api/auth";

import { useRef, useState, type FormEvent } from "react";
import { Arrow } from "../../components/brand";

function Password({confirm = false}: {confirm?: boolean}) {
  const [show, setShow] = useState(false);
  const id = confirm ? "confirmation" : "password";
  const label = confirm ? copy.confirmPassword : copy.password;
  return <>
    <FormField htmlFor={id}>{label}</FormField>
    <div className="rw-password">
      <input id={id} name={id} type={show ? "text" : "password"} autoComplete="new-password"
        minLength={15} maxLength={256} required aria-describedby="password-hint" />
      <Button type="button" onClick={() => setShow(!show)}
        aria-label={(show ? copy.hideLabel : copy.showLabel) + (confirm ? copy.passwordConfirmation : "password")}>
        {show ? copy.hide : copy.show}
      </Button>
    </div>
    {!confirm && <small id="password-hint">{copy.useAtLeast15CharactersAPassphrase}</small>}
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
    if (!value("company").trim()) return invalid("company", copy.enterYourCompanyName);
    if (!value("full_name").trim()) return invalid("full_name", copy.enterYourFullName);
    if (!password.trim() || Array.from(password).length < 15)
      return invalid("password", copy.useAPasswordOfAtLeast15);
    if (password !== value("confirmation"))
      return invalid("confirmation", copy.passwordsDontMatchCheckBothEntries);

    active.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await signup({company: value("company"), full_name: value("full_name"), email: value("email"), password});
      if (response.status === 201) {
        window.location.replace("/dashboard");
        return;
      }
      if (response.status === 409) invalid("email", copy.unableToRegisterThisEmailTrySigning);
      else if (response.status === 422) invalid("email", copy.checkYourWorkEmailAndTheFields);
      else if (response.status === 429) setError(copy.tooManyAttemptsWaitAMinuteAnd);
      else setError(copy.registrationIsUnavailablePleaseTryAgainLater);
    } catch {
      setError(copy.weCouldntConfirmYourRegistrationTrySigning);
    } finally {
      setBusy(false);
      active.current = false;
    }
  }

  return <form method="post" onSubmit={submit}>
    <div className="rw-signup-names">
      <div><FormField htmlFor="company">{copy.companyName}</FormField>
        <input id="company" name="company" required maxLength={160} autoComplete="organization" /></div>
      <div><FormField htmlFor="full_name">{copy.fullName}</FormField>
        <input id="full_name" name="full_name" required maxLength={160} autoComplete="name" /></div>
    </div>
    <FormField htmlFor="email">{copy.workEmail}</FormField>
    <input id="email" name="email" required maxLength={254} type="email" autoComplete="email" placeholder={copy.youCompanyCom} />
    <Password />
    <Password confirm />
    <div role="alert" className="rw-error">{error}</div>
    <Button type="submit" className="rw-btn" disabled={busy}>{busy ? copy.creatingWorkspace : copy.createAccount} <Arrow /></Button>
  </form>;
}
