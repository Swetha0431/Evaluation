"use client";
import { resumeLabel } from "../../constants/text/common";
import { text as copy } from "../../constants/text/rejected-panel";
import { Button } from "../../components/ui/actions";

import { setRejected } from "../../api/reviews";

import {useMemo, useState} from "react";
import Invitation from "./invitation";
import type {Review} from "./review-panel";
import type {Job} from "./workspace";

const emailStatus: Record<string, string> = {
  sending: copy.sending,
  captured: copy.capturedLocally,
  accepted: copy.acceptedByMailServer,
  failed: copy.failedRetryAvailable,
  uncertain: copy.unconfirmed,
};

export default function RejectedPanel({jobs, rows, onChanged}: {
  jobs: Job[]; rows?: Review[]; onChanged: () => Promise<void>;
}) {
  const [active, setActive] = useState<number>();
  const [busy, setBusy] = useState<number>();
  const [notice, setNotice] = useState("");
  const decisions = rows?.filter(row => row.decided_at) ?? [];
  const selected = useMemo(() => rows?.filter(row => row.id === active && row.rejected) ?? [], [rows, active]);

  async function reopen(row: Review) {
    setBusy(row.id);
    setNotice("");
    try {
      const response = await setRejected(row.id, false);
      if (!response.ok) throw new Error();
      setActive(undefined);
      await onChanged();
      setNotice(copy.candidateReopened);
    } catch {
      setNotice(copy.couldNotReopenTheCandidateRefreshThe);
    } finally { setBusy(undefined); }
  }

  return <section>
    <h1>{copy.rejectedCandidates}</h1>
    <p>{copy.reviewRecruiterDecisionsAndSendASeparate}</p>
    <p role="status">{notice}</p>
    {!rows ? <p>{copy.decisionsAreUnavailable} <Button onClick={onChanged}>{copy.reloadDecisions}</Button></p>
      : !decisions.length ? <p>{copy.noRejectionDecisionsForThisView}</p>
      : <ul className="workflow-list rejection-list">{decisions.map(row => {
        const title = jobs.find(job => job.id === row.job_id)?.title ?? copy.role;
        return <li key={row.id}>
          <div><strong>{row.candidate_name || resumeLabel(row.id)}</strong><p>{title}</p></div>
          <div><strong>{row.rejected ? copy.rejected : copy.reopened}</strong>
            <p>{row.decided_by ?? copy.recruiter} · {row.decided_at && new Date(row.decided_at).toLocaleString()}</p></div>
          <div><strong>{emailStatus[row.rejection_email_status ?? ""] ?? copy.notSent}</strong>
            {row.rejection_email_updated_at && <p>{new Date(row.rejection_email_updated_at).toLocaleString()}</p>}</div>
          {row.rejected && <div className="screen-actions">
            <Button disabled={busy !== undefined} onClick={async () => {
              if (active === row.id) { setActive(undefined); await onChanged(); }
              else setActive(row.id);
            }}>{active === row.id ? copy.closeEmailPreview : copy.previewRejectionEmail}</Button>
            <Button disabled={busy !== undefined || active === row.id || row.rejection_email_status === "sending"}
              onClick={() => void reopen(row)}>{busy === row.id ? copy.reopening : copy.reopen}</Button>
          </div>}
          {active === row.id && selected.length > 0 && <div className="rejection-composer">
            <Invitation key={row.id} title={title} rows={selected} rejection/>
          </div>}
        </li>;
      })}</ul>}
  </section>;
}
