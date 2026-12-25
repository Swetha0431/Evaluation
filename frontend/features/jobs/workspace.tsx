"use client";
import { resumeLabel } from "../../constants/text/common";
import { text as copy } from "../../constants/text/workspace";
import { Spinner } from "../../components/ui/indicators";
import { Button } from "../../components/ui/actions";
import { FormField } from "../../components/ui/form-field";

import { logout } from "../../api/auth";
import { createJob, saveRequirements, queueScreening } from "../../api/jobs";
import { listReviews } from "../../api/reviews";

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
      const response = await listReviews();
      if (response.status === 401) return location.replace("/login");
      if (!response.ok) throw new Error();
      const rows: Review[] = (await response.json()).reviews;
      setCases(activeJobId ? rows.filter(row => row.job_id === activeJobId) : rows);
    } catch {
      setCases(undefined);
      setMessage(copy.reviewCountsUnavailableRefreshToTryAgain);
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
      const res = form ? await createJob(Object.fromEntries([...new FormData(form)].filter(([key, value]) => !key.startsWith("experience_") || value !== ""))) : await logout();
      if (res.status === 401 || (!form && res.ok)) return location.replace("/login");
      if (res.status === 422) {
        const {detail} = await res.json();
        return setMessage(typeof detail === "string" ? detail : copy.checkTheJobDetailsAndScreeningCriteria);
      }
      if (!res.ok || !form) throw new Error();
      const saved: Job = await res.json();
      setItems(previous => [saved,...previous]);
      setQuery("");
      choose(saved.id);
      setMessage(copy.jobSaved);
    } catch {
      setMessage(form ? copy.couldNotConfirmTheSaveCheckYour : copy.signOutFailedTryAgain);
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
      const response = await saveRequirements(workflowJob.id, requirements);
      if (!response.ok) throw new Error();
      const queued = await queueScreening(workflowJob.id, true);
      await refreshReviews();
      setMessage(queued.ok ? copy.requirementsSavedScreeningQueueUpdated : copy.requirementsSavedScreeningCouldNotStartTry);
    } catch {
      setMessage(copy.couldNotConfirmTheRequirementUpdateTry);
    } finally { setBusy(false); }
  }

  const staged = cases?.filter(row => row.decision === "staged") ?? [];
  const screeningAction = staged.length > 0 && <Button variant="primary" disabled={locked}
    onClick={async () => {
      setBusy(true);
      setMessage("");
      try {
        const ids = [...new Set(staged.map(row => row.job_id))];
        const results = await Promise.allSettled(ids.map(async id => {
          const response = await queueScreening(id);
          if (!response.ok) throw new Error();
        }));
        await refreshReviews();
        if (results.some(result => result.status === "rejected")) setMessage(copy.someResumesCouldNotBeQueuedTry);
      } finally { setBusy(false); }
    }}>{busy ? <><Spinner/> {copy.startingReview}</> : copy.startReview(staged.length)}</Button>;

  return <div className="ws-shell" data-navigation={navigation}>
    <header className="ws-bar"><div className="ws-inner">
      <Brand/>
      <Button type="button" className="ws-menu-show" aria-controls="workspace-navigation"
        aria-label={copy.openNavigation} title={copy.openNavigation}
        aria-expanded={false} onClick={() => setNavigation("open")}><Icon name="menu"/></Button>
      <Button type="button" className="ws-menu-hide" aria-controls="workspace-navigation"
        aria-label={copy.collapseNavigation} title={copy.collapseNavigation}
        aria-expanded={true} onClick={() => setNavigation("closed")}><Icon name="collapse"/></Button>
      <nav id="workspace-navigation" aria-label={copy.workspace}>
        <a href="/dashboard" aria-current={dashboard ? "page" : undefined}><Icon name="jobs"/>{copy.dashboard}</a><a href="/jobs" aria-current={!mode && !reviewMode && !dashboard ? "page" : undefined}><Icon name="jobs"/>{copy.jobs}</a>
        <a href="/candidates" aria-current={mode === "candidates" ? "page" : undefined}><Icon name="add"/>{copy.candidates}</a>
        <a href="/reviews" aria-current={reviewMode ? "page" : undefined}><Icon name="review"/>{copy.reviews}</a>
        <a href="/interviews" aria-current={mode === "interviews" ? "page" : undefined}><Icon name="review"/>{copy.interviews}</a>
        <a href="/rejected" aria-current={mode === "rejected" ? "page" : undefined}><Icon name="review"/>{copy.rejected}</a>
      </nav>
      <span className="ws-org" title={organization}>{organization}</span>
      <Button disabled={locked} onClick={() => submit()}><Icon name="exit"/> {copy.signOut}</Button>
    </div></header>
    <main className="workspace">
      <div role="status" className="ws-notice">{message}</div>
      {dashboard ? <RecruitmentOverview data={dashboard}/> : mode || reviewMode ? <section className="workflow">
        {mode !== "candidates" && <div className="workflow-toolbar"><FormField>{copy.job} <select value={workflowJob?.id ?? ""} onChange={event => location.assign(`/${mode ?? "reviews"}${event.target.value ? "?job=" + event.target.value : ""}`)}>
          <option value="">{copy.allJobs}</option>
          {items.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></FormField></div>}
        {mode === "candidates" && workflowJob && <Link className="candidate-back" href="/candidates">{copy.allRoles}</Link>}
        {workflowJob && mode !== "rejected" && <WorkflowSteps job={workflowJob} rows={cases ?? []} stage={mode === "candidates" ? 2 : mode === "interviews" ? 5 : 3}/>}
        {mode === "candidates" ? <>
          <h1>{workflowJob ? workflowJob.title : copy.candidates}</h1>
          {workflowJob ? <>
            <p>{copy.uploadResumesAndTrackScreeningForThis}</p>
            <ResumeUpload jobId={workflowJob.id} onComplete={refreshReviews} onBusy={setUploading}/>
            <p role="status">{screeningCount > 0 && <Spinner/>} {cases?.length ?? 0} {copy.resumesReceived} {screeningCount} {copy.screening}</p>
            <div className="screen-actions">{workflowJob && screeningAction}
            {!cases?.length && !uploading && <span>{copy.uploadABatchToStartScreening}</span>}</div>
            {(cases ?? []).length > 0 && <a className="ws-link" href={`/reviews?job=${workflowJob.id}`}>{copy.reviewCandidates} <Arrow/></a>}
            <ul className="workflow-list">{cases?.map(row => <li key={row.id}><strong>{row.candidate_name || resumeLabel(row.id)}</strong><span>{row.screening_active ? <><Spinner/> {copy.screeningDetail}</> : row.decision === "staged" ? copy.readyForScreening : row.decision === "failed" ? copy.screeningFailedCheckThePdfAndTry : row.decision?.replaceAll("_", " ")}</span></li>)}</ul>
          </> : <>
            <p className="candidate-directory-intro">{copy.selectARoleToUploadResumesOr}</p>
            {items.length ? <section className="candidate-directory" aria-label={copy.roles}>
              <FormField className="ws-search"><Icon name="search"/><input type="search" aria-label={copy.searchRoles}
                placeholder={copy.searchRoles} value={query} onChange={event => setQuery(event.target.value)}/></FormField>
              {visible.length ? <ul>{visible.map(item => {
                const rows = cases?.filter(row => row.job_id === item.id);
                const active = rows?.filter(row => row.screening_active).length ?? 0;
                const stagedCount = rows?.filter(row => row.decision === "staged").length ?? 0;
                const scored = rows?.filter(row => typeof row.score === "number").length ?? 0;
                return <li key={item.id}><Link href={`/candidates?job=${item.id}`}>
                  <span className="candidate-role-icon"><Icon name="jobs"/></span>
                  <span className="candidate-role-title"><strong>{item.title}</strong>{item.location && <small>{item.location}</small>}</span>
                  <span className="candidate-role-count">
                    {rows ? `${rows.length} ${rows.length === 1 ? "resume" : "resumes"}` : copy.countsUnavailable}
                    {active > 0 ? <small><Spinner/> {active} {copy.screening}</small> :
                      stagedCount > 0 ? <small>{stagedCount} {copy.readyToScreen}</small> : scored > 0 ? <small>{scored} {copy.scored}</small> : null}
                  </span>
                  <Icon name="right"/>
                </Link></li>;
              })}</ul> : <p role="status">{copy.noRolesMatchYourSearch} <Button variant="text" onClick={() => setQuery("")}>{copy.clearSearch}</Button></p>}
            </section> : <section className="candidate-directory"><h2>{copy.noJobsYet}</h2><p>{copy.createAJobToStartCollectingResumes}</p><Link className="ws-link" href="/jobs">{copy.goToJobs} <Arrow/></Link></section>}
          </>}

        </> : mode === "rejected" ? <RejectedPanel jobs={items} rows={cases} onChanged={refreshReviews}/> : mode === "interviews" ? <>
          <h1>{workflowJob ? copy.inviteForRole(workflowJob.title) : copy.interviewInvitations}</h1>
          {workflowJob ? <>
            <a className="ws-link" href="/interviews">{copy.allRolesDetail}</a>
            {shortlisted.length ? <Invitation key={workflowJob.id} title={workflowJob.title} rows={shortlisted}/> :
              <p>{copy.shortlistCandidatesForThisRoleInReviews}</p>}
          </> : <ul className="workflow-list interview-roles">{items.map(item =>
            <li key={item.id}><a href={`/interviews?job=${item.id}`}><strong>{item.title}</strong>
              <span>{shortlisted.filter(row => row.job_id === item.id).length} {copy.shortlisted} <Arrow/></span></a></li>
          )}{!items.length && <li><a href="/jobs">{copy.createAJobToStartRecruiting}</a></li>}</ul>}
        </> : <>{staged.length > 0 && <div className="screen-actions screening-callout"><p>{staged.length} {copy.readyForScreeningDetail}</p>{screeningAction}</div>}{workflowJob && <details className="job-requirements"><summary>{copy.matchingKeywords}</summary>
          <form onSubmit={saveCriteria}>
            <p>{copy.eachLineIsScoredOnceEvenWhen}</p>
            <FormField htmlFor="screening-requirements">{copy.oneKeywordOrPhrasePerLineUse}</FormField>
            <textarea id="screening-requirements" name="requirements" required maxLength={5000} rows={6}
              defaultValue={workflowJob.screening_requirements ?? ""} placeholder={copy.nodeJsNodejsTypescriptTsPreferredPostgresql}/>
            <Button variant="primary" disabled={locked || screeningCount > 0}>{busy ? copy.saving : copy.saveAndReScreen}</Button>
          </form>
        </details>}<ReviewPanel jobTitle={workflowJob?.title} jobs={items} reviews={(cases ?? []).filter(row => !row.rejected)} aiReady={!!aiReady} onChanged={refreshReviews}/>{workflowJob && <a className="ws-link" href={`/interviews?job=${workflowJob.id}`}>{copy.openInterviews} <Arrow/></a>}</>}
      </section> :
        <div className="ws-jobs" data-detail={detail || !items.length}>
          <div className="ws-top">
            <div><h1>{copy.jobs}</h1><p>{copy.createJobsAndManageRoleDetails}</p></div>
            {items.length > 0 && <Button variant="primary" disabled={locked} onClick={() => choose()}><Icon name="add"/>{copy.newJob}</Button>}
          </div>
          <div className="ws-grid">
            <section className="ws-list">
              <h2>{copy.allJobs} <span>{items.length}</span></h2>
              {items.length > 0 ? <>
                <FormField className="ws-search"><Icon name="search"/><input type="search" aria-label={copy.searchJobs} placeholder={copy.searchJobs} value={query} onChange={e => setQuery(e.target.value)}/></FormField>
                <div className="ws-rows">
                  {visible.map(item => {
                    const count = cases?.filter(review => review.job_id === item.id).length;
                    return <Button key={item.id} aria-current={selected === item.id} disabled={locked} onClick={() => choose(item.id)}>
                      <i><Icon name="jobs"/></i>
                      <span>{item.title}<small>{count === undefined ? copy.viewJob : count+" review"+(count === 1 ? "" : "s")}</small></span>
                      <Icon name="right"/>
                    </Button>;
                  })}
                  {!visible.length && <p>{copy.noMatchingJobs} <Button variant="text" onClick={() => setQuery("")}>{copy.clearSearch}</Button></p>}
                </div>
              </> : <div className="ws-empty"><i><Icon name="jobs"/></i><h3>{copy.noJobsYet}</h3><p>{copy.saveYourFirstJobToStartCollecting}</p></div>}
            </section>
            <div className="ws-detail">
              {items.length > 0 && <Button className="ws-back" disabled={locked} onClick={() => setDetail(false)}>{copy.allJobsDetail}</Button>}
              {job ? <section>
                <div className="ws-name"><h2 id="job-heading" tabIndex={-1}>{job.title}</h2></div>
                <p>{job.location || copy.locationUnspecified}</p>
                <p className="ws-criteria">{job.description || job.criteria}</p>
                <a className="ws-link" href={`/candidates?job=${job.id}`}>{copy.manageCandidates} <Arrow/></a>
              </section> : <form onSubmit={submit}>
                <h2>{copy.newJob}</h2>
                <FormField htmlFor="job-title">{copy.jobTitle}</FormField>
                <input id="job-title" name="title" maxLength={150} required placeholder={copy.eGDataAnalyst}/>
                <FormField htmlFor="job-location">{copy.location}</FormField>
                <input id="job-location" name="location" required maxLength={200} placeholder={copy.cityOrRemote}/>
                <FormField htmlFor="job-description">{copy.jobDescription}</FormField>
                <textarea id="job-description" name="description" required maxLength={10000} rows={4}/>
                <JobScreeningFields/>
                <Button variant="primary" disabled={locked}>{busy ? copy.saving : copy.saveJob} <Arrow/></Button>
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
    { label: copy.job, href: "/jobs", done: true },
    { label: copy.candidates, href: "/candidates" + context, done: rows.length > 0 },
    { label: copy.aiReview, href: "/reviews" + context, done: rows.some(row => typeof row.score === "number") },
    { label: copy.shortlist, href: "/reviews" + context + "#review-results", done: rows.some(row => row.shortlisted) },
    { label: copy.invitation, href: "/interviews" + context, done: rows.some(row => row.invitation_status === "accepted") },
  ];
  return <nav className="workflow-steps" aria-label={copy.recruitmentProgress}><ol>{steps.map((step, index) =>
    <li key={step.label}><a href={step.href} aria-current={stage === index + 1 ? "step" : undefined}>
      <span aria-hidden="true">{step.done && stage !== index + 1 ? "✓" : index + 1}</span>{step.label}{step.done && <span className="workflow-sr"> {copy.completed}</span>}
    </a></li>)}</ol></nav>;
}
