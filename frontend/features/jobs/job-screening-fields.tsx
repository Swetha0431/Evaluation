"use client";

import {useState, type FormEvent} from "react";

const fields = [
  {name: "technical_skills", label: "Technical skills", placeholder: "Node.js | NodeJS\nTypeScript", max: 2000},
  {name: "work_skills", label: "Work responsibilities", placeholder: "API design\nProduction support", max: 2000},
  {name: "related_roles", label: "Related role titles", placeholder: "Backend Engineer\nSoftware Developer", max: 500},
  {name: "preferred_qualifications", label: "Preferred skills and qualifications", placeholder: "PostgreSQL\nAWS certification", max: 2000},
] as const;

export default function JobScreeningFields() {
  const [values, setValues] = useState<Record<string, string>>({});
  function update(event: FormEvent<HTMLFieldSetElement>) {
    const field = event.target;
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      setValues(previous => ({...previous, [field.name]: field.value}));
    }
  }
  const lines = (name: string) => (values[name] ?? "").split("\n").map(line => line.trim()).filter(Boolean);
  const required = [...lines("technical_skills"), ...lines("work_skills")];
  const roles = lines("related_roles");
  const preferred = [...(roles.length ? [roles.join(" | ")] : []), ...lines("preferred_qualifications")];
  const min = values.experience_min;
  const max = values.experience_max;
  const invalidRange = Boolean(min && max && Number(min) > Number(max));
  return <fieldset className="job-screening-fields" onChange={update}>
    <legend>Screening criteria</legend>
    <p>Enter one criterion per line. Use <code>|</code> for equivalent terms. Any listed related title can support one preferred criterion.</p>
    <div className="job-screening-grid">
      {fields.map(field => <label key={field.name}>{field.label}
        <textarea name={field.name} rows={3} maxLength={field.max} placeholder={field.placeholder}/>
      </label>)}
      <label>Minimum years of experience<input name="experience_min" type="number" min={0} max={60} step={1}/></label>
      <label>Target maximum years<input name="experience_max" aria-describedby="experience-range" type="number" min={min || 0} max={60} step={1}/></label>
    </div>
    <p id="experience-range">{invalidRange ? "The target maximum must be at least the minimum." : "The maximum is guidance for the reviewer. The minimum uses experience duration explicitly stated in the resume."}</p>
    <details className="job-screening-preview">
      <summary>Preview scoring criteria</summary>
      {required.length > 0 && <p><strong>Required</strong> {required.join(" · ")}</p>}
      {Number(min) > 0 && <p><strong>Minimum experience</strong> {min} years</p>}
      {preferred.length > 0 && <p><strong>Preferred</strong> {preferred.join(" · ")}</p>}
      {max && <p><strong>Target maximum</strong> {max} years for reviewer context</p>}
      {!required.length && !preferred.length && !Number(min) && <p>Rolewise will look for labeled requirements in the job description when you leave the scoring fields empty.</p>}
    </details>
  </fieldset>;
}
