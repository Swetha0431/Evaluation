# 01 · Resume screening and candidate matching

Phase 1 planning complete · Phase 2 technology review authorized · Source of truth is the supplied project brief and global product scope update.

## Product and users

HR needs to answer “What evidence supports this candidate against this particular job, and what should I verify?” Reading inconsistent resumes, reconciling skill names and recording reasons repeatedly can slow review and obscure uncertainty. These are working hypotheses to validate with recruiters.

HR recruiters prepare jobs and check extracted facts. Assigned reviewers investigate gaps and own the screening judgment. One person may hold both roles. A hiring manager may clarify criteria outside the product. Separate manager access is unconfirmed. Candidates are affected people whose records need protection and correction, with no assumed login.

Beyond parsing, the value is a consistent set of job criteria, traceable evidence and a way to correct mistakes before relying on a score. In a pilot, compare median active minutes per completed review against manual review of comparable cases, measure agreement with independently adjudicated evidence and count cases needing rework. Seek lower time without worse evidence accuracy. Establish a baseline before claiming savings. Rejection volume is not a success metric.

## Evidence and boundaries

- **Confirmed** — HR uploads job descriptions and resumes. AI extracts candidate information. The product evaluates skills against job requirements and produces explained candidate match scores. Humans make all hiring and rejection decisions. Protected traits and irrelevant personal information must never influence matches. The engineering principles and five approval gates apply.
- **Observed** — On main at e4eb036, only .gitattributes is tracked, with automatic text normalization. README.md, CLAUDE.md and .gitignore are empty and untracked. No other requirements, application, build, runtime or test configuration found. Workspace writes are restricted and network access is limited. Deployment constraints are unknown.
- **Proposed** — All priorities, workflows, thresholds and rules below are recommendations pending approval. Assume multiple isolated customer organizations, one job per screening session, English text PDFs and individual uploads for a first pilot. Use synthetic cases until real-data use is authorized. Staffing and delivery time are unknown, so this is a scope order, without a schedule commitment.
- **Confirmed expansion** — Global HR product with login, role-based access control (RBAC), a dedicated review dashboard, log monitoring and admin control of public content including pricing. Enterprise scope here covers access, oversight and administration. Full ERP modules are outside the brief.
- **Confirmed commercial model** — A recurring subscription includes processing credits. Usage beyond the included allowance incurs additional charges. Prices, credit units and billing policies remain open.

## Screening journey

1. A recruiter signs in, confirms the active organization and opens a job or uploads a description. They resolve vague requirements and confirm job-relevant skills before screening.
2. They attach a resume to that job, see processing status and check extracted evidence against the source. If unreadable, replace the file or continue manual review outside the product.
3. The recruiter assigns the case. The reviewer opens it from the review dashboard and inspects the score and reasons. They verify uncertain claims and return errors to the recruiter for correction. Changed inputs invalidate previous results. Reassess before relying on them.
4. They record that review is complete and can revisit the result for that job. Any employment decision happens separately. Authorized staff handle correction and deletion requests under the agreed policy.

## Functional scope

P0 is the smallest complete review cycle. P1 improves throughput or review convenience after P0 passes. P2 requires separate justification. Only P0 is proposed for initial delivery. Each row pairs the reviewer’s need with an observable acceptance test.

