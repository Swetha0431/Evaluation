"use client";

import { useId, useState, type CSSProperties } from "react";
import type { Review } from "./review-panel";

import "./candidate-profile.css";

const tabs = ["Overview", "Skills", "Experience", "Interview", "Resume"] as const;
type Tab = typeof tabs[number];

function shortlistEvidence(job: string, requirements: NonNullable<Review["requirements"]>) {
  if (!requirements.length) return "This review has no saved requirement evidence. Check the original resume before making a shortlist decision.";

  const supported = requirements.filter(item => item.matched);
  const gaps = requirements.filter(item => !item.matched);
  const examples = (items: typeof requirements) => {
    const prioritized = [...items].sort((a, b) => Number(a.preferred === true) - Number(b.preferred === true));
    return new Intl.ListFormat("en", {style: "long", type: "conjunction"})
      .format(prioritized.slice(0, 3).map(item => item.requirement));
  };

  const strength = supported.length
    ? `For ${job}, the resume provides evidence for ${supported.length} of ${requirements.length} scored ${requirements.length === 1 ? "requirement" : "requirements"}. This includes ${examples(supported)}.`
    : `Screening found no supporting resume evidence for the scored requirements of ${job}.`;
  return gaps.length ? `${strength} Verify ${examples(gaps)} with the candidate.` : strength;
}

