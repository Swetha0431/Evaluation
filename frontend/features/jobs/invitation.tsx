"use client";
import { resumeLabel } from "../../constants/text/common";
import { text as copy } from "../../constants/text/invitation";
import { Spinner } from "../../components/ui/indicators";
import { Button } from "../../components/ui/actions";
import { FormField } from "../../components/ui/form-field";

import { getEmailPreview, sendEmail } from "../../api/reviews";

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
  captured: copy.capturedLocally,
  accepted: copy.acceptedByMailServer,
  failed: copy.sendFailedAvailableToRetry,
  sending: copy.sendingRecordedCheckWithYourMailAdministrator,
  uncertain: copy.sendUnconfirmedCheckWithYourMailAdministrator,
  unavailable: copy.previewUnavailable,
};

export default function Invitation({title, rows, rejection = false}: {title: string; rows: Review[]; rejection?: boolean}) {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [subject, setSubject] = useState(copy.invitationSubject(title));
  const [body, setBody] = useState(copy.invitationBody(title));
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
          const response = await getEmailPreview(row.id, rejection, controller.signal);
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
    setMessage(copy.sendingCount(targets.length));
    try {
      for (const item of targets) {
        let result = "uncertain";
        try {
          const response = await sendEmail(item.row.id, rejection, {recipient: item.preview?.recipient, subject, body});
          if (response.ok) result = (await response.json()).status;
          else {
            const latest = await getEmailPreview(item.row.id, rejection);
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
        ? copy.capturedCount(captured, targets.length)
        : copy.acceptedCount(accepted, targets.length));
      setSelected([]);
    } finally {
      setSending(false);
    }
  }

  return <form className="invitation-composer" onSubmit={event => {event.preventDefault(); void send();}}>
    <FormField>{copy.subject}<input required maxLength={180} value={subject} disabled={sending || loading} onChange={event => setSubject(event.target.value)}/></FormField>
    <FormField>{copy.message}<textarea required maxLength={10000} rows={7} value={body} disabled={sending || loading} onChange={event => setBody(event.target.value)}/></FormField>
    <fieldset>
      <legend>{copy.confirmRecipients}</legend>
      {recipients.some(item => item.preview?.test_outbox) && <p>{copy.testModeMessagesAreSavedToThe}</p>}
      {loading && <p role="status"><Spinner/> {copy.checkingResumeContactDetails}</p>}
      {recipients.some(item => item.preview && !item.preview.enabled) && <p>{copy.emailDeliveryRequiresAConfiguredSender}</p>}
      {recipients.map(item => {
        const status = item.result ?? item.preview?.status;
        return <FormField className="invitation-recipient" key={item.row.id}>
          <input type="checkbox" checked={selected.includes(item.row.id)} disabled={sending || !eligible(item)}
            onChange={event => setSelected(previous => event.target.checked ? [...previous, item.row.id] : previous.filter(id => id !== item.row.id))}/>
          <span><strong>{item.row.candidate_name || resumeLabel(item.row.id)}</strong><small>{item.preview?.recipient ?? (item.preview?.phone ? copy.phoneFallback(item.preview.phone) : item.preview?.multiple_phones ? copy.multiplePhoneNumbersFoundVerifyInThe : copy.noUsableEmailOrPhoneFound)}</small></span>
          <span>{status ? statusLabels[status] ?? status : item.preview?.recipient ? copy.readyToVerify : copy.manualFollowUp}</span>
        </FormField>;
      })}
    </fieldset>
    <Button variant="primary" disabled={loading || sending || !selected.length || !subject.trim() || !body.trim()}>
      {sending ? <><Spinner/> {copy.sending}</> : copy.confirmSend(selected.length)}
    </Button>
    <p role="status">{message}</p>
  </form>;
}