| ID and capability | HR user story and purpose | Expected behavior and rules | Acceptance test including exceptions | Depends on |
|---|---|---|---|---|
| P0 A · Access and records | I need to handle only the records assigned to me to protect applicants. | Limit every read and change to approved scope. Allow authorized removal of source and derived records. | An unauthorized direct request reveals no record. After removal, neither file nor result can be reopened. | Access and retention decisions |
| P0 B · Job criteria | I need to verify what a role requires so everyone is assessed consistently. | Upload, name, reopen and revise a job. Show source alongside editable criteria. Require human confirmation. | A vague “strong background” is left unresolved until clarified or excluded. A revision marks earlier assessments stale. | A, D |
| P0 C · Resume intake | I need to attach the correct file to a vacancy to prevent mix-ups. | Show job and file before submission. Warn on identical content within a job. Never merge by name. | Resubmitting the same file prompts review without a second assessment. Two people sharing a name remain distinct. | A, B, D |
| P0 D · Document processing | I need to know whether a document is usable and how to recover. | Validate both document types. Show pending, processing, ready or failed with an actionable reason. Bound retries. | A readable file yields inspectable text. Corrupt, locked, oversized, unsupported or image-only files produce no score. Replacement works. | Approved formats and limits |
| P0 E · Candidate extraction | I need to verify skills and relevant experience without retyping the resume. | Extract supported facts with source excerpts. Keep identifying fields separate. Permit correction with provenance. | Missing dates stay unknown. A reviewer can trace a skill, correct it and see the prior result invalidated. | C, D, approved fields |
| P0 F · Matching and explanation | I need to understand how well documented skills address this role and what to ask next. | Compare confirmed criteria to evidence. Show a score, its meaning, criterion-level reasons and uncertainty together. No decision threshold. | A clear case yields an explained score. A missing skill reads “not evidenced”. With no usable evidence, withhold the score and request review. | B, E, agreed score meaning |
| P0 G · Review history | I need to resume work without losing my judgment. | List results by job with pending or reviewed status. Only a human marks reviewed. Keep input revision and review attribution. | Reopen a reviewed record and see the same assessment. Changed evidence requires fresh review. No action hires or rejects. | A, F |
| P1 H · Comparison | I need to check differences across candidates quickly. | Compare evidence side by side for one confirmed job revision. | Two current results align by skill. Stale or unrelated results cannot be compared. | G |
| P1 I · Batch intake | I need to process several files together to reduce repetitive work. | Report per-file outcomes and retry only failures. | One corrupt file leaves valid results intact. Retry creates no duplicate. | C, D, capacity budget |
| P2 J · Scanned documents | I need to review scans when text is unavailable. | Recover text and require verification of doubtful passages. | An illegible scan stays unscored. Verified text can enter extraction. | D, accuracy and cost review |

### Enterprise and public site

The following additions are proposed P0 for a multi-organization launch. They expand the original pilot and require a revised estimate before committing to a release date.

| ID and capability | User story and purpose | Expected behavior and rules | Acceptance test including exceptions | Depends on |
|---|---|---|---|---|
| P0 K · Login | As a member I need secure access to my organization. | Accept an invitation, sign in, recover access and sign out. Require additional verification for privileged access. | Expired or reused invitations fail. Recovery does not reveal account existence. Signed-out or suspended sessions cannot reopen records. | Membership policy |
| P0 L · Organization and RBAC | As an organization admin I need to invite, assign roles and revoke access. | Enforce organization, role and assignment on every action, including search, counts and file downloads. Deny by default. | Two organizations with identical job titles see only their own data. Role removal takes effect on the next request. Block removal of the last admin without a successor. | K, role policy |
| P0 M · Review dashboard | As a reviewer I need a separate queue to find and finish assigned assessments. | Filter by job and status. Open evidence, record feedback, request correction or complete review. Keep human feedback separate from AI output. | Counts match visible cases. Reassignment removes prior access. A stale submission cannot overwrite a newer review. Corrected cases return to pending. | F, G, L |
| P0 N · Audit and monitoring | As an admin I need accountability. As an operator I need to investigate service failures. | Separate organization audit history from operational logs. Filter by time, event and outcome. Trace failures by opaque ID, alert and acknowledge. | A role change records actor, time and outcome. A simulated processing outage raises an alert linked to sanitized events. Neither viewer can alter history or access another customer’s records. | K, L, event policy |
| P0 O · Public content and pricing | As a site editor I need to update public pages and plans without a deployment. | Edit approved sections, FAQs, links, plan names, currency, price, billing interval, included credits, overage rate, unit and contact options. Preview, publish and restore a prior version. | Drafts stay private. Reject unsafe content and incomplete priced plans. Publication updates every plan display together. Restore is audited. Published edits cannot change customer contracts or privileges. | K, L, N, approved commercial terms |
| P0 P · Public product journey | As an HR buyer I need to understand the service and compare plans before contacting sales. | Visitors move from overview to feature comparison and pricing, then to an approved contact channel. Existing users can sign in directly. | A visitor can compare published plans on mobile and reach contact or login without seeing private data. Contact-only plans never display a fabricated price. | K, O |
| P0 Q · Subscription usage | As an organization admin I need to track credits and extra charges before committing spend. | Show the active plan, period, credits used and remaining, and estimated overage charges. Apply agreed terms per organization. Warn before paid overages and pause if spending is unauthorized. | At the allowance, extra charges are zero. One authorized unit beyond it adds exactly one agreed unit charge. Concurrent jobs consuming the last credit reconcile correctly. Failed jobs and retries of the same operation never create extra charges. Reviewers cannot access billing details. | K, L, N, agreed billing rules |

