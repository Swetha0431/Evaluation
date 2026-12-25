import { text as copy } from "../../constants/text/common";
import WorkspaceUnavailable from "../../components/workspace-unavailable";
import { workspaceApi } from "../../api/server";
import { redirect } from "next/navigation";
import Workspace from "../../features/jobs/workspace";

export const metadata = { title: copy.jobs };

export default async function Jobs({searchParams}: {searchParams: Promise<{new?: string}>}) {
  const api = await workspaceApi();
  const response = await api.jobs("error").catch(() => null);
  if (response?.status === 401) redirect("/login");
  if (!response?.ok) return <WorkspaceUnavailable />;
  return <Workspace {...await response.json()} newJob={(await searchParams).new === "1"} />;
}
