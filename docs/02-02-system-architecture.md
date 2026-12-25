# Phase 2.2 · System architecture

**Proposed for approval.** The [technology decision](02-01-technology-choices.md) fixes the core stack. This document distinguishes the local implementation from the planned [launch scope](01-planning-and-scope.md). Use synthetic data during development.

## Local implementation

```text
Browser → Next.js + TypeScript on localhost:3000
          ├─ Public landing, illustrative review, pricing and FAQ
          ├─ Sign-in and jobs screens
          └─ /api/* rewrite → FastAPI on 127.0.0.1:8000
                              └─ PyMySQL → local MySQL socket
                                 organizations, members, sessions, jobs
```

The browser posts credentials to /api/session. FastAPI checks the password with Argon2 and issues an opaque HttpOnly, SameSite=Strict cookie. MySQL retains the token digest with an eight-hour expiry. DELETE /api/session revokes it. GET and POST /api/jobs recheck active membership and recruiter or organization admin role, then list or create jobs within the member’s organization. The current schema permits one organization per email. Local POST /api/v1/auth/signup creates an organization, its unverified org_admin member and a session in one transaction. The server assigns the organization and role. Require verified enrollment before public rollout. The reviewer role has no review endpoints yet.

This workstation setup uses local origins, process-local throttling and local credentials. The sample on the landing page is static evidence. [Synthetic PDF intake](resume-storage.md) stores quarantined PDFs. Inference, billing and administration are future work.

## Proposed paid launch

Keep one FastAPI application with explicit business modules. This keeps changes to reviews, usage and audit history transactional. Run document processing separately so a slow parser or model cannot block sign-in. Defer additional services until measured traffic warrants them.

```text
Public internet → HTTPS → Next.js → same-origin /api → FastAPI
                                                      ├─ Identity and authorization
                                                      ├─ Jobs, applications and reviews
                                                      ├─ Published content and metering
                                                      └─ MySQL transactions + work outbox
Private processing network
  Outbox relay → durable queue → isolated worker → local model
  API and worker ↔ private document storage
  Worker → validated result transaction → MySQL
  API and worker → redacted operational telemetry
```

- **Tenant boundary.** Resolve active organization and permissions from verified membership on every request. Scope reads, counts, downloads and writes by organization and assignment. Enforce organization-aware foreign keys. Recheck permissions and record revision before executing queued work. Reject stale results. Editors and operators receive no default candidate access. Use HTTPS-only secure cookies, privileged MFA, shared throttling and managed secrets before deployment.
- **Public content.** Serve only published revisions to anonymous visitors. Never cache private data in shared caches. Audit publication and rollback. Keep active subscription terms independent of marketing edits.
- **Documents.** Validate size, actual type and readability before processing. Quarantine unsafe uploads. Keep files encrypted and private. Commit the application revision and queued work record together. Send only opaque identifiers to workers. Bound retries, expose failure states and permit safe resubmission. Deletion must prevent queued jobs from restoring removed records.
- **AI and review.** Evaluate Qwen3-4B via local Ollama without paid fallback. Treat resume text as untrusted data. Exclude identity and irrelevant traits from matching. Validate structured claims against source pages and excerpts. Surface contradictions and missing evidence for review. Only approved deterministic rules may score verified claims. Record input, model and rule revisions. Human reviewers retain every employment decision.
- **Credits.** Reserve allowance under a MySQL transaction before processing. Block unauthorized overages. Use a unique operation key so retries cannot double-charge. Finalize usage once with a successful result, release reservations on terminal failure and reconcile abandoned reservations. Define chargeable reassessments and rates before billing.
- **Operations.** Separate restricted audit history from diagnostics. Record actor, action, outcome and revision for sensitive changes. Monitor errors, latency, retry counts and spend via opaque correlation IDs. Exclude files, prompts, credentials and contact details from logs.

## Approval and verification gates

| Gate | Evidence required |
|---|---|
| Local development | Test valid and invalid sessions, logout, disabled users, wrong roles and isolation between two organizations on real MySQL. |
| Real applicant data | Agree processing regions, retention, deletion and access rules. Exercise revocation, file isolation, backup restoration and malicious input handling. |
| AI-assisted reviews | Pass the Phase 1 evidence accuracy, fairness and latency checks. Demonstrate manual recovery after model outage and invalid output. |
| Paid release | Confirm credit and publication policies. Verify concurrent last-credit requests, duplicate delivery, failure recovery and audit visibility. Test mobile and keyboard journeys against the [design brief](02-03-design.md). |

These are acceptance criteria, not test results. Hosting, identity service, queue, storage and billing providers remain open.

## Local implementation map · December 25, 2026

