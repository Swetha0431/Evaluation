const root = "/api/v1";
const jobs = root + "/jobs";
const reviews = root + "/reviews";
const review = (id: number) => reviews + "/" + id;
const resumes = (jobId: number) => jobs + "/" + jobId + "/resumes";

export const endpoints = {
  session: root + "/session",
  signup: root + "/auth/signup",
  dashboard: root + "/dashboard/summary",
  jobs, reviews, review, resumes,
  requirements: (id: number) => jobs + "/" + id + "/screening-requirements",
  screen: (id: number) => resumes(id) + "/screen",
  shortlist: (id: number) => review(id) + "/shortlist",
  rejection: (id: number) => review(id) + "/rejection",
  resume: (id: number) => review(id) + "/resume",
  email: (id: number, rejection: boolean) => review(id) + (rejection ? "/rejection-email" : "/invitation"),
} as const;
