import WorkspaceUnavailable from "../../components/workspace-unavailable";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Workspace from "../../features/jobs/workspace";
import { apiOrigin, sessionCookie } from "../../lib/server-config";

export const metadata = { title: "Candidates" };

export default async function Candidates({ searchParams }: { searchParams: Promise<{job?: string}> }) {
  const { job } = await searchParams;
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) redirect("/login");
  const headers = { cookie: `${sessionCookie}=${token}` };
  const [jobs, reviews] = await Promise.all([
    fetch(`${apiOrigin}/api/v1/jobs`, { headers, cache: "no-store" }),
    fetch(`${apiOrigin}/api/v1/reviews`, { headers, cache: "no-store" }),
  ]);
  if (jobs.status === 401 || reviews.status === 401) redirect("/login");
  if (!jobs.ok) return <WorkspaceUnavailable />;
  const jobData = await jobs.json();
  const activeJobId = jobData.jobs.find((row: {id: number}) => String(row.id) === job)?.id;
  if (job && !activeJobId) redirect("/candidates");
  const reviewData = reviews.ok ? await reviews.json() : {};
  return <Workspace key={activeJobId ?? "all"} {...jobData} {...reviewData}
    reviews={activeJobId ? reviewData.reviews?.filter((row: {job_id: number}) => row.job_id === activeJobId) : reviewData.reviews}
    mode="candidates" activeJobId={activeJobId} />;
}
