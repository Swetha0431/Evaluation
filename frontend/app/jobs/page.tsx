import WorkspaceUnavailable from "../../components/workspace-unavailable";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Workspace from "../../features/jobs/workspace";
import { apiOrigin, sessionCookie } from "../../lib/server-config";

export const metadata = { title: "Jobs" };

export default async function Jobs({searchParams}: {searchParams: Promise<{new?: string}>}) {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) redirect("/login");
  const response = await fetch(apiOrigin + "/api/v1/jobs", {
    headers: { cookie: sessionCookie + "=" + token }, redirect: "error", cache: "no-store",
  }).catch(() => null);
  if (response?.status === 401) redirect("/login");
  if (!response?.ok) return <WorkspaceUnavailable />;
  return <Workspace {...await response.json()} newJob={(await searchParams).new === "1"} />;
}
