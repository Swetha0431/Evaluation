"use client";
import { text as copy } from "../../constants/text/resume-upload";
import { Spinner } from "../../components/ui/indicators";
import { Button } from "../../components/ui/actions";
import { FormField } from "../../components/ui/form-field";

import { getUploadUsage, uploadResume } from "../../api/jobs";

import { useEffect, useState } from "react";

type Usage = {files:number; used:number; quota:number; limit:number; enabled:boolean};

export default function ResumeUpload({jobId, onComplete, onBusy}:{jobId:number; onComplete?:()=>void; onBusy?:(busy:boolean)=>void}) {
  const [usage,setUsage] = useState<Usage>();
  const [progress,setProgress] = useState("");
  const [busy,setBusy] = useState(false);
  const [errors,setErrors] = useState<string[]>([]);
  const [selection, setSelection] = useState<File[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    getUploadUsage(jobId, controller.signal).then(async response => {
      if (!response.ok) throw new Error();
      setUsage(await response.json());
    }).catch(() => {
      if (!controller.signal.aborted) setProgress(copy.storageUnavailableRefreshToRetry);
    });
    return () => controller.abort();
  },[jobId]);

  async function upload(files: File[]) {
    if (!usage || busy || !files.length) return;
    setErrors([]);
    if (files.length > 1000) {
      setProgress(copy.selectUpTo1000PdfsAt);
      return;
    }
    setBusy(true);
    onBusy?.(true);
    let saved=0, duplicates=0, completed=0;
    const failures:string[]=[];
    const retryable: File[] = [];
    const total = files.length;
    let next = 0;
    setProgress(copy.uploadStarted(total));
    const uploadOne = async (file: File) => {
      if (!/\.pdf$/i.test(file.name) || !file.size || file.size>usage.limit) {
        failures.push(file.name + copy.selectANonemptyPdfWithinTheSize); return;
      }
      try {
        const response=await uploadResume(jobId, file);
        const result=await response.json();
        if (!response.ok) {
          failures.push(file.name + " — " + (response.status===401 ? copy.signInAgain : result.detail));
          if (response.status >= 500 || response.status === 429) retryable.push(file);
        } else {
          if(result.status==="duplicate") duplicates++;
          else saved++;
          setUsage(result);
        }
      } catch {
        failures.push(file.name + copy.unableToConfirmRetryThisFileSafely);
        retryable.push(file);
      }
    };
    const workers = Array.from({length: Math.min(4, total)}, async () => {
      while (next < total) {
        await uploadOne(files[next++]);
        setProgress(copy.processed(++completed, total, saved));
      }
    });
    await Promise.all(workers);
    if (saved || duplicates) onComplete?.();
    setErrors(failures);
    setProgress(copy.uploadReport(saved, duplicates, failures.length));
    setBusy(false);
    onBusy?.(false);
    setSelection(retryable);
  }

  return <div className="resume-upload" onDragOver={event => event.preventDefault()}
    onDrop={event => {
      event.preventDefault();
      if (usage?.enabled && !busy) setSelection(Array.from(event.dataTransfer.files));
    }}>
    <h3>{copy.uploadResumes}</h3>
    {!usage && !progress && <p role="status"><Spinner/> {copy.checkingUploadAvailability}</p>}
    {usage && <p>{usage.files} {usage.files === 1 ? "resume" : "resumes"} {copy.uploaded}</p>}
    {usage?.enabled ? <>
      <FormField className="resume-dropzone"><span>{copy.dragPdfsHere}</span><span className="resume-browse">{copy.browseFiles}</span>
        <input type="file" accept=".pdf,application/pdf" multiple disabled={busy}
          aria-label={copy.browseResumePdfs} aria-describedby={"limits-"+jobId}
          onChange={event=>{
            const files=Array.from(event.target.files ?? []);
            event.target.value="";
            if (files.length) setSelection(files);
          }}/>
      </FormField>
      <small id={"limits-"+jobId}>{copy.pdfOnlyUpTo1000Files} {usage.limit/1e6} {copy.mbPerFile}</small>
      {selection.length > 0 && <div className="upload-selection">
        <p role="status">{selection.length.toLocaleString()} {copy.pdfsSelected} {(selection.reduce((bytes, file) => bytes + file.size, 0) / 1e6).toFixed(2)} {copy.mb}</p>
        {selection.length > 1000 && <p role="alert">{copy.selectUpTo1000PdfsIn}</p>}
        <Button variant="primary" type="button" disabled={busy || selection.length > 1000}
          onClick={() => void upload(selection)}>{busy ? copy.uploading : copy.uploadSelection(selection.length)}</Button>
        {!busy && <Button variant="text" type="button" onClick={() => setSelection([])}>{copy.clearSelection}</Button>}
      </div>}
    </> : usage && <p>{copy.uploadsAreDisabled}</p>}
    {busy && <small>{copy.keepThisPageOpenWhileYourFiles}</small>}{progress && <p role="status">{busy && <Spinner/>} {progress}</p>}
    {errors.length>0 && <ul>{errors.map((message,i)=><li key={i}>{message}</li>)}</ul>}
  </div>;
}
