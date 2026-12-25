import { text as copy } from "../../constants/text/common";
import { workspaceApi } from "../../api/server";
import { redirect } from "next/navigation";
import Workspace from "../../features/jobs/workspace";

export const metadata = { title: copy.dashboard };

export default async function Dashboard() {
  const api = await workspaceApi();
  const [jobs, summary] = await Promise.all([
    api.jobs(),
    api.dashboard(),
  ]);
  if (jobs.status === 401 || summary.status === 401) redirect("/login");
  if (!jobs.ok || !summary.ok) return <main className="dash-error">{copy.dashboardUnavailable} <a href="/jobs">{copy.openJobs}</a></main>;
  return <Workspace {...await jobs.json()} dashboard={await summary.json()} />;
}
