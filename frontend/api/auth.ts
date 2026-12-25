import { endpoints } from "./endpoints";
import { sendJson } from "./json";

export function login(payload: {email: string; password: FormDataEntryValue | null}, signal: AbortSignal) {
  return sendJson(endpoints.session, "POST", payload, {signal, redirect: "error"});
}

export function signup(payload: {company: string; full_name: string; email: string; password: string}) {
  return sendJson(endpoints.signup, "POST", payload, {signal: AbortSignal.timeout(15000), redirect: "error"});
}

export const logout = () => fetch(endpoints.session, {method: "DELETE"});
