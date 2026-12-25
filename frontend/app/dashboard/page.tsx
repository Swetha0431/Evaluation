import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiOrigin, sessionCookie } from "../../lib/server-config";
import Workspace from "../../features/jobs/workspace";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) redirect("/login");
  const headers = { cookie: `${sessionCookie}=${token}` };
  const [jobs, summary] = await Promise.all([
    fetch(`${apiOrigin}/api/v1/jobs`, { headers, cache: "no-store" }),
    fetch(`${apiOrigin}/api/v1/dashboard/summary`, { headers, cache: "no-store" }),
  ]);
  if (jobs.status === 401 || summary.status === 401) redirect("/login");
  if (!jobs.ok || !summary.ok) return <main className="dash-error">Dashboard unavailable. <a href="/jobs">Open Jobs</a></main>;
  return <Workspace {...await jobs.json()} dashboard={await summary.json()} />;
}