export default function CandidateCard({row, job, shortlisted, onShortlist, onDetails, onSaved}: {
  row: Review; job: string; shortlisted: boolean; onShortlist: () => Promise<void>;
  onDetails: () => void; onSaved: () => void;
}) {
  const [status, setStatus] = useState<Review["status"]>();
  const [tab, setTab] = useState<Tab>("Overview");
  const [history, setHistory] = useState<string[]>();
  const [historyState, setHistoryState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const id = useId();
  async function showTab(next: Tab) {
    setTab(next);
    if (next !== "Experience" || historyState === "loading" || historyState === "ready" || !hasScore) return;
    setHistoryState("loading");
    try {
      const response = await fetch(`/api/v1/reviews/${row.id}`);
      if (!response.ok) throw new Error();
      const lines = (await response.json()).evidence?.profile?.experience;
      setHistory(Array.isArray(lines) ? lines.filter(line => typeof line === "string") : []);
      setHistoryState("ready");
    } catch {
      setHistoryState("error");
    }
  }
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function save(action: "shortlist" | "reviewed" | "correction" | "reject") {
    setBusy(true);
    setMessage("");
    try {
      if (action === "shortlist") await onShortlist();
      else if (action === "reject") {
        const response = await fetch(`/api/v1/reviews/${row.id}/rejection`, {
          method: "PUT", headers: {"Content-Type": "application/json"},
          body: JSON.stringify({rejected: true}),
        });
        if (!response.ok) throw new Error();
        onSaved();
      } else {
        const response = await fetch(`/api/v1/reviews/${row.id}`, {
          method: "PATCH", headers: {"Content-Type": "application/json"},
          body: JSON.stringify({status: action}),
        });
        if (!response.ok) throw new Error();
        setStatus(action);
        onSaved();
      }
      setMessage("Saved.");
    } catch {
      setMessage("Could not save. Try again.");
    } finally {
      setBusy(false);
    }
  }
  const current = status ?? row.status;
  const label = {matched: "Evidence match", not_matched: "Needs follow-up", pending: "Screening pending",
    staged: "Ready for screening", failed: "Screening failed", insufficient_evidence: "Insufficient evidence"}[row.decision ?? "pending"];
  const hasScore = typeof row.score === "number" && !row.legacy_score;
  const scored = hasScore && !row.screening_active;
  const criteria = row.requirements?.length ? row.requirements : [
    ...(row.matched ?? []).map(requirement => ({requirement, matched: true, excerpt: "", preferred: undefined})),
    ...(row.missing ?? []).map(requirement => ({requirement, matched: false, excerpt: "", preferred: undefined})),
  ];
  const supported = criteria.filter(item => item.matched);
  const gaps = criteria.filter(item => !item.matched);
  const name = row.candidate_name || `Resume #${row.id}`;
  const initials = row.candidate_name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "R";
  const screening = row.screening_active ? "Screening in progress" : row.legacy_score ? "Re-screen needed" : label;
  const years = row.experience?.stated_years;
  const availableTabs: readonly Tab[] = scored ? tabs : tabs.filter(value => value === "Overview" || value === "Resume");
  const active = availableTabs.includes(tab) ? tab : "Overview";
  return <article className="candidate-profile">
    <header className="cp-header"><span className="cp-avatar" aria-hidden="true">{initials}</span>
      <div><h2>{name}</h2><p>{job}</p></div>
      <span className="cp-status">{shortlisted ? "Shortlisted" : current === "reviewed" ? "Reviewed" : current === "correction" ? "Correction requested" : screening}</span>
    </header>
    {scored && years != null && <p className="cp-meta">{years} years of stated experience</p>}
    <section className="cp-alignment">
      {scored && <div className="cp-ring" style={{"--coverage": `${row.score}%`} as CSSProperties}><strong>{row.score}%</strong></div>}
      <div><h3>Requirement coverage</h3>
      {row.screening_active ? <p role="status"><span className="screening-spinner"/> Checking resume against job requirements…</p> :
        <p>{row.legacy_score ? "Update the matching keywords and re-screen this resume for current evidence." : row.explanation || (scored ? label : screening)}</p>}
      </div>
    </section>
    {scored && <dl className="cp-counts">{[["Requirements", criteria.length], ["Supported", supported.length], ["Unverified", gaps.length]].map(([title, count]) =>
      <div key={title}><dt>{title}</dt><dd>{count}</dd></div>)}</dl>}
    <div className="cp-tabs" role="tablist" aria-label="Candidate details">{availableTabs.map((item, index) =>
      <button key={item} id={id + item} role="tab" aria-selected={active === item} tabIndex={active === item ? 0 : -1} aria-controls={id + "panel"}
        onClick={() => void showTab(item)} onKeyDown={event => {
          const last = availableTabs.length - 1;
          const next = {ArrowLeft: (index + last) % availableTabs.length, ArrowRight: (index + 1) % availableTabs.length, Home: 0, End: last}[event.key];
          if (next === undefined) return;
          event.preventDefault();
          document.getElementById(id + availableTabs[next])?.focus();
          void showTab(availableTabs[next]);
        }}>{item}</button>)}</div>
    <section className="cp-panel" role="tabpanel" id={id + "panel"} aria-labelledby={id + active} tabIndex={0}>
      {active === "Overview" && (scored ? <>
        <h3>Shortlist evidence</h3>
        <p>{shortlistEvidence(job, criteria)}</p>
        {row.ai_summary?.trim() && <><h3 className="cp-ai-summary">AI candidate summary</h3><p>{row.ai_summary}</p></>}
        <div className="cp-columns">{[supported, gaps].map((items, index) => <section key={index}>
          <h3>{index ? "Needs verification" : "Supported by the resume"}</h3>
          {items.length ? <ul>{items.slice(0, 3).map(item => <li key={item.requirement}>{item.requirement}</li>)}</ul> :
            <p>{index ? "All listed requirements have evidence." : "No supporting evidence found."}</p>}
        </section>)}</div>
        {Math.max(supported.length, gaps.length) > 3 && <button onClick={() => void showTab("Skills")}>View all requirements</button>}
      </> : <p>{row.decision === "staged" ? "Use Start AI review to queue this resume." : "Requirement details appear when a current screening result is available."}</p>)}
      {active === "Skills" && <><h3>Requirement evidence</h3>
        <ul className="cp-evidence">{criteria.map(item => <li key={item.requirement}><strong>{item.requirement}</strong>
          <small>{item.preferred !== undefined && (item.preferred ? "Preferred · " : "Required · ")}{item.matched ? "Supported" : "Unverified"}</small>
          {item.excerpt && <blockquote>{item.excerpt}</blockquote>}</li>)}</ul></>}
      {active === "Experience" && <><h3>Experience in the resume</h3>
        <p>{years == null ? "Duration needs verification." : `${years} years stated in the resume.`}
          {row.experience?.minimum != null && ` Minimum ${row.experience.minimum} years.`}
          {row.experience?.target_maximum != null && ` Target maximum ${row.experience.target_maximum} years.`}</p>
        {historyState === "loading" && <p role="status"><span className="screening-spinner"/> Loading experience…</p>}
        {historyState === "error" && <p role="alert">Experience could not be loaded. <button onClick={() => void showTab("Experience")}>Retry</button></p>}
        {historyState === "ready" && (history?.length ? <ul>{history.map((line, index) => <li key={index}>{line}</li>)}</ul> : <p>No experience entries extracted.</p>)}</>}
      {active === "Interview" && <><h3>Suggested interview question</h3><p>{row.followup || "No question has been recorded for this candidate."}</p></>}
      {active === "Resume" && <><h3>Original resume</h3>{row.resume_downloadable ? <a href={`/api/v1/reviews/${row.id}/resume`}>Download resume</a> : <p>The original file is unavailable.</p>}</>}
    </section>
    <footer className="cp-actions">
      {shortlisted ? <a className="rw-primary" href={`/interviews?job=${row.job_id}`}>Open interview</a> :
        <button className="rw-primary" disabled={busy} onClick={() => void save("shortlist")}>Shortlist</button>}
      <button onClick={onDetails}>Reviewer notes</button>
      <details><summary>More actions</summary><div>
        {shortlisted && <button disabled={busy} onClick={() => void save("shortlist")}>Remove from shortlist</button>}
        <button disabled={busy || current === "reviewed"} onClick={() => void save("reviewed")}>Mark reviewed</button>
        <button disabled={busy} onClick={() => { if (window.confirm("Reject this candidate for this job? You can reopen the decision from Rejected.")) void save("reject"); }}>Reject</button>
      </div></details>
    </footer>
    {busy && <p role="status"><span className="screening-spinner"/> Saving review…</p>}
    {message && <p role="status">{message}</p>}
  </article>;
}
