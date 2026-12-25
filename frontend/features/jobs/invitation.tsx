"use client";

import { useEffect, useState } from "react";
import type { Review } from "./review-panel";

type Preview = {
  recipient: string | null;
  phone?: string | null;
  multiple_phones?: boolean;
  subject: string;
  body: string;
  status: string | null;
  enabled: boolean;
  test_outbox?: boolean;
};
type Recipient = {row: Review; preview?: Preview; result?: string};

const statusLabels: Record<string, string> = {
  captured: "Captured locally",
  accepted: "Accepted by mail server",
  failed: "Send failed · available to retry",
  sending: "Sending recorded · check with your mail administrator",
  uncertain: "Send unconfirmed · check with your mail administrator",
  unavailable: "Preview unavailable",
};

const path = (id: number, rejection: boolean) => `/api/v1/reviews/${id}/${rejection ? "rejection-email" : "invitation"}`;

export default function Invitation({title, rows, rejection = false}: {title: string; rows: Review[]; rejection?: boolean}) {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [subject, setSubject] = useState(`Interview invitation · ${title}`);
  const [body, setBody] = useState(`We would like to invite you to interview for ${title}.\n\nPlease reply with your availability.`);
  const [selected, setSelected] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const results: Recipient[] = [];
      for (const row of rows) {
        if (controller.signal.aborted) return;
        try {
          const response = await fetch(path(row.id, rejection), {cache: "no-store", signal: controller.signal});
          if (!response.ok) throw new Error();
          results.push({row, preview: await response.json()});
        } catch {
          results.push({row, result: "unavailable"});
        }
      }
      if (!controller.signal.aborted) {
        if (rejection && results[0]?.preview) {
          setSubject(results[0].preview.subject);
          setBody(results[0].preview.body);
        }
        setRecipients(results);
        setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [rows, rejection]);

  function eligible({preview, result}: Recipient) {
    const status = result ?? preview?.status;
    return Boolean(preview?.enabled && preview.recipient && (!status || status === "failed"));
  }

  async function send() {
    if (sending) return;
    setSending(true);
    const targets = recipients.filter(item => selected.includes(item.row.id) && eligible(item));
    let accepted = 0;
    let captured = 0;
    setMessage(`Sending ${targets.length} emails…`);
    try {
      for (const item of targets) {
        let result = "uncertain";
        try {
          const response = await fetch(path(item.row.id, rejection), {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({recipient: item.preview?.recipient, subject, body}),
          });
          if (response.ok) result = (await response.json()).status;
          else {
            const latest = await fetch(path(item.row.id, rejection), {cache: "no-store"});
            if (latest.ok) result = (await latest.json()).status ?? "failed";
          }
        } catch {
          // Keep an unconfirmed attempt visible until the server state is reloaded.
        }
        if (result === "captured") captured++;
        if (result === "accepted") accepted++;
        setRecipients(previous => previous.map(row => row.row.id === item.row.id ? {...row, result} : row));
      }
      setMessage(targets.every(item => item.preview?.test_outbox)
        ? `${captured} of ${targets.length} test emails captured locally.`
        : `${accepted} of ${targets.length} emails accepted by the mail server. See the result for each recipient below.`);
      setSelected([]);
    } finally {
      setSending(false);
    }
  }

  return <form className="invitation-composer" onSubmit={event => {event.preventDefault(); void send();}}>
    <label>Subject<input required maxLength={180} value={subject} disabled={sending || loading} onChange={event => setSubject(event.target.value)}/></label>
    <label>Message<textarea required maxLength={10000} rows={7} value={body} disabled={sending || loading} onChange={event => setBody(event.target.value)}/></label>
    <fieldset>
      <legend>Confirm recipients</legend>
      {recipients.some(item => item.preview?.test_outbox) && <p>Test mode · Messages are saved to the local outbox.</p>}
      {loading && <p role="status"><span className="screening-spinner"/> Checking resume contact details…</p>}
      {recipients.some(item => item.preview && !item.preview.enabled) && <p>Email delivery requires a configured sender.</p>}
      {recipients.map(item => {
        const status = item.result ?? item.preview?.status;
        return <label className="invitation-recipient" key={item.row.id}>
          <input type="checkbox" checked={selected.includes(item.row.id)} disabled={sending || !eligible(item)}
            onChange={event => setSelected(previous => event.target.checked ? [...previous, item.row.id] : previous.filter(id => id !== item.row.id))}/>
          <span><strong>{item.row.candidate_name || `Resume #${item.row.id}`}</strong><small>{item.preview?.recipient ?? (item.preview?.phone ? `Phone ${item.preview.phone} · verify before calling` : item.preview?.multiple_phones ? "Multiple phone numbers found · verify in the resume" : "No usable email or phone found")}</small></span>
          <span>{status ? statusLabels[status] ?? status : item.preview?.recipient ? "Ready to verify" : "Manual follow-up"}</span>
        </label>;
      })}
    </fieldset>
    <button className="rw-primary" disabled={loading || sending || !selected.length || !subject.trim() || !body.trim()}>
      {sending ? <><span className="screening-spinner"/> Sending…</> : `Confirm and send (${selected.length})`}
    </button>
    <p role="status">{message}</p>
  </form>;
}
