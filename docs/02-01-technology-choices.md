# Phase 2, step 1 · Technology choices

**Approved core stack** — Next.js with TypeScript, Python with FastAPI, and MySQL. AI integration and SEO are the primary selection criteria. This decision supersedes the earlier Django and PostgreSQL proposal. The [product scope](01-planning-and-scope.md) and [design brief](02-03-design.md) remain separate from implementation.

## Confirmed choices

| Area | Technology | Rationale and acceptance checks |
|---|---|---|
| Web | Next.js + TypeScript | Render public product and pricing content as readable HTML with [page metadata](https://nextjs.org/docs/app/getting-started/metadata-and-og-images). Check canonical URLs and mobile content parity. Require authorization for private records and exclude them from public pages, caches and sitemaps. |
| API and AI integration | Python + FastAPI | Python supports document and AI tooling. Use [FastAPI validation and OpenAPI contracts](https://fastapi.tiangolo.com/features/) to check response structure. Evaluate factual accuracy and evidence attribution separately against Phase 1 targets. |
| Business records | MySQL | Store organization records, reviews and subscription usage. Verify transactions against real MySQL under concurrent spending and retry scenarios. Test that members cannot read or change another organization’s records, including through direct IDs, search and background tasks. |

## AI pilot · No paid API calls

Start with existing hardware and synthetic resumes. No paid endpoints, cloud fallback or new infrastructure purchases are authorized. Local inference still consumes memory, electricity and processing time.

**Proposed first benchmark** — [Qwen3-4B](https://huggingface.co/Qwen/Qwen3-4B) (Apache 2.0) via [Ollama](https://ollama.com/library/qwen3:4b). The listed 2.5 GB download does not represent runtime memory. Verify memory, latency and throughput before adoption. No model has been installed or evaluated.

Use [structured outputs](https://docs.ollama.com/capabilities/structured-outputs) to request a skill, source page and exact excerpt for each claim. Verify the excerpt against the original text and assess whether it supports the claim. Flag unsupported or contradictory information for human review. Keep score calculation separate from extraction and explain each contribution using the verified evidence.

Apply the [Phase 1 evaluation gates](01-planning-and-scope.md). If quality or speed falls short, keep affected cases in manual review and try another local model. Revisit hosted models only if local options fall short or usage grows enough to justify a cost comparison. Require budget and data-handling approval before any external processing.

## Trade-offs

The separate TypeScript and Python toolchains require API compatibility tests. Budget explicitly for content editing, publication history, login and organization-level permissions previously associated with Django. Do not rely on PostgreSQL-specific row security. The architecture review must specify how tenant isolation is enforced and tested.

## Supporting tools proposed for evaluation

These choices and exact versions remain unapproved.

| Area | Candidate | Evaluation criterion |
|---|---|---|
| Database tooling | SQLAlchemy, Alembic, MySQL [InnoDB transactions](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-model.html) and [DECIMAL](https://dev.mysql.com/doc/refman/8.4/en/fixed-point-types.html) for monetary values | Check driver compatibility, migration recovery and exact credit reconciliation. |
| Identity | Managed OpenID Connect with MFA | Compare costs, account recovery and enterprise sign-on support. Verify role and assignment checks independently. |
| Files and extraction | Private S3-compatible storage and pypdf | Supports the proposed text PDF pilot. Benchmark multi-column resumes. Image-only scans require separate OCR. DOCX support remains undecided. |
| AI evaluation | Pydantic for typed local extraction results | Schema validation checks format. Evidence accuracy needs a separate test. Avoid an orchestration framework until a concrete requirement emerges. |
| Background jobs | Celery with RabbitMQ, provisional | Mature option for document tasks and retries. Adds a broker to operate. Confirm the need against hosting options and expected volume before adopting both. |
| Monitoring | Python logging with JSON output and OpenTelemetry for traces and metrics | Portable instrumentation. Choose a monitoring service after checking ingestion cost, redaction and retention. Operational logs alone do not satisfy audit requirements. |
| Engineering checks | Ruff, mypy, pytest, strict TypeScript, Playwright and axe-core | Cover API contracts, MySQL behavior, browser tasks and accessibility. Include manual keyboard and screen-reader checks. |

## Decisions to defer

| Decision | Evidence required before commitment | Suggested owner |
|---|---|---|
| Production AI selection | Compare candidates on the same synthetic or authorized cases using Phase 1 accuracy, fairness, latency and cost targets. Check retention, training use and processing regions before real data. | HR and engineering |
| Hosting, identity vendor and monitoring service | Launch countries, data residency, enterprise SSO needs, expected users, team skills and monthly budget. Include storage, logs and broker costs. | Product and operations |
| Billing provider | Sales-led or self-service purchase, supported markets, credit definition, overage authorization, invoice and tax responsibilities. | Product and finance |

**Checkpoint** — Core technology selection is complete. The [architecture draft](02-02-system-architecture.md) is under review alongside local development. See the [local setup and tests](../README.md) for installed components.