**Proposed permission boundaries.** Organization admins manage membership and audit access. Recruiters manage permitted jobs, assign cases and correct evidence. Reviewers access assigned cases only. Record removal requires an explicit data-management permission. Platform editors manage public content. Operators see sanitized diagnostics. Administrative roles alone grant no resume access. Switching organizations clears prior selections and requires a valid membership.

**Additional journeys.** An organization admin invites a recruiter and reviewer, verifies access and reassigns open work before offboarding. A site editor previews a plan revision, publishes it and checks the visitor view. An operator follows a failure alert to affected processing events, records the response and verifies recovery.

**Release boundaries.** Basic usage visibility and accurate metering are proposed P0 for paid launch. Historical usage trends and forecasts are P1. Other P1 candidates include enterprise single sign-on, configurable roles and additional site languages after launch-market review. P2 candidates include automated account provisioning and regional price catalogs. Public pricing does not establish a checkout requirement. Automated invoicing, payments, tax handling and ERP integrations need separate approval.

Outside initial scope are H–J, candidate portals, multi-stage approval chains, external recruiting integrations, exports, interview scheduling, automated ranking, multilingual intake and model training. Automated hiring or rejection and prohibited matching inputs remain excluded in every phase.

## Reference sites and flows

Public research informs requirements. Visual layouts and interaction design remain for Phase 2.

