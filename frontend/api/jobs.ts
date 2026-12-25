import { endpoints } from "./endpoints";
import { sendJson } from "./json";

export const createJob = (fields: Record<string, FormDataEntryValue>) => sendJson(endpoints.jobs, "POST", fields);
export const saveRequirements = (id: number, requirements: FormDataEntryValue | null) => sendJson(endpoints.requirements(id), "PUT", {requirements});
export const queueScreening = (id: number, rescreen = false) =>
  fetch(endpoints.screen(id) + (rescreen ? "?rescreen=true" : ""), {method: "POST"});
export const getUploadUsage = (id: number, signal: AbortSignal) => fetch(endpoints.resumes(id), {signal});

export function uploadResume(id: number, file: File) {
  return fetch(endpoints.resumes(id), {
    method: "POST", headers: {"Content-Type": "application/pdf"},
    body: file, signal: AbortSignal.timeout(30000),
  });
}
