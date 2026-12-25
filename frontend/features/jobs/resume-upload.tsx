"use client";

import { useEffect, useState } from "react";

type Usage = {files:number; used:number; quota:number; limit:number; enabled:boolean};

export default function ResumeUpload({jobId, onComplete, onBusy}:{jobId:number; onComplete?:()=>void; onBusy?:(busy:boolean)=>void}) {
  const path = "/api/v1/jobs/" + jobId + "/resumes";
  const [usage,setUsage] = useState<Usage>();
  const [progress,setProgress] = useState("");
  const [busy,setBusy] = useState(false);
  const [errors,setErrors] = useState<string[]>([]);
  const [selection, setSelection] = useState<File[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(path,{signal:controller.signal}).then(async response => {
      if (!response.ok) throw new Error();
      setUsage(await response.json());
    }).catch(() => {
      if (!controller.signal.aborted) setProgress("Storage unavailable. Refresh to retry.");
    });
    return () => controller.abort();
  },[path]);

  async function upload(files: File[]) {
    if (!usage || busy || !files.length) return;
    setErrors([]);
    if (files.length > 1000) {
      setProgress("Select up to 1,000 PDFs at a time.");
      return;
    }
    setBusy(true);
    onBusy?.(true);
    let saved=0, duplicates=0, completed=0;
    const failures:string[]=[];
    const retryable: File[] = [];
    const total = files.length;
    let next = 0;
    setProgress(`Uploading 0 of ${total}`);
    const uploadOne = async (file: File) => {
      if (!/\.pdf$/i.test(file.name) || !file.size || file.size>usage.limit) {
        failures.push(file.name + " — select a nonempty PDF within the size limit."); return;
      }
      try {
        const response=await fetch(path,{method:"POST",headers:{"Content-Type":"application/pdf"},
          body:file,signal:AbortSignal.timeout(30000)});
        const result=await response.json();
        if (!response.ok) {
          failures.push(file.name + " — " + (response.status===401 ? "Sign in again." : result.detail));
          if (response.status >= 500 || response.status === 429) retryable.push(file);
        } else {
          if(result.status==="duplicate") duplicates++;
          else saved++;
          setUsage(result);
        }
      } catch {
        failures.push(file.name + " — unable to confirm. Retry this file safely.");
        retryable.push(file);
      }
    };
    const workers = Array.from({length: Math.min(4, total)}, async () => {
      while (next < total) {
        await uploadOne(files[next++]);
        setProgress(`Processed ${++completed} of ${total} · ${saved} stored`);
      }
    });
    await Promise.all(workers);
    if (saved || duplicates) onComplete?.();
    setErrors(failures);
    setProgress([saved+" stored",duplicates+" duplicates",failures.length+" failed"].join(" · "));
    setBusy(false);
    onBusy?.(false);
    setSelection(retryable);
  }

  return <div className="resume-upload" onDragOver={event => event.preventDefault()}
    onDrop={event => {
      event.preventDefault();
      if (usage?.enabled && !busy) setSelection(Array.from(event.dataTransfer.files));
    }}>
    <h3>Upload resumes</h3>
    {!usage && !progress && <p role="status"><span className="screening-spinner"/> Checking upload availability…</p>}
    {usage && <p>{usage.files} {usage.files === 1 ? "resume" : "resumes"} uploaded</p>}
    {usage?.enabled ? <>
      <label className="resume-dropzone"><span>Drag PDFs here</span><span className="resume-browse">Browse files</span>
        <input type="file" accept=".pdf,application/pdf" multiple disabled={busy}
          aria-label="Browse resume PDFs" aria-describedby={"limits-"+jobId}
          onChange={event=>{
            const files=Array.from(event.target.files ?? []);
            event.target.value="";
            if (files.length) setSelection(files);
          }}/>
      </label>
      <small id={"limits-"+jobId}>PDF only · Up to 1,000 files · {usage.limit/1e6} MB per file</small>
      {selection.length > 0 && <div className="upload-selection">
        <p role="status">{selection.length.toLocaleString()} PDFs selected · {(selection.reduce((bytes, file) => bytes + file.size, 0) / 1e6).toFixed(2)} MB</p>
        {selection.length > 1000 && <p role="alert">Select up to 1,000 PDFs in a single batch.</p>}
        <button className="rw-primary" type="button" disabled={busy || selection.length > 1000}
          onClick={() => void upload(selection)}>{busy ? "Uploading…" : `Upload ${selection.length.toLocaleString()} ${selection.length === 1 ? "resume" : "resumes"}`}</button>
        {!busy && <button className="ws-text" type="button" onClick={() => setSelection([])}>Clear selection</button>}
      </div>}
    </> : usage && <p>Uploads are disabled.</p>}
    {busy && <small>Keep this page open while your files upload.</small>}{progress && <p role="status">{busy && <span className="screening-spinner"/>} {progress}</p>}
    {errors.length>0 && <ul>{errors.map((message,i)=><li key={i}>{message}</li>)}</ul>}
  </div>;
}
