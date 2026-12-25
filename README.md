# Rolewise

Rolewise is a local recruitment workspace for testing with synthetic candidates. Recruiters can create jobs, upload PDF resumes, compare resume evidence with role requirements, record shortlist decisions, and prepare interview or rejection emails. The Reviews page shows the evidence behind each coverage score. An optional local model adds a candidate summary and an interview question.

## Prerequisites

Run the commands below from the repository root on macOS or Linux using a shell such as Zsh or Bash. Use a normal user account for the private database process.

| Tool | Used for |
| --- | --- |
| Python 3.12 with venv and pip | FastAPI, migrations, screening worker, and backend tests |
| Node.js 22 and npm | Next.js UI and Playwright tests |
| MySQL Server 8 and client utilities | Project-local database. Put `mysqld` and `mysqladmin` on PATH |
| `lsof` and `ps` | Identifying the local processes managed by Rolewise |
| Google Chrome | Browser smoke tests |
| Poppler and Ollama (optional) | The `pdftotext` extraction fallback and local AI summaries, respectively |

## 1. Install dependencies

From a fresh checkout, create the virtual environment, install the pinned dependencies, and copy the workstation configuration. The frontend lockfile is in `frontend/`.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements-dev.txt
(cd frontend && npm ci)
cp -n .env.example .env
mkdir -p -m 700 .local
```

In the root `.env`, set the following values for a manual recruitment test. The example configuration disables uploads and email capture by default.

```dotenv
STORAGE_DRIVER=local
UPLOAD_ENABLED=true
LOCAL_TEST_OUTBOX=true
```

This profile stores PDFs, test emails, credentials, logs, and database files under the Git-ignored `.local/` directory. Use synthetic data throughout.

## 2. Initialize the private MySQL instance once

Skip this section if this checkout already has an initialized `.local/mysql` directory and credentials. The following commands target an empty project-local data directory.

In **terminal A**, initialize MySQL, then leave the server running in the foreground. It accepts connections through the project socket.

```sh
mysqld --no-defaults --initialize-insecure --datadir="$PWD/.local/mysql" --log-error="$PWD/.local/mysql-init.log"
mysqld --no-defaults --datadir="$PWD/.local/mysql" --socket="$PWD/.local/mysql.sock" --skip-networking --mysqlx=OFF --log-error="$PWD/.local/mysql.log"
```

In **terminal B**, from the same repository root, check for `mysqld is alive` before running bootstrap and migrations.

```sh
mysqladmin --no-defaults --socket="$PWD/.local/mysql.sock" --user=root ping
.venv/bin/python backend/bootstrap.py
.venv/bin/python -m backend.migrate
```

Bootstrap creates the database, scoped application account, and initial recruiter, then sets a generated root password. Migrations install the remaining tables and permissions. After migrations finish, stop the foreground database in terminal A with Ctrl+C and wait for it to exit. The service manager can then take ownership of the next start.

## 3. Start Rolewise and sign in

```sh
.venv/bin/python -m scripts.services start
.venv/bin/python -m scripts.services status
```

The manager generates the frontend environment, starts MySQL, FastAPI and the screening worker for local storage, builds the web preview, and starts Next.js. Status should report each service as ready.

- Open [Rolewise login](http://127.0.0.1:3000/login). The bootstrap recruiter is `hr@example.test`. Its generated password is in the private file `.local/login-password`.
- To create an independent test workspace, open [Sign up](http://127.0.0.1:3000/signup) and use a synthetic email address.
- The [API health endpoint](http://127.0.0.1:8000/api/v1/health) is available on the default backend port.

## 4. Test the recruitment workflow

1. In **Jobs**, create a role and enter its required and preferred criteria. For an initial example, use Node.js, TypeScript, and MySQL.
2. Generate synthetic PDF fixtures with `node scripts/sample-resumes.mjs`. In **Candidates**, choose the job and upload files from `sample-resumes/`.
3. Select **Start AI review**. The worker processes the queue. Open **Reviews** to compare requirement coverage, supporting evidence, and criteria to verify. HR records the shortlist or rejection decision.
4. To test email, use a synthetic resume containing one unambiguous test email address. In **Interviews**, choose the role and select a shortlisted recipient. In **Rejected**, open the rejection email preview for the candidate. Confirming a send with `LOCAL_TEST_OUTBOX=true` records **Captured locally** and writes the message under `.local/test-outbox/new/`.

### Optional AI summaries

Scoring uses the local requirement matcher. To also generate narrative summaries and follow-up questions, install Ollama and run it on the configured loopback address. If the desktop app already runs the Ollama server, skip the first command.

```sh
ollama serve
```

In a second terminal, download the configured model once.

```sh
ollama pull qwen3:4b
```

Set `AI_ENABLED=true` in the root `.env`, restart Rolewise, and screen a new resume. The worker contacts Ollama at `http://127.0.0.1:11434`. The Overview displays the AI summary when one was saved for that screening. Previously scored reviews can show shortlist evidence from their stored results without a model call.

## Daily development

```sh
.venv/bin/python -m scripts.services status
.venv/bin/python -m scripts.services stop
.venv/bin/python -m scripts.services start
```

Use stop and start after editing environment settings or to rebuild the managed web preview.

On an existing installation, back up the local database and apply new schema versions with `.venv/bin/python -m backend.migrate` while MySQL is running. Bootstrap is a one-time operation.

## Verification

Run backend integration tests with the private MySQL instance running. Browser checks use Chrome and the running application. Generate sample PDFs before the recruitment smoke test. That test creates a synthetic workspace and leaves its records available for inspection.

```sh
.venv/bin/ruff check backend scripts
.venv/bin/ruff format --check backend scripts
.venv/bin/python -m unittest discover -s backend/tests
(cd frontend && npm run typecheck && npm run build)
node scripts/sample-resumes.mjs
(cd frontend && node smoke.mjs && node recruitment-smoke.mjs)
```

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Database unavailable | Check `.local/mysql.log`, the socket path, and whether the foreground bootstrap instance has exited before starting the manager. |
| Upload unavailable | Check `UPLOAD_ENABLED=true`, apply migrations, and restart. The local pilot accepts PDFs up to 5 MB each. |
| Screening stays queued | Run the status command and inspect `.local/screening.log`. Use local storage for the managed screening worker. |
| Email action disabled | Enable the test outbox, restart, and confirm that the resume contains one usable recipient address. |
| Web or API unavailable | Inspect `.local/web.log` or `.local/api.log`. Keep `SITE_URL` aligned with `FRONTEND_PORT` and `API_BASE_URL` with `BACKEND_PORT`. |

For deeper setup details, see the [environment guide](docs/environment-setup.md), [resume storage guide](docs/resume-storage.md), and [documentation index](docs/README.md).
