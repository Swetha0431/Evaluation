"use client";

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
    const response = await fetch(`/api/v1/reviews/${row.id}/shortlist`, {
      method: "PUT", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({shortlisted: selected}),
    });
    if (!response.ok) throw new Error("Shortlist could not be saved.");
    await onChanged?.();
    setShortlist(previous => ({...previous, [row.id]: selected}));
  }
  const [filter, setFilter] = useState("all"); const [query, setQuery] = useState("");
  const [sort, setSort] = useState("coverage");
  const [selectedId, setSelectedId] = useState<number>();
  const [page, setPage] = useState(0);
  const [active, setActive] = useState<Review | null>(null);
  const rows = useMemo(() => reviews.filter(item => !item.rejected && (filter === "all" || (filter === "shortlisted" && isShortlisted(item)) || item.status === filter || item.decision === filter) && (!query || `${item.candidate_name ?? ""} Resume #${item.id} ${jobs.find(job => job.id === item.job_id)?.title ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()))), [reviews, filter, query, jobs, shortlist]);
  const ordered = useMemo(() => sort === "coverage"
    ? [...rows].sort((a, b) => (b.legacy_score ? -1 : b.score ?? -1) - (a.legacy_score ? -1 : a.score ?? -1))
    : rows, [rows, sort]);
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rows.length / 25) - 1));
  const jobName = (id: number) => jobs.find(job => job.id === id)?.title ?? "Removed job";
  const visible = ordered.slice(currentPage * 25, (currentPage + 1) * 25);
  const selected = visible.find(row => row.id === selectedId) ?? visible[0];
  const reviewed = reviews.filter(row => row.status === "reviewed").length;
  const awaiting = reviews.filter(row => typeof row.score === "number" && row.status === "ready").length;
  return <div className="review-page review-workbench">
    <div className="review-heading">
      <div><h1>Candidate reviews</h1><p>{jobTitle ?? "All roles"}</p></div>
      {!aiReady && <span className="ai-pending">Screening unavailable</span>}
    </div>
    <dl className="review-overview">
      <div><dt>Candidates</dt><dd>{reviews.length}</dd></div>
      <div><dt>Awaiting review</dt><dd>{awaiting}</dd></div>
      <div><dt>Reviewed</dt><dd>{reviewed}</dd></div>
      <div><dt>Shortlisted</dt><dd>{reviews.filter(isShortlisted).length}</dd></div>
      <div><dt>Screening</dt><dd>{reviews.filter(row => row.screening_active).length}</dd></div>
    </dl>
    {pending && <p className="screening-status" role="status"><span className="screening-spinner" aria-hidden="true"/> Screening in progress. Results update automatically.</p>}
    <div className="review-workbench-grid" id="review-results">
      <section className="review-queue" aria-labelledby="review-queue-title">
        <h2 id="review-queue-title">Candidates <span>{ordered.length}</span></h2>
        <label className="review-queue-search"><span>Search candidates</span><input type="search"
          value={query} onChange={event => {setQuery(event.target.value); setPage(0);}}
          placeholder="Name, resume ID, or role"/></label>
        <div className="review-queue-filters">
          <label>Status<select value={filter} onChange={event => {setFilter(event.target.value); setPage(0);}}>
            <option value="all">All candidates</option><option value="staged">Ready for screening</option>
            <option value="pending">Screening pending</option><option value="failed">Screening failed</option>
            <option value="insufficient_evidence">Insufficient evidence</option><option value="shortlisted">Shortlisted</option>
            <option value="matched">Evidence match</option><option value="not_matched">Needs follow-up</option>
            <option value="ready">Ready for review</option><option value="reviewed">Reviewed</option>
            <option value="correction">Needs correction</option>
          </select></label>
          <label>Sort by<select value={sort} onChange={event => {setSort(event.target.value); setPage(0);}}>
            <option value="recent">Most recent</option><option value="coverage">Highest coverage</option>
          </select></label>
        </div>
        {visible.length ? <ul className="review-queue-list">{visible.map(row =>
          <li key={row.id}><button type="button" aria-current={selected?.id === row.id ? "true" : undefined}
            onClick={() => {
              setSelectedId(row.id);
              requestAnimationFrame(() => document.getElementById("selected-review")?.focus());
            }}>
            <div className="review-queue-heading"><strong>{row.candidate_name || `Resume #${row.id}`}</strong>
              {typeof row.score === "number" && !row.legacy_score && <small>{row.score}% coverage</small>}
            </div>
            <span>{jobName(row.job_id)}{isShortlisted(row) ? " · Shortlisted" : ""}</span>
            {typeof row.score === "number" && !row.legacy_score ? <span className="review-queue-score">
              <meter min={0} max={100} value={row.score} aria-label="Requirement evidence coverage"/>
            </span> : <span>{row.screening_active ? "Screening in progress" : row.legacy_score ? "Re-screen needed" : row.decision === "failed" ? "Screening failed" : row.decision === "insufficient_evidence" ? "Insufficient evidence" : "Awaiting screening"}</span>}
          </button></li>)}</ul> : <p role="status">No candidates match this view.</p>}
        {ordered.length > 25 && <nav className="review-pages" aria-label="Review pages">
          <button disabled={!currentPage} onClick={() => setPage(currentPage - 1)}>Previous</button>
          <span>{currentPage + 1} of {Math.ceil(ordered.length / 25)}</span>
          <button disabled={(currentPage + 1) * 25 >= ordered.length} onClick={() => setPage(currentPage + 1)}>Next</button>
        </nav>}
      </section>
      <section className="review-selected" aria-label="Selected candidate" tabIndex={-1} id="selected-review">
        {selected ? <CandidateCard key={selected.id} row={selected} job={jobName(selected.job_id)}
          shortlisted={isShortlisted(selected)} onShortlist={() => toggleShortlist(selected)}
          onDetails={() => setActive(selected)} onSaved={() => onChanged ? void onChanged() : router.refresh()} />
          : <div className="review-empty"><h2>No candidate selected</h2><p>{reviews.length ? "Try another search or status." : "Upload resumes to start reviewing."}</p>
            {!reviews.length && <a href="/candidates">Open Candidates</a>}</div>}
      </section>
    </div>
    {active && <ReviewDetail review={active} shortlisted={isShortlisted(active)} onShortlist={() => toggleShortlist(active)} jobName={jobName(active.job_id)} onClose={() => setActive(null)} onSaved={status => { setActive({...active,status}); setFilter("all"); if (onChanged) void onChanged(); else router.refresh(); }} />}
  </div>;
}

