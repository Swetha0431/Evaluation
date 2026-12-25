# Engineering standards

Apply these rules to the approved [stack](../02-01-technology-choices.md). Follow the [architecture](../02-02-system-architecture.md) distinction between local capabilities and launch proposals.

## Maintainability

- Apply SOLID through focused modules and explicit dependencies. Keep HTTP handling, business decisions and persistence independently testable.
- Apply DRY to repeated business rules. Follow KISS and YAGNI by adding abstractions only when they simplify a concrete use case.
- Use descriptive names, strict TypeScript, Python type hints and runtime validation at trust boundaries. Document reasons for surprising behavior.
- Assess dependencies for maintenance, licensing, security, runtime support and cost. Preserve reproducible installs and update lockfiles when required.

## Frontend

Keep routes focused on composition. Reuse accessible controls and keep feature-specific behavior near its screen. Prefer semantic HTML and native form behavior. Explain errors beside labeled inputs, preserve safe entries, prevent double submission and announce status changes. Support keyboard navigation, visible focus and zoom. Target WCAG 2.2 AA.

Test at 320, 390, 768 and 1280 CSS pixels, including long labels, slow responses, empty states and unavailable services. Keep public headings, metadata, canonical links and mobile content consistent. Keep private data out of indexing, shared caches and analytics. Enforce access on the server.

## API and MySQL

- Document methods, permissions, input constraints, success and failure responses. Keep changes backward compatible or specify a versioned migration path. Check contracts against consumers.
- Use consistent HTTP status codes, safe error messages and opaque request IDs. Bound list sizes and allowlist sort fields. Parameterize values.
- Enforce tenant scope, foreign keys and uniqueness in the appropriate layers. Group related writes into transactions. Test concurrency, rollback and safe retries for financial operations. Use decimal money values and UTC timestamps.
- Review migrations for existing data, locking, rollout order and recovery. Test against a disposable MySQL database. Never repurpose development bootstrap scripts as production migrations.

## AI and human oversight

Keep model output separate from verified facts. Record evidence and input, prompt, model and scoring revisions. Require human review of ambiguity. Missing evidence does not establish inability. No automated hiring or rejection. Use the [security controls](../../SECURITY.md) and [evaluation playbook](../collaboration/evaluation-playbook.md).

## Observability and performance

Emit structured events with UTC timestamp, severity, stable event name, correlation ID, outcome and relevant duration. Restrict sensitive audit events separately and record actor, action and affected revision using opaque IDs. Exclude credentials, contact details, documents and prompts. Avoid record IDs as metric labels.

Measure latency percentiles, failures, queue age, retries and usage where relevant. Define alert thresholds, ownership and an action for each critical alert. Compare before and after on the same dataset and workload. Inspect slow queries and payload size before adding indexes or caches. Verify that optimizations preserve permissions, freshness and correctness.

### Frontend file organization

- Use `frontend/components/ui/` for shared buttons, action links, labeled fields, cards, and indicators. Pass native control attributes through so forms, keyboard navigation, and accessible names work across screens.
- Define backend paths in `frontend/api/endpoints.ts` and put request methods, headers, payload encoding, and transport options in the corresponding domain API module. Server-rendered routes use `frontend/api/server.ts` for authenticated reads. Components own pending states, feedback, and navigation.
- Keep frontend display copy and message formatters in `frontend/constants/text/`, grouped by screen or feature. Keep machine values such as API statuses and HTML attributes alongside the code that uses them.
- Use global design tokens and stylesheets for visual rules. Bind changing numeric values to native meter or SVG attributes.
