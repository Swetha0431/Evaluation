import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiOrigin, sessionCookie } from "../lib/server-config";
import { endpoints } from "./endpoints";

export async function workspaceApi() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) redirect("/login");
  function read(path: string, redirectMode?: RequestRedirect) {
    return fetch(apiOrigin + path, {
      headers: {cookie: sessionCookie + "=" + token},
      cache: "no-store",
      redirect: redirectMode,
    });
  }
  return {
    jobs: (redirectMode?: RequestRedirect) => read(endpoints.jobs, redirectMode),
    reviews: () => read(endpoints.reviews),
    dashboard: () => read(endpoints.dashboard),
  };
}
