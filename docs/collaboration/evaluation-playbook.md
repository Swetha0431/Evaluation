# Evaluation playbook

Use for read-only reviews and for verifying an approved change. Follow the [shared workflow](ai-agent-workflow.md). Run state-changing checks only in an approved environment. Use synthetic fixtures. Never include credentials or candidate data in evidence.

## Review method

1. Define the revision, scope, approved criteria, environment and exclusions. Include relevant untracked files.
2. Trace the main user journey and failure paths across the UI, API, data and operations boundaries. Select checks from the [contribution guide](../../CONTRIBUTING.md).
3. Record observed behavior, expected behavior and reproducible evidence. Separate verified defects from hypotheses. Report any missing test coverage.
4. Prioritize by user impact and likelihood. Review fixes against the original case and adjacent regressions. Apply the [Definition of Done](../engineering/definition-of-done.md).

| Severity | Example | Action |
|---|---|---|
| Critical | Exposed tenant records or irreversible data loss | Block affected release and privately escalate |
| High | Incorrect charges or an unusable core journey | Resolve before affected release |
| Medium | Recoverable workflow failure with a workaround | Assign owner and retest date |
| Low | Minor inconsistent wording | Track with related work |

For each finding record severity, affected path and location, evidence, user impact, recommended correction, verification and owner. A review with no findings must still state what was examined and what remains unknown.

## AI evaluation

Use the [Phase 1 targets](../01-planning-and-scope.md). Freeze a synthetic test set with independently reviewed expected claims and source excerpts. Include missing dates, negation, similar skill names, conflicting evidence and documents containing instructions. Record dataset, prompt, model and rule versions. Keep the evaluation set separate from tuning examples.

Report precision as correct extracted skills divided by extracted skills and recall as correct extracted skills divided by expected skills. Report counts and flag zero denominators as undefined. Compare results by document type, verify supporting excerpts, repeat fixed inputs and vary excluded attributes in paired cases. Record disagreements, processing time and costs. Escalate unsupported scoring or unexplained differences for human review.

## Reusable prompts

Replace bracketed fields. Start each prompt with “Inspect read-only. Do not modify files or services. Report evidence and uncertainty.”

| Review | Prompt |
|---|---|
| Requirements | For [feature], separate confirmed outcomes, proposals and open rules. Give testable acceptance criteria and exclusions. |
| Architecture | Trace [journey] across trust boundaries. Identify coupling, failure recovery and the simplest viable alternative. |
| Implementation planning | Map [requirement] to affected files. Propose minimal edits, dependencies, rollback and verification. Wait for approval. |
| Code | Review [change] for correctness, maintainability and regressions. Prioritize concrete findings with file locations. |
| Security | Apply the [threat review](../../SECURITY.md) to [boundary]. Identify missing controls and safe regression tests. |
| Testing | Map [acceptance criteria] to existing tests. Identify missing negative, concurrent and recovery cases. |
| Performance | Compare [baseline] and [result] under equivalent load. Explain bottlenecks, measurement limits and follow-up checks. |
| UX and SEO | Review [screen] for keyboard use, narrow layouts, recovery, metadata and private content exposure. |
| AI | Compare [evaluation run] with approved targets. Flag unsupported claims, instability, fairness gaps and cost changes. |
| Release | Check [revision] against the Definition of Done. List blockers, pending approvals and rollback evidence. Do not deploy. |

### Offline check

Run `.venv/bin/python -m scripts.evaluate path/to/synthetic.json` on a JSON array. Each case contains a list of page strings in `pages`, expected normalized skill names in `expected` and a list of `claims` with `skill`, one-based `page` and `excerpt`. The runner measures exact skill matches and counts missing source excerpts separately. Manually assess meaning and negation even when an excerpt exists. See [synthetic test cases](../../backend/tests/test_evaluation.py).