| Reference | Observed pattern | Proposed application |
|---|---|---|
| [Workable](https://www.workable.com/) | Product introduction with separate trial and demo actions | Distinguish buyer exploration from existing-member login. Offer a trial only if approved. |
| [Coresignal](https://coresignal.com/coresignal-vs-xverum/) | Side-by-side comparison grouped by capability | Align plan features, limits and availability in consistent rows. Explain ambiguous terms. |
| [Coresignal self-service walkthrough](https://docs.coresignal.com/self-service/quickstart-tutorial) | Dashboard combines tool navigation, plan details and recent queries. Search previews show match counts. | Show assigned work and recent reviews to reviewers. Reserve plan and usage information for authorized organization admins. |
| [Zappyhire ATS](https://www.zappyhire.com/applicant-tracking-software) and [review guide](https://support.zappyhire.com/support/solutions/articles/84000395793-competency-framework-based-interview-portal) | Enterprise demo request and documented dashboard with independent assigned reviews | Keep buyer contact separate from reviewer work. Let reviewers open a task and assess individual criteria without an interview. |

Coresignal’s inquiry form requests a name, business email, message and terms acknowledgment. Its public walkthrough was reviewed without submitting an inquiry or testing a signed-in account. Zappyhire’s personalized demo requires a vendor request. Only public materials were reviewed. A live walkthrough should verify reassignment, permission changes and review history before treating those behaviors as observed.

## AI responsibilities and limits

- Candidate extraction is the required AI task. Normalize clear skill aliases while preserving the original wording. Distinguish “used Java” from “no Java experience” and JavaScript from Java. Treat adjacent qualifications as uncertain unless the reviewer confirms equivalence against the job.
- Job criteria can be captured manually from the uploaded text. Automated suggestions are deferred until their time benefit is demonstrated. Matching needs evidence and a comprehensible score. Neither generative scoring nor generated prose is required.
- A score describes documented alignment for one job revision. It cannot predict job performance. Show which evidence contributed, what remains unknown and how the result follows from the agreed scoring rules. Never infer inability from silence. Conflicting evidence needs verification.
- Limit evaluation to approved job-related evidence. Exclude names, photos, age, gender, address, protected characteristics and irrelevant proxies such as school prestige. Check the criteria themselves for inappropriate requirements. Do not infer demographic labels.
- Treat documents as untrusted evidence. Instructions inside them cannot change criteria, disclose other records or trigger actions. Unsupported claims must be withheld or flagged. Human corrections must remain distinguishable from source claims.
- Provider, model, framework, scoring method, weights and architecture remain open.

## Proposed acceptance targets

These pilot targets need validation against actual volume, risk and budget. They are not measured results.

| Area | Verification before release |
|---|---|
| Enterprise controls | Exercise every allowed and denied role action across two organizations, including direct links and active sessions. Require zero cross-organization disclosures. Verify login throttling, privileged verification and recovery. |
| Monitoring and publishing | Simulate a sustained processing outage and require an alert within five minutes. Audit every access change and publication. Test rollback, expired sessions and concurrent edits. Exclude credentials and session tokens from logs. |
| Global readiness | For each approved launch market, validate supported languages, currency labels, date and time zones, privacy notices, data location and retention decisions before accepting real records. Pilot throughput is not a global capacity claim. |
| Privacy and security | Deny unauthorized access across all record operations. Verify encryption in transit and at rest, minimal collection, approved destinations and deletion across originals, derivatives and backup lifecycle. No real resumes until data handling and retention are approved. |
| Performance and scale | Trial up to 5 MB per file and five simultaneous reviewers. At least 95% of 100 valid submissions show status within 2 seconds and finish within 60 seconds. At twice that concurrency, report delays or capacity limits without losing accepted work. |
| Reliability | Simulate interruption, timeout and repeated submission. Every accepted item reaches a visible outcome within 2 minutes under pilot load, with zero duplicate active results or partial scores presented as complete. |
| AI quality | On at least 50 representative, independently labeled job–resume pairs, target ≥95% precision and ≥90% recall for explicit skills. Report counts by document type. Every scored claim must be traceable. No fabricated evidence in release cases. |
| Consistency and fairness | Repeat each fixed verified input three times under unchanged rules. Require identical scores and evidence classifications. Vary only excluded personal details in paired cases and require unchanged matches. Investigate disparities and disagreement with reviewers. Small samples cannot establish fairness. |
| Accessibility and usability | Target WCAG 2.2 AA for core tasks. Manually check keyboard navigation, focus, screen reader status announcements, non-color cues and reflow at 320 CSS pixels. Test that HR can find evidence and recover from a failed upload unaided. |
| Observability | Structured events for intake, processing, failure, correction, review and deletion include opaque correlation IDs, outcome and timing. Track latency, errors, retries and usage. Inspect logs for zero document text, contact details, secrets or raw prompts. Test failure alerts. |
| Cost | Measure processing, AI, storage and retry costs per completed review and per month at expected volume. Test usage warnings and a spending limit that pauses paid work visibly. Budget owner to set amounts. |
| Maintainability and testing | Require passing type, style and automated checks for each change. Cover every P0 acceptance test, access boundary and high-impact failure with repeatable fixtures. Test provider failures without live candidate data. |

## Risk register

Priority reflects potential harm and disruption before mitigation. Owners are suggested responsibilities.

| Priority and risk | Prevention and recovery | Owner |
|---|---|---|
| High · Organization leakage or privilege escalation | Test direct access, stale sessions and scope changes. Revoke compromised access and investigate affected events. | Security |
| High · Unexpected charges or double counting | Reconcile usage against agreed plan terms at period boundaries. Test retries and concurrent submissions. Pause disputed charges and audit adjustments. | Billing owner |
| High · Incorrect pricing or unsafe publication | Restrict publishing, validate links and prices, detect conflicting drafts and restore the last approved version. | Site owner |
| High · Monitoring gap or exposed logs | Test alert delivery and log access. Restrict retention and investigate gaps without copying applicant content. | Operations |
| High · Sensitive records disclosed or retained | Restrict access and external processing, minimize fields, test expiry and removal. Contain exposure and escalate through the agreed incident process. | Privacy lead |
| High · Malicious upload or embedded instructions | Check actual file content and resource limits, isolate unsafe files and test adversarial text. Block suspicious results pending review. | Security |
| High · Bias or excessive reliance on scores | Review criteria for proxies, require evidence and manual judgment. Suspend affected scoring if paired tests fail. | HR lead |
| High · Invented facts, ambiguity or inconsistent results | Verify excerpts, flag contradictions, retain revisions and rerun evaluation after changes. Withdraw unreliable scores for review. | AI quality lead |
| High · Outage, throttling or malformed AI response | Validate completeness, bound retries and preserve progress. Offer manual fallback and safe resumption. | Engineering |
| Medium · Invalid files, duplicates or wrong vacancy | Give specific replacement guidance, confirm job context and warn before repeating work. Correct misfiling under access controls. | HR operations |
| Medium · Delays, excessive costs or low adoption | Measure queue time, spend and reviewer effort. Reduce pilot load or defer enhancements if targets fail. | Product lead |

Security review references include the OWASP [File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) and [LLM Prompt Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) guidance.

## Delivery discipline and gates

Apply SOLID, DRY, KISS and YAGNI with small, clearly owned responsibilities, strong typing, consistent conventions and a minimal structure. Justify dependencies and abstractions against current needs. Review performance, accessibility, OWASP risks, observability and risk-based tests with each change. Use focused Git commits. Keep this plan current and record decisions, alternatives and trade-offs as they arise.

Each phase ends with documented decisions, evidence against its criteria and explicit user approval before advancing.

| Phase | Deliverable and exit criterion |
|---|---|
| 1 · Planning | This plan, with scope and blocking questions resolved or explicitly deferred by the user before advancement. |
| 2 · Architecture and design | Technology rationale, data boundaries, application flow, accessible designs and evaluation plan cover every approved P0 scenario. |
| 3 · Development | Working P0 journey, incremental documentation and passing development checks demonstrate the agreed behaviors. |
| 4 · Testing and review | Test results, engineering review and residual risk record demonstrate agreed targets with no unresolved critical defects. |
| 5 · Delivery | Verified release, operating and recovery instructions, known limits and handover accepted by the user. |

## Open decisions carried into Phase 2

1. Are customers in-house HR teams only or also agencies managing multiple clients? Can one user belong to several organizations? Confirm who may assign, review and delete records.
   - Which countries, languages and currencies launch first? Is single sign-on required at launch?
2. Will real resumes be used? Which jurisdictions, retention periods and external AI processing restrictions apply?
3. Which document formats, languages, candidate fields and intake volumes are essential? Are scans or batches required at launch?
4. What should the score communicate? How should required versus preferred skills and incomplete evidence affect it? Who approves example assessments?
5. Should pricing lead to sales contact, a self-service trial or paid checkout? Who may publish changes, and is a second approver required?
6. What consumes a credit, including reassessments? What are the subscription periods, allowances, rollover rules, overage rates and spending permissions?
7. What team capacity, deadline and operating budget constrain the pilot?

## Phase 1 completion checklist

- [x] Inspected workspace and separated confirmed needs from proposals.
- [x] Described users, outcomes, journey, priorities, exclusions and testable stories.
- [x] Recorded quality targets, AI safeguards, risks, trade-offs and open decisions.
- [x] Limited work to planning documentation.
- [ ] Phase 2 readiness requires agreement on P0, data boundaries, score interpretation, resource constraints and evaluation targets, or explicit deferral with a safe interim assumption and owner.
- [x] User authorized proceeding to Phase 2, starting with [technology choices](02-01-technology-choices.md). Open business rules remain unconfirmed.
