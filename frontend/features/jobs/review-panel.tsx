"use client";
import { resumeLabel } from "../../constants/text/common";
import { text as copy } from "../../constants/text/review-panel";
import { Spinner, CoverageMeter } from "../../components/ui/indicators";
import { Button } from "../../components/ui/actions";
import { FormField } from "../../components/ui/form-field";

import { getReview, setShortlisted, updateReview } from "../../api/reviews";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import CandidateCard from "./candidate-card";
import type { Job } from "./workspace";

export type RequirementEvidence = {requirement: string; matched: boolean; preferred?: boolean; excerpt: string};

export type Review = { id: number; job_id: number; resume_downloadable?: boolean; legacy_score?: boolean; status: "pending" | "ready" | "reviewed" | "correction"; uploaded: string; shortlisted?: boolean; rejected?: boolean; decided_at?: string; decided_by?: string; rejection_email_status?: string; rejection_email_updated_at?: string; invitation_status?: string; decision?: "matched" | "not_matched" | "pending" | "staged" | "failed" | "insufficient_evidence"; screening_active?: boolean; score?: number; experience?: { stated_years: number | null; minimum?: number; target_maximum?: number }; requirements?: RequirementEvidence[]; candidate_name?: string; explanation?: string; ai_summary?: string; matched?: string[]; missing?: string[]; followup?: string };

