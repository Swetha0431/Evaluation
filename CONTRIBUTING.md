# Contributing to Rolewise

Read the [scope and decisions](docs/README.md) and [security policy](SECURITY.md). Codex and Claude follow the [agent workflow](docs/collaboration/ai-agent-workflow.md).

## Before editing

1. Inspect Git status, including untracked files. Identify the current behavior and the user need.
2. Map the requested outcome to acceptance criteria, edge cases and exclusions. Call out assumptions that change cost, privacy or business rules.
3. Propose the smallest safe change, affected files, verification and rollback. Obtain approval before edits.

## Change and review

Keep changes focused. Follow the [engineering standards](docs/engineering/coding-standards.md). When Git work is authorized, prefer short-lived topic branches and small commits such as `fix: preserve job filters after review`. Stage only reviewed paths. Keep generated files, private data and credentials out of Git. Never rewrite shared history without explicit authorization.

A review request should describe the user outcome, scope, linked requirements, risks, verification evidence, documentation impact and recovery plan. Include synthetic screenshots for visible changes when useful. Identify failures and skipped checks. Apply the [Definition of Done](docs/engineering/definition-of-done.md).

## Checks available today

Run from the repository root after following the [setup guide](README.md). Check service availability before running integration tests.

| Change | Check | Prerequisites |
|---|---|---|
| Documentation | Inspect changed and new files, resolve local links and compare commands with scripts | Include untracked files in the review |
| Frontend | `(cd frontend && npm run typecheck && npm run build)` | Installed frontend packages and an isolated build directory or stopped preview |
| API and data access | `.venv/bin/python -m unittest discover -s backend/tests` | Private project MySQL instance and development fixture |
| Browser flows | `(cd frontend && node smoke.mjs)` | Local MySQL, API, web preview and Chrome |

The smoke test checks page width and login behavior. Manually verify keyboard use, content visibility and error recovery. Add tests for changed behavior beyond existing coverage.

## Delivery gates

CI and deployment automation are planned. Until configured, record manual results. Future CI should run formatting, type checks, dependency and secret checks, unit tests, isolated MySQL tests, production builds and browser checks. Use synthetic fixtures and narrowly scoped credentials. Never give untrusted builds deployment secrets.

Before release, verify supported runtimes, configuration, a restorable backup, migrations, rollback compatibility and monitoring in staging. Record the artifact revision, approval, release owner and rollback triggers. After an authorized deployment, verify critical flows and service health. Escalate failures to the release owner. A passing build alone does not authorize deployment.
