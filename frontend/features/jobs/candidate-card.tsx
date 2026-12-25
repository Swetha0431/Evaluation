"use client";
import { resumeLabel } from "../../constants/text/common";
import { describeEvidence, text as copy } from "../../constants/text/candidate-card";
import { Spinner, StatusBadge, CoverageRing } from "../../components/ui/indicators";
import { Button, ButtonLink } from "../../components/ui/actions";
import { Card } from "../../components/ui/card";

import { getReview, setRejected, updateReview } from "../../api/reviews";
import { endpoints } from "../../api/endpoints";

import { useId, useState } from "react";
import type { Review } from "./review-panel";

import "./candidate-profile.css";

const tabs = [copy.overview, copy.skills, copy.experience, copy.interview, copy.resume] as const;
type Tab = typeof tabs[number];

function shortlistEvidence(job: string, requirements: NonNullable<Review["requirements"]>) {
  if (!requirements.length) return copy.thisReviewHasNoSavedRequirementEvidence;

  const supported = requirements.filter(item => item.matched);
  const gaps = requirements.filter(item => !item.matched);
  const examples = (items: typeof requirements) => {
    const prioritized = [...items].sort((a, b) => Number(a.preferred === true) - Number(b.preferred === true));
    return new Intl.ListFormat("en", {style: "long", type: "conjunction"})
      .format(prioritized.slice(0, 3).map(item => item.requirement));
  };

  return describeEvidence(job, supported.length, requirements.length, examples(supported), examples(gaps));
}