export default function ReviewPanel({ jobs, reviews, aiReady, onChanged, jobTitle }: { jobs: Job[]; reviews: Review[]; aiReady: boolean; onChanged?: () => Promise<void>; jobTitle?: string }) {
  const router = useRouter();
  const pending = reviews.some(row => row.screening_active);
  useEffect(() => {
    if (!pending || onChanged) return;
    const timer = window.setInterval(() => router.refresh(), 4000);
    return () => window.clearInterval(timer);
  }, [pending, router, onChanged]);
  const [shortlist, setShortlist] = useState<Record<number, boolean>>({});
  const isShortlisted = (row: Review) => shortlist[row.id] ?? Boolean(row.shortlisted);
  async function toggleShortlist(row: Review) {
    const selected = !isShortlisted(row);
    const response = await setShortlisted(row.id, selected);
    if (!response.ok) throw new Error(copy.shortlistCouldNotBeSaved);
    await onChanged?.();
    setShortlist(previous => ({...previous, [row.id]: selected}));
  }
  const [filter, setFilter] = useState("all"); const [query, setQuery] = useState("");
  const [sort, setSort] = useState("coverage");
  const [selectedId, setSelectedId] = useState<number>();
  const [page, setPage] = useState(0);
  const [active, setActive] = useState<Review | null>(null);
  const rows = useMemo(() => reviews.filter(item => !item.rejected && (filter === "all" || (filter === "shortlisted" && isShortlisted(item)) || item.status === filter || item.decision === filter) && (!query || `${item.candidate_name ?? ""} ${resumeLabel(item.id)} ${jobs.find(job => job.id === item.job_id)?.title ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()))), [reviews, filter, query, jobs, shortlist]);
  const ordered = useMemo(() => sort === "coverage"
    ? [...rows].sort((a, b) => (b.legacy_score ? -1 : b.score ?? -1) - (a.legacy_score ? -1 : a.score ?? -1))
    : rows, [rows, sort]);
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rows.length / 25) - 1));
  const jobName = (id: number) => jobs.find(job => job.id === id)?.title ?? copy.removedJob;
  const visible = ordered.slice(currentPage * 25, (currentPage + 1) * 25);
  const selected = visible.find(row => row.id === selectedId) ?? visible[0];
  const reviewed = reviews.filter(row => row.status === "reviewed").length;
  const awaiting = reviews.filter(row => typeof row.score === "number" && row.status === "ready").length;
  return <div className="review-page review-workbench">
    <div className="review-heading">
      <div><h1>{copy.candidateReviews}</h1><p>{jobTitle ?? copy.allRoles}</p></div>
      {!aiReady && <span className="ai-pending">{copy.screeningUnavailable}</span>}
    </div>
    <dl className="review-overview">
      <div><dt>{copy.candidates}</dt><dd>{reviews.length}</dd></div>
      <div><dt>{copy.awaitingReview}</dt><dd>{awaiting}</dd></div>
      <div><dt>{copy.reviewed}</dt><dd>{reviewed}</dd></div>
      <div><dt>{copy.shortlisted}</dt><dd>{reviews.filter(isShortlisted).length}</dd></div>
      <div><dt>{copy.screening}</dt><dd>{reviews.filter(row => row.screening_active).length}</dd></div>
    </dl>
    {pending && <p className="screening-status" role="status"><Spinner/> {copy.screeningInProgressResultsUpdateAutomatically}</p>}
    <div className="review-workbench-grid" id="review-results">
      <section className="review-queue" aria-labelledby="review-queue-title">
        <h2 id="review-queue-title">{copy.candidates} <span>{ordered.length}</span></h2>
        <FormField className="review-queue-search"><span>{copy.searchCandidates}</span><input type="search"
          value={query} onChange={event => {setQuery(event.target.value); setPage(0);}}
          placeholder={copy.nameResumeIdOrRole}/></FormField>
        <div className="review-queue-filters">
          <FormField>{copy.status}<select value={filter} onChange={event => {setFilter(event.target.value); setPage(0);}}>
            <option value="all">{copy.allCandidates}</option><option value="staged">{copy.readyForScreening}</option>
            <option value="pending">{copy.screeningPending}</option><option value="failed">{copy.screeningFailed}</option>
            <option value="insufficient_evidence">{copy.insufficientEvidence}</option><option value="shortlisted">{copy.shortlisted}</option>
            <option value="matched">{copy.evidenceMatch}</option><option value="not_matched">{copy.needsFollowUp}</option>
            <option value="ready">{copy.readyForReview}</option><option value="reviewed">{copy.reviewed}</option>
            <option value="correction">{copy.needsCorrection}</option>
          </select></FormField>
          <FormField>{copy.sortBy}<select value={sort} onChange={event => {setSort(event.target.value); setPage(0);}}>
            <option value="recent">{copy.mostRecent}</option><option value="coverage">{copy.highestCoverage}</option>
          </select></FormField>
        </div>
        {visible.length ? <ul className="review-queue-list">{visible.map(row =>
          <li key={row.id}><Button type="button" aria-current={selected?.id === row.id ? "true" : undefined}
            onClick={() => {
              setSelectedId(row.id);
              requestAnimationFrame(() => document.getElementById("selected-review")?.focus());
            }}>
            <div className="review-queue-heading"><strong>{row.candidate_name || resumeLabel(row.id)}</strong>
              {typeof row.score === "number" && !row.legacy_score && <small>{row.score}{copy.coverage}</small>}
            </div>
            <span>{jobName(row.job_id)}{isShortlisted(row) ? " · Shortlisted" : ""}</span>
            {typeof row.score === "number" && !row.legacy_score ? <span className="review-queue-score">
              <CoverageMeter value={row.score} label={copy.requirementEvidenceCoverage}/>
            </span> : <span>{row.screening_active ? copy.screeningInProgress : row.legacy_score ? copy.reScreenNeeded : row.decision === "failed" ? copy.screeningFailed : row.decision === "insufficient_evidence" ? copy.insufficientEvidence : copy.awaitingScreening}</span>}
          </Button></li>)}</ul> : <p role="status">{copy.noCandidatesMatchThisView}</p>}
        {ordered.length > 25 && <nav className="review-pages" aria-label={copy.reviewPages}>
          <Button disabled={!currentPage} onClick={() => setPage(currentPage - 1)}>{copy.previous}</Button>
          <span>{currentPage + 1} {copy.of} {Math.ceil(ordered.length / 25)}</span>
          <Button disabled={(currentPage + 1) * 25 >= ordered.length} onClick={() => setPage(currentPage + 1)}>{copy.next}</Button>
        </nav>}
      </section>
      <section className="review-selected" aria-label={copy.selectedCandidate} tabIndex={-1} id="selected-review">
        {selected ? <CandidateCard key={selected.id} row={selected} job={jobName(selected.job_id)}
          shortlisted={isShortlisted(selected)} onShortlist={() => toggleShortlist(selected)}
          onDetails={() => setActive(selected)} onSaved={() => onChanged ? void onChanged() : router.refresh()} />
          : <div className="review-empty"><h2>{copy.noCandidateSelected}</h2><p>{reviews.length ? copy.tryAnotherSearchOrStatus : copy.uploadResumesToStartReviewing}</p>
            {!reviews.length && <a href="/candidates">{copy.openCandidates}</a>}</div>}
      </section>
    </div>
    {active && <ReviewDetail review={active} shortlisted={isShortlisted(active)} onShortlist={() => toggleShortlist(active)} jobName={jobName(active.job_id)} onClose={() => setActive(null)} onSaved={status => { setActive({...active,status}); setFilter("all"); if (onChanged) void onChanged(); else router.refresh(); }} />}
  </div>;
}

function ReviewDetail({review,jobName,onClose,onSaved,shortlisted,onShortlist}:{shortlisted:boolean;onShortlist:()=>Promise<void>;review:Review;jobName:string;onClose:()=>void;onSaved:(status:Review["status"])=>void}) {
  const [notes,setNotes]=useState(""); const [saving,setSaving]=useState(false); const [error,setError]=useState(""); const [detail,setDetail]=useState<any>(null);
  useEffect(() => { getReview(review.id).then(response => response.ok ? response.json() : null).then(data => { if (!data) throw new Error(); setDetail(data); setNotes(data?.notes ?? ""); }).catch(() => setError(copy.reviewCouldNotBeLoaded)); }, [review.id]);
  async function save(status:"reviewed"|"correction") { setSaving(true);setError(""); try { const response=await updateReview(review.id, status, notes); if(!response.ok) throw new Error(); onSaved(status); onClose(); } catch { setError(copy.couldNotSaveThisReviewTryAgain); } finally { setSaving(false); } }
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  const evidence = detail?.evidence;
  const legacy = review.legacy_score || detail?.legacy_score;
  const supported = (evidence?.evidence ?? []).filter((item: RequirementEvidence) => item.matched);
  const missing = evidence?.missing ?? [];
  return <dialog ref={dialog} className="review-dialog" aria-labelledby="review-detail-title" onCancel={event => {
    event.preventDefault();
    onClose();
  }}>
    <header className="review-dialog-header">
      <div><h2 id="review-detail-title">{review.candidate_name || resumeLabel(review.id)}</h2><p>{jobName}</p></div>
      <Button type="button" autoFocus onClick={onClose} aria-label={copy.closeReview}>×</Button>
    </header>
    <div className="review-dialog-content" aria-busy={!detail && !error}>
      {!detail && !error && <p role="status"><Spinner/> {copy.loadingEvidence}</p>}
      {legacy ? <p>{copy.setMatchingKeywordsAndReScreenTo}</p> : evidence && <>
        <section className="review-reason">
          <h3>{typeof evidence.score === "number" ? copy.scoreCoverage(evidence.score) : copy.screeningResult}</h3>
          <p>{evidence.explanation ?? copy.analysisIsStillPending}</p>
        </section>
        <div className="review-evidence-grid">
          <section><h3>{copy.supportingExcerpts}</h3>
            {supported.length ? <ul>{supported.map((item: RequirementEvidence) => <li key={item.requirement}>
              <strong>{item.requirement}</strong><blockquote>{item.excerpt}</blockquote>
            </li>)}</ul> : <p>{copy.noSupportingExcerptsAvailable}</p>}
          </section>
          <section><h3>{copy.needsVerification}</h3>
            {missing.length ? <ul>{missing.map((term: string) => <li key={term}>{term}</li>)}</ul> : <p>{copy.noOutstandingCriteriaListed}</p>}
          </section>
        </div>
        {!!evidence.profile && <details className="review-followup"><summary>{copy.extractedCandidateProfile}</summary>
          {(["skills", "experience", "education"] as const).map(section => <section key={section}>
            <h4>{section[0].toUpperCase() + section.slice(1)}</h4>
            {evidence.profile[section]?.length ? <ul>{evidence.profile[section].map((line: string, index: number) => <li key={index}>{line}</li>)}</ul> : <p>{copy.noEntriesExtracted}</p>}
          </section>)}
        </details>}
        {evidence.followup && <details className="review-followup"><summary>{copy.suggestedInterviewQuestion}</summary><p>{evidence.followup}</p></details>}
      </>}
      <FormField className="notes-label" htmlFor="review-notes">{copy.reviewerNotes}</FormField>
      <textarea id="review-notes" value={notes} onChange={event=>setNotes(event.target.value)} maxLength={2000} rows={4} disabled={!detail || saving}/>
      {error && <p role="alert" className="review-error">{error}</p>}
    </div>
    <footer className="review-detail-actions">
      <Button disabled={saving} aria-pressed={shortlisted} onClick={async () => {
        setSaving(true); setError("");
        try { await onShortlist(); } catch { setError(copy.couldNotUpdateShortlistTryAgain); }
        finally { setSaving(false); }
      }}>{shortlisted ? copy.removeFromShortlist : copy.shortlist}</Button>
      <Button disabled={saving || !detail} onClick={()=>save("correction")} className="correction-button">{copy.requestCorrection}</Button>
      <Button disabled={saving || !detail} onClick={()=>save("reviewed")} className="complete-button">{saving ? copy.saving : copy.markReviewed}</Button>
    </footer>
  </dialog>;
}
