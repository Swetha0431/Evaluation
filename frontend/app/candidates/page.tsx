import { text as copy } from "../../constants/text/common";
import WorkspaceUnavailable from "../../components/workspace-unavailable";
import { workspaceApi } from "../../api/server";
import { redirect } from "next/navigation";
import Workspace from "../../features/jobs/workspace";

export const metadata = { title: copy.candidates };

export default async function Candidates({ searchParams }: { searchParams: Promise<{job?: string}> }) {
  const { job } = await searchParams;
  const api = await workspaceApi();
  const [jobs, reviews] = await Promise.all([
    api.jobs(),
    api.reviews(),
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