```text
Evaluation/
├── .env.example                 validated local defaults
├── frontend/
│   ├── app/                     landing, signup, login and jobs routes
│   ├── components/              shared brand
│   ├── features/{auth,jobs}/   interactive forms and workspace
│   ├── lib/                     server configuration
│   └── smoke.mjs                Chrome journey
├── backend/
│   ├── main.py                  API composition, errors and request events
│   ├── config.py                settings and local profile validation
│   ├── app/                     auth.py, signup.py, jobs.py and database.py
│   ├── migrations/              baseline, expiry index and signup fields
│   ├── migrate.py               local migration runner
│   └── tests/                   access, contracts and evaluation
├── scripts/                     service manager, shell functions, evaluator
├── .github/                     CI, dependency updates and review template
└── docs/                        decisions and operating instructions
```

The local UI calls /api/v1/session and /api/v1/jobs through the same-origin rewrite. Legacy /api/session and /api/jobs remain available during migration. Server-rendered jobs use an explicit cookie and the configured private API origin. The liveness endpoint is /api/v1/health. The manager checks MySQL separately. Request events contain a generated correlation ID, status, route, severity and elapsed time.

The initial implementation retains PyMySQL and small feature routers. Split persistence from business logic when workflows span multiple operations. Local SQL migrations avoid introducing an ORM solely for the existing tables. Next.js keeps the original public URLs. Future modules and infrastructure directories should appear only alongside working functionality.

See [environment setup](environment-setup.md) for local operation and deployment prerequisites. The offline evaluator checks normalized skills and source excerpt presence. It cannot establish semantic correctness, fairness or AI launch readiness.

## Guided recruitment workflow · December 25, 2026

Authentication returns the recruiter to Dashboard. Jobs owns role details. Candidates, Reviews, and Interviews use the selected job ID in the URL and load data from the authenticated workspace. Existing Jobs and Reviews URLs remain available.

Local uploads create staged review rows. The job-scoped screening endpoint promotes staged rows to the existing background worker queue. Legacy queued and scored rows keep their state. New job descriptions supply screening input when explicit legacy criteria are absent.

Interview previews use the original local PDF to propose a single unambiguous address for recruiter confirmation. Invitation records store the latest attempt state and timestamp. Accepted and unconfirmed attempts block duplicate sends. Explicit mail-server rejections allow a recruiter to retry. Server acceptance is distinct from inbox delivery.

For an authorized SMTP sender, configure `ROLEWISE_SMTP_HOST` and `ROLEWISE_SMTP_FROM` in the API process environment. The transport uses implicit TLS on port 465. An authenticated sender also needs `ROLEWISE_SMTP_USER` and `ROLEWISE_SMTP_PASSWORD`; the sender address should accept replies for interview coordination. Keep these settings server-side. Mail starts disabled when sender settings are absent.

The production build, type checking, and ten existing backend tests passed with migrations 008 and 009 applied locally. Live SMTP delivery requires sender configuration and separate verification.

Candidates and Reviews both expose the job-scoped action to queue staged resumes. The workspace polls while queued results are outstanding. The dashboard shows workspace totals and candidate counts for recent roles. Interview previews offer a phone number for manual verification when there is no single usable email and exactly one plausible phone number was found.

### Requirement-level screening

The worker scores explicit criteria and includes matching resume excerpts. Job descriptions can supply an explicitly labeled requirements block. Recruiters can replace the inferred criteria under Screening requirements in Reviews, with one criterion per line and an optional `Preferred:` prefix. Required criteria receive twice the weight of preferred criteria. Saving the list queues the selected job's local resumes for re-screening and preserves recruiter shortlist and review state. Legacy results keep their existing scores until queued again.

The scorer uses deterministic evidence matching and a small set of technology aliases. The local Qwen model can draft a summary and follow-up question. It does not set the score or make a recruitment decision.

### Rejection decisions and email

Recruiters manually reject and reopen individual job applications. The Rejected tab shows the latest decision, recruiter, timestamp, and separate email status. Rejection hides prior shortlist membership from Interviews and dashboard counts. Reopening restores the prior shortlist selection if one existed.

The rejection email preview requires an active rejection and workspace membership. It reuses the SMTP transport, checks the confirmed recipient against the resume, and atomically claims the email attempt before sending. Explicit refusal is retryable. Accepted and unconfirmed sends block duplicates, including after reopening and rejecting again. The default template makes future resume retention conditional on the candidate’s agreement.

Recruiters can provide equivalent keyword spellings on one criterion line, separated by `|`. Each line contributes its weight once when at least one keyword appears. Results produced by the earlier word-count scoring method are flagged for re-screening in Reviews. Saving keywords and re-screening recalculates results for the selected role.

Job creation can populate the existing screening criteria field from technical skills, work responsibilities, related role titles, preferred qualifications, and experience bounds. Related titles count as a single preferred criterion. Minimum experience can contribute to the score only when supported by an explicit experience-duration claim in the resume. The target maximum is display-only. The parser does not infer employment duration from dates or verify that a stated duration applies to a specific skill.
