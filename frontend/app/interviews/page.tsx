import { text as copy } from "../../constants/text/common";
import WorkspaceUnavailable from "../../components/workspace-unavailable";
import { workspaceApi } from "../../api/server";
import { redirect } from "next/navigation";
import Workspace from "../../features/jobs/workspace";

export const metadata = { title: copy.interviews };

export default async function Interviews({ searchParams }: { searchParams: Promise<{job?: string}> }) {
  const { job } = await searchParams;
  const api = await workspaceApi();
  const [jobs, reviews] = await Promise.all([
    api.jobs(),
    api.reviews(),
  ]);
  if (jobs.status === 401 || reviews.status === 401) redirect("/login");
  if (!jobs.ok) return <WorkspaceUnavailable />;
  const jobData = await jobs.json();
  const reviewData = reviews.ok ? await reviews.json() : { reviews: [], aiReady: false };
  if (job && /^\d+$/.test(job)) {
    reviewData.reviews = reviewData.reviews.filter((row: {job_id: number}) => String(row.job_id) === job);
  }
  return <Workspace {...jobData} {...reviewData} mode="interviews" activeJobId={Number(job) || undefined} />;
}
