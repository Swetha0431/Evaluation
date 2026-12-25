"use client";

import {useMemo, useState} from "react";
import Invitation from "./invitation";
import type {Review} from "./review-panel";
import type {Job} from "./workspace";

const emailStatus: Record<string, string> = {
  sending: "Sending",
  captured: "Captured locally",
  accepted: "Accepted by mail server",
  failed: "Failed · retry available",
  uncertain: "Unconfirmed",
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
      const response = await fetch(`/api/v1/reviews/${row.id}/rejection`, {
        method: "PUT", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({rejected: false}),
      });
      if (!response.ok) throw new Error();
      setActive(undefined);
      await onChanged();
      setNotice("Candidate reopened.");
    } catch {
      setNotice("Could not reopen the candidate. Refresh the status and try again.");
    } finally { setBusy(undefined); }
  }

  return <section>
    <h1>Rejected candidates</h1>
    <p>Review recruiter decisions and send a separate email when you’re ready.</p>
    <p role="status">{notice}</p>
    {!rows ? <p>Decisions are unavailable. <button onClick={onChanged}>Reload decisions</button></p>
      : !decisions.length ? <p>No rejection decisions for this view.</p>
      : <ul className="workflow-list rejection-list">{decisions.map(row => {
        const title = jobs.find(job => job.id === row.job_id)?.title ?? "Role";
        return <li key={row.id}>
          <div><strong>{row.candidate_name || `Resume #${row.id}`}</strong><p>{title}</p></div>
          <div><strong>{row.rejected ? "Rejected" : "Reopened"}</strong>
            <p>{row.decided_by ?? "Recruiter"} · {row.decided_at && new Date(row.decided_at).toLocaleString()}</p></div>
          <div><strong>{emailStatus[row.rejection_email_status ?? ""] ?? "Not sent"}</strong>
            {row.rejection_email_updated_at && <p>{new Date(row.rejection_email_updated_at).toLocaleString()}</p>}</div>
          {row.rejected && <div className="screen-actions">
            <button disabled={busy !== undefined} onClick={async () => {
              if (active === row.id) { setActive(undefined); await onChanged(); }
              else setActive(row.id);
            }}>{active === row.id ? "Close email preview" : "Preview rejection email"}</button>
            <button disabled={busy !== undefined || active === row.id || row.rejection_email_status === "sending"}
              onClick={() => void reopen(row)}>{busy === row.id ? "Reopening…" : "Reopen"}</button>
          </div>}
          {active === row.id && selected.length > 0 && <div className="rejection-composer">
            <Invitation key={row.id} title={title} rows={selected} rejection/>
          </div>}
        </li>;
      })}</ul>}
  </section>;
}
