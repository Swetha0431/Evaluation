# Rolewise security policy

Use synthetic data in development. Real applicant data requires the [architecture release gates](docs/02-02-system-architecture.md) and explicit authorization. Keep credentials, session tokens, private files and local database state out of source control, issue reports, prompts and logs.

## Reporting and response

Report suspected issues privately to the repository owner through an agreed private channel. No dedicated reporting address has been designated. Avoid public issues containing sensitive details. Provide affected behavior, revision, impact and sanitized evidence. Stop affected processing if authorized, preserve restricted evidence and notify the owner. Coordinate containment, credential rotation, recovery and verification. Add a regression test and document residual risk.

## Threat review

Use [OWASP threat modeling](https://owasp.org/www-community/Threat_Modeling) to identify risks and [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) to select applicable verification requirements. Record the ASVS version and requirement IDs used in a review. This policy does not assert compliance.

For changes to a trust boundary, record the asset, actor, data flow, threat, likelihood, impact, mitigation, test result, remaining risk and responsible owner. Review these scenarios when applicable.

| Boundary | Required control | Verification |
|---|---|---|
| Browser to API | Validate input, authorize operations, protect state changes against CSRF, limit attempts, expire and revoke sessions. Require HTTPS and secure cookies outside loopback development. | Reject cross-origin mutations, stale sessions and disabled accounts. |
| Organization to record | Derive tenant and permissions from verified membership. Check role, object scope and assignment on every operation. | Two organizations with similar records cannot see each other’s lists, counts, files or jobs. Recheck after revocation. |
| Uploaded file to parser | Bound size and processing time, verify content, quarantine unsafe files and isolate processing. | Unreadable or unsupported documents yield safe failure states and no score. |
| Document to AI | Treat text as evidence only. Ignore embedded instructions. Verify excerpts and exclude protected or irrelevant attributes. | Unsupported claims are flagged. Changing excluded details leaves the match unchanged. |
| Editor to public site | Restrict publishing, validate links, escape output and isolate drafts from public caches. | Unauthorized publication fails. Restoring content preserves contract terms. |
| Worker to data and billing | Recheck scope and revision, prevent duplicate writes, use transactions and respect deletion. | Retries cannot double-charge or restore deleted records. |
| Application to telemetry | Restrict access, separate audit events from diagnostics and minimize collected data. | Synthetic sensitive markers are absent from logs, traces and public errors. |

Use least-privilege service accounts. Never grant candidate access solely because someone manages pricing or infrastructure. Review dependencies and retention rules before adding new data destinations.