export default function CandidateCard({row, job, shortlisted, onShortlist, onDetails, onSaved}: {
  row: Review; job: string; shortlisted: boolean; onShortlist: () => Promise<void>;
  onDetails: () => void; onSaved: () => void;
}) {
  const [status, setStatus] = useState<Review["status"]>();
  const [tab, setTab] = useState<Tab>(copy.overview);
  const [history, setHistory] = useState<string[]>();
  const [historyState, setHistoryState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const id = useId();
  async function showTab(next: Tab) {
    setTab(next);
    if (next !== copy.experience || historyState === "loading" || historyState === "ready" || !hasScore) return;
    setHistoryState("loading");
    try {
      const response = await getReview(row.id);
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
        const response = await setRejected(row.id, true);
        if (!response.ok) throw new Error();
        onSaved();
      } else {
        const response = await updateReview(row.id, action);
        if (!response.ok) throw new Error();
        setStatus(action);
        onSaved();
      }
      setMessage(copy.saved);
    } catch {
      setMessage(copy.couldNotSaveTryAgain);
    } finally {
      setBusy(false);
    }
  }
  const current = status ?? row.status;
  const label = {matched: copy.evidenceMatch, not_matched: copy.needsFollowUp, pending: copy.screeningPending,
    staged: copy.readyForScreening, failed: copy.screeningFailed, insufficient_evidence: copy.insufficientEvidence}[row.decision ?? "pending"];
  const hasScore = typeof row.score === "number" && !row.legacy_score;
  const scored = hasScore && !row.screening_active;
  const criteria = row.requirements?.length ? row.requirements : [
    ...(row.matched ?? []).map(requirement => ({requirement, matched: true, excerpt: "", preferred: undefined})),
    ...(row.missing ?? []).map(requirement => ({requirement, matched: false, excerpt: "", preferred: undefined})),
  ];
  const supported = criteria.filter(item => item.matched);
  const gaps = criteria.filter(item => !item.matched);
  const name = row.candidate_name || resumeLabel(row.id);
  const initials = row.candidate_name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "R";
  const screening = row.screening_active ? copy.screeningInProgress : row.legacy_score ? copy.reScreenNeeded : label;
  const years = row.experience?.stated_years;
  const availableTabs: readonly Tab[] = scored ? tabs : tabs.filter(value => value === copy.overview || value === copy.resume);
  const active = availableTabs.includes(tab) ? tab : copy.overview;
  return <Card as="article" className="candidate-profile">
    <header className="cp-header"><span className="cp-avatar" aria-hidden="true">{initials}</span>
      <div><h2>{name}</h2><p>{job}</p></div>
      <StatusBadge>{shortlisted ? copy.shortlisted : current === "reviewed" ? copy.reviewed : current === "correction" ? copy.correctionRequested : screening}</StatusBadge>
    </header>
    {scored && years != null && <p className="cp-meta">{years} {copy.yearsOfStatedExperience}</p>}
    <section className="cp-alignment">
      {scored && <CoverageRing value={row.score!}/>}
      <div><h3>{copy.requirementCoverage}</h3>
      {row.screening_active ? <p role="status"><Spinner/> {copy.checkingResumeAgainstJobRequirements}</p> :
        <p>{row.legacy_score ? copy.updateTheMatchingKeywordsAndReScreen : row.explanation || (scored ? label : screening)}</p>}
      </div>
    </section>
    {scored && <dl className="cp-counts">{[[copy.requirements, criteria.length], [copy.supported, supported.length], [copy.unverified, gaps.length]].map(([title, count]) =>
      <div key={title}><dt>{title}</dt><dd>{count}</dd></div>)}</dl>}
    <div className="cp-tabs" role="tablist" aria-label={copy.candidateDetails}>{availableTabs.map((item, index) =>
      <Button key={item} id={id + item} role="tab" aria-selected={active === item} tabIndex={active === item ? 0 : -1} aria-controls={id + "panel"}
        onClick={() => void showTab(item)} onKeyDown={event => {
          const last = availableTabs.length - 1;
          const next = {ArrowLeft: (index + last) % availableTabs.length, ArrowRight: (index + 1) % availableTabs.length, Home: 0, End: last}[event.key];
          if (next === undefined) return;
          event.preventDefault();
          document.getElementById(id + availableTabs[next])?.focus();
          void showTab(availableTabs[next]);
        }}>{item}</Button>)}</div>
    <section className="cp-panel" role="tabpanel" id={id + "panel"} aria-labelledby={id + active} tabIndex={0}>
      {active === copy.overview && (scored ? <>
        <h3>{copy.shortlistEvidence}</h3>
        <p>{shortlistEvidence(job, criteria)}</p>
        {row.ai_summary?.trim() && <><h3 className="cp-ai-summary">{copy.aiCandidateSummary}</h3><p>{row.ai_summary}</p></>}
        <div className="cp-columns">{[supported, gaps].map((items, index) => <section key={index}>
          <h3>{index ? copy.needsVerification : copy.supportedByTheResume}</h3>
          {items.length ? <ul>{items.slice(0, 3).map(item => <li key={item.requirement}>{item.requirement}</li>)}</ul> :
            <p>{index ? copy.allListedRequirementsHaveEvidence : copy.noSupportingEvidenceFound}</p>}
        </section>)}</div>
        {Math.max(supported.length, gaps.length) > 3 && <Button onClick={() => void showTab(copy.skills)}>{copy.viewAllRequirements}</Button>}
      </> : <p>{row.decision === "staged" ? copy.useStartAiReviewToQueueThis : copy.requirementDetailsAppearWhenACurrentScreening}</p>)}
      {active === copy.skills && <><h3>{copy.requirementEvidence}</h3>
        <ul className="cp-evidence">{criteria.map(item => <li key={item.requirement}><strong>{item.requirement}</strong>
          <small>{item.preferred !== undefined && (item.preferred ? copy.preferred : copy.required)}{item.matched ? copy.supported : copy.unverified}</small>
          {item.excerpt && <blockquote>{item.excerpt}</blockquote>}</li>)}</ul></>}
      {active === copy.experience && <><h3>{copy.experienceInTheResume}</h3>
        <p>{years == null ? copy.durationNeedsVerification : copy.statedExperience(years)}
          {row.experience?.minimum != null && copy.minimumExperience(row.experience.minimum)}
          {row.experience?.target_maximum != null && copy.maximumExperience(row.experience.target_maximum)}</p>
        {historyState === "loading" && <p role="status"><Spinner/> {copy.loadingExperience}</p>}
        {historyState === "error" && <p role="alert">{copy.experienceCouldNotBeLoaded} <Button onClick={() => void showTab(copy.experience)}>{copy.retry}</Button></p>}
        {historyState === "ready" && (history?.length ? <ul>{history.map((line, index) => <li key={index}>{line}</li>)}</ul> : <p>{copy.noExperienceEntriesExtracted}</p>)}</>}
      {active === copy.interview && <><h3>{copy.suggestedInterviewQuestion}</h3><p>{row.followup || copy.noQuestionHasBeenRecordedForThis}</p></>}
      {active === copy.resume && <><h3>{copy.originalResume}</h3>{row.resume_downloadable ? <a href={endpoints.resume(row.id)}>{copy.downloadResume}</a> : <p>{copy.theOriginalFileIsUnavailable}</p>}</>}
    </section>
    <footer className="cp-actions">
      {shortlisted ? <ButtonLink href={`/interviews?job=${row.job_id}`}>{copy.openInterview}</ButtonLink> :
        <Button variant="primary" disabled={busy} onClick={() => void save("shortlist")}>{copy.shortlist}</Button>}
      <Button onClick={onDetails}>{copy.reviewerNotes}</Button>
      <details><summary>{copy.moreActions}</summary><div>
        {shortlisted && <Button disabled={busy} onClick={() => void save("shortlist")}>{copy.removeFromShortlist}</Button>}
        <Button disabled={busy || current === "reviewed"} onClick={() => void save("reviewed")}>{copy.markReviewed}</Button>
        <Button disabled={busy} onClick={() => { if (window.confirm(copy.rejectThisCandidateForThisJobYou)) void save("reject"); }}>{copy.reject}</Button>
      </div></details>
    </footer>
    {busy && <p role="status"><Spinner/> {copy.savingReview}</p>}
    {message && <p role="status">{message}</p>}
  </Card>;
}
