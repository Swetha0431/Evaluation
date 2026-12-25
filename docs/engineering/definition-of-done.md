# Definition of Done

Apply the checks relevant to the approved change. Mark each **pass**, **fail**, **blocked** or **not applicable** with evidence or a reason. Record any unrun check. An applicable blocked or failed gate remains open. Distinguish completion of a scoped change from authorization to release.

## Scope and implementation

- [ ] The approved outcome, acceptance criteria and edge cases are addressed. Remaining decisions and exclusions are explicit.
- [ ] The diff and new files have been reviewed against the [standards](coding-standards.md). Unrelated work is intact.
- [ ] Relevant formatting, type, dependency and build checks pass. Configuration and dependencies are reproducible.
- [ ] Public contracts, existing records and migration recovery are verified where affected.

## Safety and experience

- [ ] [Threat review](../../SECURITY.md) covers changed boundaries. Access, tenant isolation, sensitive data handling and failure paths have test evidence.
- [ ] Loading, empty, error, retry and success states work on supported widths. Keyboard, focus, assistive technology and applicable public SEO checks pass.
- [ ] AI changes meet agreed evidence, fairness and consistency gates. A human retains decision authority.
- [ ] Changed usage calculations reconcile for retries, concurrent requests and failures.

## Verification and handoff

- [ ] Applicable unit, integration, end-to-end and regression tests pass. Defect fixes include a regression check.
- [ ] Performance is within the agreed workload budget. Logs and monitoring support diagnosis without disclosing private data.
- [ ] Setup, requirements, decisions and operating instructions reflect the change. Local links resolve and examples match available commands.
- [ ] The handoff lists changed files, checks and results, limitations, risks and follow-up owners.
- [ ] For release work, staging verification, backup restoration, rollback and deployment approval are recorded.

For a documentation-only change, check scope, factual consistency, links, examples, safety and handoff. Mark application checks inapplicable when no executable behavior changed.
