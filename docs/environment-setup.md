# Local Rolewise environment

## Terminal

Open a fresh Zsh terminal after setup. On this Mac the approved shortcuts were appended to ~/.zshrc after creating a timestamped backup. The reusable definitions are in [rolewise.zsh](../scripts/rolewise.zsh). To set up another Mac, adjust the project location, set ROLEWISE_SESSION_ID to a locally available session and review the file before adding its contents to your shell. The extension lookup targets Apple Silicon.

| Command | Action |
|---|---|
| `rolewise` | Enter the project and resume the selected Codex conversation using the extension CLI with the daemon disabled |
| `rolewise-last` | Resume the most recent project session |
| `rolewise-new` | Start a new Codex session |
| `rolewise-cd` | Enter the repository |
| `rolewise-config` | Print an allowlist of nonsecret settings |
| `rolewise-start` | Check MySQL, start the API, build the preview if offline and start Next.js |
| `rolewise-status` | Probe the database, API health and login page |
| `rolewise-stop` | Stop managed processes in reverse order after checking PID, start time and directory |

If the conversation is active elsewhere, close it there and retry in Terminal. Use a new session for independent work. Type natural-language instructions after Codex opens. To remove shortcuts, remove only the Rolewise block and session variable from ~/.zshrc. Preserve other shell edits.

## Settings and lifecycle

Defaults live in [the example environment](../.env.example). Copy it to .env on a fresh checkout. Root .env overrides defaults. Matching process environment variables take precedence. Use plain key=value entries. The loader rejects unknown file keys, invalid ports, external API addresses, unsafe paths and enabling unfinished services.

Run `rolewise-stop` before changing ports. Keep FRONTEND_PORT and SITE_URL consistent, and match BACKEND_PORT to API_BASE_URL. Use `rolewise-start` after changes. The manager generates frontend/.env.local with only API_BASE_URL, SITE_URL, SESSION_COOKIE_NAME and SALES_EMAIL. Existing files without its marker are protected. For manual builds, run `.venv/bin/python -m scripts.services prepare` first. Keep passwords in restricted files under .local. Never source the application .env as shell code.

Use the private MySQL socket and the application account. Bootstrap, migration and integration fixtures target the default local database. Keep those tools off shared databases. After a backup, apply reviewed local migrations with `.venv/bin/python -m backend.migrate`. Migrations are forward-only numbered SQL files with checksums and a database lock. The baseline assumes compatible preexisting tables. Review schema drift manually. Use simple statements without embedded semicolons. MySQL DDL may commit independently. Investigate failures before retrying and restore a tested backup if needed.

The current profile supports local HTTP only. Local storage enables the screening worker. Optional AI summaries require a separately running Ollama server and AI_ENABLED=true. LOCAL_TEST_OUTBOX=true captures emails in .local/test-outbox/new/. The manager does not start Redis or Ollama. Session cookies are HttpOnly and Strict. Use the development account only on loopback. Keep .local logs private. Review service logs there if a check fails. Stop commands skip processes started outside the manager.

## Release readiness

The [CI workflow](../.github/workflows/ci.yml) targets an isolated Ubuntu runner with MySQL and Chrome. It has no deployment credentials or publish step. Before enabling deployment, select a provider, staging environment and secret manager. Require supported runtimes, HTTPS, secure cookies, shared rate limits, monitoring alerts, restore exercises, a reviewed migration path and explicit deployment approval. Verify a rollback in staging by reverting to the prior compatible artifact and checking health, authentication and tenant boundaries.

For optional local intake and conditional S3 access, see [resume storage](resume-storage.md). The project AWS CLI is available at `.local/aws-cli/bin/aws` on this Mac.
# Local screening

`rolewise-start` starts a single screening worker with local resume storage. Selecting Start AI review queues staged
uploads in MySQL. Reload Reviews to see finished screening.
Existing uploads require a separate reprocessing operation.

The local matcher provides text coverage and can extract experience and
education from recognized section headings. When local Ollama is running with
`qwen3:4b`, it can suggest an interview question from requirement terms. Scores
continue to use the deterministic matcher.
