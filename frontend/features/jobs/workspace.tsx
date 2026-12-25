"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Arrow, Brand } from "../../components/brand";
import JobScreeningFields from "./job-screening-fields";
import ResumeUpload from "./resume-upload";
import Invitation from "./invitation";
import RejectedPanel from "./rejected-panel";
import ReviewPanel, { type Review } from "./review-panel";
import "./workspace.css";
import RecruitmentOverview, {type Dashboard} from "./recruitment-overview";
import Icon from "../../components/workspace-icon";
import "./design.css";

export type Job = { id: number; title: string; criteria: string; location?: string; description?: string | null; screening_requirements?: string | null };
type Props = { newJob?: boolean; mode?: "candidates" | "interviews" | "rejected"; activeJobId?: number; organization: string; jobs: Job[]; reviews?: Review[]; reviewMode?: boolean; aiReady?: boolean; dashboard?: Dashboard };

export default function Workspace({organization, jobs, reviews, reviewMode = false, aiReady, dashboard, mode, activeJobId, newJob = false}: Props) {
  const router = useRouter();
  const screening = Boolean(dashboard?.screening);
  useEffect(() => {
    if (!screening) return;
    const timer = window.setInterval(() => router.refresh(), 4000);
    return () => window.clearInterval(timer);
  }, [screening, router]);
  const [items, setItems] = useState(jobs);
  const [selected, setSelected] = useState<number | undefined>(newJob ? undefined : jobs[0]?.id);
  const [cases, setCases] = useState(reviews);
  useEffect(() => setCases(reviews), [reviews]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [detail, setDetail] = useState(newJob);
  const [navigation, setNavigation] = useState("default");
  const job = items.find(item => item.id === selected);
  const screeningCount = cases?.filter(review => review.screening_active).length ?? 0;
  const shortlisted = useMemo(() => (cases ?? []).filter(row => row.shortlisted), [cases]);
  const workflowJob = items.find(item => item.id === activeJobId);
  const visible = items.filter(item => item.title.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    const refresh = (event: PageTransitionEvent) => { if (event.persisted) location.reload(); };
    window.addEventListener("pageshow",refresh);
    return () => window.removeEventListener("pageshow",refresh);
  },[]);

  async function refreshReviews() {
    try {
      const response = await fetch("/api/v1/reviews", { cache: "no-store" });
      if (response.status === 401) return location.replace("/login");
      if (!response.ok) throw new Error();
      const rows: Review[] = (await response.json()).reviews;
      setCases(activeJobId ? rows.filter(row => row.job_id === activeJobId) : rows);
    } catch {
      setCases(undefined);
      setMessage("Review counts unavailable. Refresh to try again.");
    }
  }
  useEffect(() => {
    if (!mode && !reviewMode && !reviews) void refreshReviews();
  }, [mode, reviewMode, reviews]);
  useEffect(() => {
    if (dashboard || !screeningCount) return;
    const timer = window.setInterval(() => void refreshReviews(), 4000);
    return () => window.clearInterval(timer);
  }, [dashboard, screeningCount, activeJobId]);

  function choose(id?: number) {
    setMessage("");
    setDetail(true);
    setSelected(id);
    requestAnimationFrame(() => document.getElementById(id ? "job-heading" : "job-title")?.focus());
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (busy || uploading) return;
    const form = event?.currentTarget;
    setMessage("");
    setBusy(true);
    try {
      const res = form ? await fetch("/api/v1/jobs", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify(Object.fromEntries([...new FormData(form)].filter(([key, value]) => !key.startsWith("experience_") || value !== "")))
      }) : await fetch("/api/v1/session",{method:"DELETE"});
      if (res.status === 401 || (!form && res.ok)) return location.replace("/login");
      if (res.status === 422) {
        const {detail} = await res.json();
        return setMessage(typeof detail === "string" ? detail : "Check the job details and screening criteria.");
      }
      if (!res.ok || !form) throw new Error();
      const saved: Job = await res.json();
      setItems(previous => [saved,...previous]);
      setQuery("");
      choose(saved.id);
      setMessage("Job saved.");
    } catch {
      setMessage(form ? "Could not confirm the save. Check your jobs before retrying." : "Sign out failed. Try again.");
    } finally { setBusy(false); }
  }

  const locked = busy || uploading;
  async function saveCriteria(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workflowJob || locked) return;
    const requirements = new FormData(event.currentTarget).get("requirements");
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/v1/jobs/${workflowJob.id}/screening-requirements`, {
        method: "PUT", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({requirements}),
      });
      if (!response.ok) throw new Error();
      const queued = await fetch(`/api/v1/jobs/${workflowJob.id}/resumes/screen?rescreen=true`, {method: "POST"});
      await refreshReviews();
      setMessage(queued.ok ? "Requirements saved. Screening queue updated." : "Requirements saved. Screening could not start. Try again.");
    } catch {
      setMessage("Could not confirm the requirement update. Try again.");
    } finally { setBusy(false); }
  }

  const staged = cases?.filter(row => row.decision === "staged") ?? [];
  const screeningAction = staged.length > 0 && <button className="rw-primary" disabled={locked}
    onClick={async () => {
      setBusy(true);
      setMessage("");
      try {
        const ids = [...new Set(staged.map(row => row.job_id))];
        const results = await Promise.allSettled(ids.map(async id => {
          const response = await fetch(`/api/v1/jobs/${id}/resumes/screen`, {method: "POST"});
          if (!response.ok) throw new Error();
        }));
        await refreshReviews();
        if (results.some(result => result.status === "rejected")) setMessage("Some resumes could not be queued. Try again.");
      } finally { setBusy(false); }
    }}>{busy ? <><span className="screening-spinner"/> Starting review…</> : `Start AI review (${staged.length})`}</button>;

  return <div className="ws-shell" data-navigation={navigation}>
    <header className="ws-bar"><div className="ws-inner">
      <Brand/>
      <button type="button" className="ws-menu-show" aria-controls="workspace-navigation"
        aria-label="Open navigation" title="Open navigation"
        aria-expanded={false} onClick={() => setNavigation("open")}><Icon name="menu"/></button>
      <button type="button" className="ws-menu-hide" aria-controls="workspace-navigation"
        aria-label="Collapse navigation" title="Collapse navigation"
        aria-expanded={true} onClick={() => setNavigation("closed")}><Icon name="collapse"/></button>
      <nav id="workspace-navigation" aria-label="Workspace">
        <a href="/dashboard" aria-current={dashboard ? "page" : undefined}><Icon name="jobs"/>Dashboard</a><a href="/jobs" aria-current={!mode && !reviewMode && !dashboard ? "page" : undefined}><Icon name="jobs"/>Jobs</a>
        <a href="/candidates" aria-current={mode === "candidates" ? "page" : undefined}><Icon name="add"/>Candidates</a>
        <a href="/reviews" aria-current={reviewMode ? "page" : undefined}><Icon name="review"/>Reviews</a>
        <a href="/interviews" aria-current={mode === "interviews" ? "page" : undefined}><Icon name="review"/>Interviews</a>
        <a href="/rejected" aria-current={mode === "rejected" ? "page" : undefined}><Icon name="review"/>Rejected</a>
      </nav>
      <span className="ws-org" title={organization}>{organization}</span>
      <button disabled={locked} onClick={() => submit()}><Icon name="exit"/> Sign out</button>
    </div></header>
    <main className="workspace">
      <div role="status" className="ws-notice">{message}</div>
      {dashboard ? <RecruitmentOverview data={dashboard}/> : mode || reviewMode ? <section className="workflow">
        {mode !== "candidates" && <div className="workflow-toolbar"><label>Job <select value={workflowJob?.id ?? ""} onChange={event => location.assign(`/${mode ?? "reviews"}${event.target.value ? "?job=" + event.target.value : ""}`)}>
          <option value="">All jobs</option>
          {items.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></label></div>}
        {mode === "candidates" && workflowJob && <Link className="candidate-back" href="/candidates">← All roles</Link>}
        {workflowJob && mode !== "rejected" && <WorkflowSteps job={workflowJob} rows={cases ?? []} stage={mode === "candidates" ? 2 : mode === "interviews" ? 5 : 3}/>}
        {mode === "candidates" ? <>
          <h1>{workflowJob ? workflowJob.title : "Candidates"}</h1>
          {workflowJob ? <>
            <p>Upload resumes and track screening for this role.</p>
            <ResumeUpload jobId={workflowJob.id} onComplete={refreshReviews} onBusy={setUploading}/>
            <p role="status">{screeningCount > 0 && <span className="screening-spinner"/>} {cases?.length ?? 0} resumes received · {screeningCount} screening</p>
            <div className="screen-actions">{workflowJob && screeningAction}
            {!cases?.length && !uploading && <span>Upload a batch to start screening.</span>}</div>
            {(cases ?? []).length > 0 && <a className="ws-link" href={`/reviews?job=${workflowJob.id}`}>Review candidates <Arrow/></a>}
            <ul className="workflow-list">{cases?.map(row => <li key={row.id}><strong>{row.candidate_name || `Resume #${row.id}`}</strong><span>{row.screening_active ? <><span className="screening-spinner" aria-hidden="true"/> Screening</> : row.decision === "staged" ? "Ready for screening" : row.decision === "failed" ? "Screening failed. Check the PDF and try a text-based copy." : row.decision?.replaceAll("_", " ")}</span></li>)}</ul>
          </> : <>
            <p className="candidate-directory-intro">Select a role to upload resumes or check screening progress.</p>
            {items.length ? <section className="candidate-directory" aria-label="Roles">
              <label className="ws-search"><Icon name="search"/><input type="search" aria-label="Search roles"
                placeholder="Search roles" value={query} onChange={event => setQuery(event.target.value)}/></label>
              {visible.length ? <ul>{visible.map(item => {
                const rows = cases?.filter(row => row.job_id === item.id);
                const active = rows?.filter(row => row.screening_active).length ?? 0;
                const stagedCount = rows?.filter(row => row.decision === "staged").length ?? 0;
                const scored = rows?.filter(row => typeof row.score === "number").length ?? 0;
                return <li key={item.id}><Link href={`/candidates?job=${item.id}`}>
                  <span className="candidate-role-icon"><Icon name="jobs"/></span>
                  <span className="candidate-role-title"><strong>{item.title}</strong>{item.location && <small>{item.location}</small>}</span>
                  <span className="candidate-role-count">
                    {rows ? `${rows.length} ${rows.length === 1 ? "resume" : "resumes"}` : "Counts unavailable"}
                    {active > 0 ? <small><span className="screening-spinner"/> {active} screening</small> :
                      stagedCount > 0 ? <small>{stagedCount} ready to screen</small> : scored > 0 ? <small>{scored} scored</small> : null}
                  </span>
                  <Icon name="right"/>
                </Link></li>;
              })}</ul> : <p role="status">No roles match your search. <button className="ws-text" onClick={() => setQuery("")}>Clear search</button></p>}
            </section> : <section className="candidate-directory"><h2>No jobs yet</h2><p>Create a job to start collecting resumes.</p><Link className="ws-link" href="/jobs">Go to Jobs <Arrow/></Link></section>}
          </>}

        </> : mode === "rejected" ? <RejectedPanel jobs={items} rows={cases} onChanged={refreshReviews}/> : mode === "interviews" ? <>
          <h1>{workflowJob ? `Invite candidates for ${workflowJob.title}` : "Interview invitations"}</h1>
          {workflowJob ? <>
            <a className="ws-link" href="/interviews">All roles</a>
            {shortlisted.length ? <Invitation key={workflowJob.id} title={workflowJob.title} rows={shortlisted}/> :
              <p>Shortlist candidates for this role in Reviews before sending invitations.</p>}
          </> : <ul className="workflow-list interview-roles">{items.map(item =>
            <li key={item.id}><a href={`/interviews?job=${item.id}`}><strong>{item.title}</strong>
              <span>{shortlisted.filter(row => row.job_id === item.id).length} shortlisted <Arrow/></span></a></li>
          )}{!items.length && <li><a href="/jobs">Create a job to start recruiting</a></li>}</ul>}
        </> : <>{staged.length > 0 && <div className="screen-actions screening-callout"><p>{staged.length} ready for screening</p>{screeningAction}</div>}{workflowJob && <details className="job-requirements"><summary>Matching keywords</summary>
          <form onSubmit={saveCriteria}>
            <p>Each line is scored once, even when more than one equivalent term appears.</p>
            <label htmlFor="screening-requirements">One keyword or phrase per line. Use | between equivalent terms. Prefix optional criteria with “Preferred:”.</label>
            <textarea id="screening-requirements" name="requirements" required maxLength={5000} rows={6}
              defaultValue={workflowJob.screening_requirements ?? ""} placeholder={"Node.js | NodeJS\nTypeScript | TS\nPreferred: PostgreSQL | Postgres"}/>
            <button className="rw-primary" disabled={locked || screeningCount > 0}>{busy ? "Saving…" : "Save and re-screen"}</button>
          </form>
        </details>}<ReviewPanel jobTitle={workflowJob?.title} jobs={items} reviews={(cases ?? []).filter(row => !row.rejected)} aiReady={!!aiReady} onChanged={refreshReviews}/>{workflowJob && <a className="ws-link" href={`/interviews?job=${workflowJob.id}`}>Open interviews <Arrow/></a>}</>}
      </section> :
        <div className="ws-jobs" data-detail={detail || !items.length}>
          <div className="ws-top">
            <div><h1>Jobs</h1><p>Create jobs and manage role details.</p></div>
            {items.length > 0 && <button className="rw-primary" disabled={locked} onClick={() => choose()}><Icon name="add"/>New job</button>}
          </div>
          <div className="ws-grid">
            <section className="ws-list">
              <h2>All jobs <span>{items.length}</span></h2>
              {items.length > 0 ? <>
                <label className="ws-search"><Icon name="search"/><input type="search" aria-label="Search jobs" placeholder="Search jobs" value={query} onChange={e => setQuery(e.target.value)}/></label>
                <div className="ws-rows">
                  {visible.map(item => {
                    const count = cases?.filter(review => review.job_id === item.id).length;
                    return <button key={item.id} aria-current={selected === item.id} disabled={locked} onClick={() => choose(item.id)}>
                      <i><Icon name="jobs"/></i>
                      <span>{item.title}<small>{count === undefined ? "View job" : count+" review"+(count === 1 ? "" : "s")}</small></span>
                      <Icon name="right"/>
                    </button>;
                  })}
                  {!visible.length && <p>No matching jobs. <button className="ws-text" onClick={() => setQuery("")}>Clear search</button></p>}
                </div>
              </> : <div className="ws-empty"><i><Icon name="jobs"/></i><h3>No jobs yet</h3><p>Save your first job to start collecting resumes.</p></div>}
            </section>
            <div className="ws-detail">
              {items.length > 0 && <button className="ws-back" disabled={locked} onClick={() => setDetail(false)}>← All jobs</button>}
              {job ? <section>
                <div className="ws-name"><h2 id="job-heading" tabIndex={-1}>{job.title}</h2></div>
                <p>{job.location || "Location unspecified"}</p>
                <p className="ws-criteria">{job.description || job.criteria}</p>
                <a className="ws-link" href={`/candidates?job=${job.id}`}>Manage candidates <Arrow/></a>
              </section> : <form onSubmit={submit}>
                <h2>New job</h2>
                <label htmlFor="job-title">Job title</label>
                <input id="job-title" name="title" maxLength={150} required placeholder="e.g. Data analyst"/>
                <label htmlFor="job-location">Location</label>
                <input id="job-location" name="location" required maxLength={200} placeholder="City or remote"/>
                <label htmlFor="job-description">Job description</label>
                <textarea id="job-description" name="description" required maxLength={10000} rows={4}/>
                <JobScreeningFields/>
                <button className="rw-primary" disabled={locked}>{busy ? "Saving…" : "Save job"} <Arrow/></button>
              </form>}
            </div>
          </div>
        </div>}
    </main>
  </div>;
}

function WorkflowSteps({job, rows, stage}: {job: Job; rows: Review[]; stage: number}) {
  const context = `?job=${job.id}`;
  const steps = [
    { label: "Job", href: "/jobs", done: true },
    { label: "Candidates", href: "/candidates" + context, done: rows.length > 0 },
    { label: "AI review", href: "/reviews" + context, done: rows.some(row => typeof row.score === "number") },
    { label: "Shortlist", href: "/reviews" + context + "#review-results", done: rows.some(row => row.shortlisted) },
    { label: "Invitation", href: "/interviews" + context, done: rows.some(row => row.invitation_status === "accepted") },
  ];
  return <nav className="workflow-steps" aria-label="Recruitment progress"><ol>{steps.map((step, index) =>
    <li key={step.label}><a href={step.href} aria-current={stage === index + 1 ? "step" : undefined}>
      <span aria-hidden="true">{step.done && stage !== index + 1 ? "✓" : index + 1}</span>{step.label}{step.done && <span className="workflow-sr"> completed</span>}
    </a></li>)}</ol></nav>;
}