function ReviewDetail({review,jobName,onClose,onSaved,shortlisted,onShortlist}:{shortlisted:boolean;onShortlist:()=>Promise<void>;review:Review;jobName:string;onClose:()=>void;onSaved:(status:Review["status"])=>void}) {
  const [notes,setNotes]=useState(""); const [saving,setSaving]=useState(false); const [error,setError]=useState(""); const [detail,setDetail]=useState<any>(null);
  useEffect(() => { fetch(`/api/v1/reviews/${review.id}`).then(response => response.ok ? response.json() : null).then(data => { if (!data) throw new Error(); setDetail(data); setNotes(data?.notes ?? ""); }).catch(() => setError("Review could not be loaded.")); }, [review.id]);
  async function save(status:"reviewed"|"correction") { setSaving(true);setError(""); try { const response=await fetch(`/api/v1/reviews/${review.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status,notes})}); if(!response.ok) throw new Error(); onSaved(status); onClose(); } catch { setError("Could not save this review. Try again."); } finally { setSaving(false); } }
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
      <div><h2 id="review-detail-title">{review.candidate_name || `Resume #${review.id}`}</h2><p>{jobName}</p></div>
      <button type="button" autoFocus onClick={onClose} aria-label="Close review">×</button>
    </header>
    <div className="review-dialog-content" aria-busy={!detail && !error}>
      {!detail && !error && <p role="status"><span className="screening-spinner"/> Loading evidence…</p>}
      {legacy ? <p>Set matching keywords and re-screen to see current evidence.</p> : evidence && <>
        <section className="review-reason">
          <h3>{typeof evidence.score === "number" ? `${evidence.score}% requirement coverage` : "Screening result"}</h3>
          <p>{evidence.explanation ?? "Analysis is still pending."}</p>
        </section>
        <div className="review-evidence-grid">
          <section><h3>Supporting excerpts</h3>
            {supported.length ? <ul>{supported.map((item: RequirementEvidence) => <li key={item.requirement}>
              <strong>{item.requirement}</strong><blockquote>{item.excerpt}</blockquote>
            </li>)}</ul> : <p>No supporting excerpts available.</p>}
          </section>
          <section><h3>Needs verification</h3>
            {missing.length ? <ul>{missing.map((term: string) => <li key={term}>{term}</li>)}</ul> : <p>No outstanding criteria listed.</p>}
          </section>
        </div>
        {!!evidence.profile && <details className="review-followup"><summary>Extracted candidate profile</summary>
          {(["skills", "experience", "education"] as const).map(section => <section key={section}>
            <h4>{section[0].toUpperCase() + section.slice(1)}</h4>
            {evidence.profile[section]?.length ? <ul>{evidence.profile[section].map((line: string, index: number) => <li key={index}>{line}</li>)}</ul> : <p>No entries extracted.</p>}
          </section>)}
        </details>}
        {evidence.followup && <details className="review-followup"><summary>Suggested interview question</summary><p>{evidence.followup}</p></details>}
      </>}
      <label className="notes-label" htmlFor="review-notes">Reviewer notes</label>
      <textarea id="review-notes" value={notes} onChange={event=>setNotes(event.target.value)} maxLength={2000} rows={4} disabled={!detail || saving}/>
      {error && <p role="alert" className="review-error">{error}</p>}
    </div>
    <footer className="review-detail-actions">
      <button disabled={saving} aria-pressed={shortlisted} onClick={async () => {
        setSaving(true); setError("");
        try { await onShortlist(); } catch { setError("Could not update shortlist. Try again."); }
        finally { setSaving(false); }
      }}>{shortlisted ? "Remove from shortlist" : "Shortlist"}</button>
      <button disabled={saving || !detail} onClick={()=>save("correction")} className="correction-button">Request correction</button>
      <button disabled={saving || !detail} onClick={()=>save("reviewed")} className="complete-button">{saving ? "Saving…" : "Mark reviewed"}</button>
    </footer>
  </dialog>;
}
