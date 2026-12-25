"use client";
import { text as copy } from "../../constants/text/job-screening-fields";
import { FormField } from "../../components/ui/form-field";

import {useState, type FormEvent} from "react";

const fields = [
  {name: "technical_skills", label: copy.technicalSkills, placeholder: copy.nodeJsNodejsTypescript, max: 2000},
  {name: "work_skills", label: copy.workResponsibilities, placeholder: copy.apiDesignProductionSupport, max: 2000},
  {name: "related_roles", label: copy.relatedRoleTitles, placeholder: copy.backendEngineerSoftwareDeveloper, max: 500},
  {name: "preferred_qualifications", label: copy.preferredSkillsAndQualifications, placeholder: copy.postgresqlAwsCertification, max: 2000},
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
    <legend>{copy.screeningCriteria}</legend>
    <p>{copy.enterOneCriterionPerLineUse} <code>|</code> {copy.forEquivalentTermsAnyListedRelatedTitle}</p>
    <div className="job-screening-grid">
      {fields.map(field => <FormField key={field.name}>{field.label}
        <textarea name={field.name} rows={3} maxLength={field.max} placeholder={field.placeholder}/>
      </FormField>)}
      <FormField>{copy.minimumYearsOfExperience}<input name="experience_min" type="number" min={0} max={60} step={1}/></FormField>
      <FormField>{copy.targetMaximumYears}<input name="experience_max" aria-describedby="experience-range" type="number" min={min || 0} max={60} step={1}/></FormField>
    </div>
    <p id="experience-range">{invalidRange ? copy.theTargetMaximumMustBeAtLeast : copy.theMaximumIsGuidanceForTheReviewer}</p>
    <details className="job-screening-preview">
      <summary>{copy.previewScoringCriteria}</summary>
      {required.length > 0 && <p><strong>{copy.required}</strong> {required.join(" · ")}</p>}
      {Number(min) > 0 && <p><strong>{copy.minimumExperience}</strong> {min} {copy.years}</p>}
      {preferred.length > 0 && <p><strong>{copy.preferred}</strong> {preferred.join(" · ")}</p>}
      {max && <p><strong>{copy.targetMaximum}</strong> {max} {copy.yearsForReviewerContext}</p>}
      {!required.length && !preferred.length && !Number(min) && <p>{copy.rolewiseWillLookForLabeledRequirementsIn}</p>}
    </details>
  </fieldset>;
}
