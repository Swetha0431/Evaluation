# Resume storage · synthetic pilot

On the Jobs page, expand a saved job and choose synthetic PDFs. Selection starts upload immediately, one file at a time. Keep the page open. The UI reports stored, duplicate, failed and skipped files. Reselecting the batch retries missing files. Names stay in the browser.

The root environment selects local storage. New checkouts default to uploads disabled. To enable the synthetic pilot set UPLOAD_ENABLED=true and restart. Apply migration 004 first. The default limits are 1,000 files per selection, 5,000,000 bytes per PDF and 5,000 MB per organization across jobs. Independent organizations do not share quotas.

GET /api/v1/jobs/{job_id}/resumes reports usage. POST accepts a raw application/pdf body. The API checks membership and job scope. A short-lived parser checks structure and page count. A MySQL organization lock serializes quota checks and saves. Duplicate detection uses a per-job SHA-256 checksum. MySQL records metadata in resume_uploads and the provider stores bytes under quarantine/{organization}/{job}/{checksum}.pdf. Local storage is under .local/storage and never served as public files.

## AWS activation gate

Only Hyderabad (ap-south-2) is approved. Keep STORAGE_DRIVER=local until the following are verified. Never upgrade, create an AWS Organization, enable paid-only features or use real candidate information during this pilot.

1. Finish account verification. Confirm an active [AWS Free Plan](https://aws.amazon.com/free/), available credits and Hyderabad access. Stop on any paid requirement. Plan credits are time-limited. Plan for expiry before putting data in AWS.
2. Create a dedicated general purpose S3 bucket named rolewise-dev- followed by a unique opaque suffix. Use Hyderabad, bucket-owner-enforced ownership, all four public access blocks, no public policy, SSE-S3 encryption and no replication. Restrict access to the development principal. Avoid version accumulation. Monitor storage and request usage in AWS.
3. Configure a dedicated temporary-credential profile named rolewise. Replace BUCKET_NAME in the [policy template](../infrastructure/aws/resume-writer.json) with the actual verified name before applying. Use separate provisioning permissions. Never save access keys in the repo or give the application root credentials.
4. Set ROLEWISE_AWS_ACCOUNT and AWS_S3_BUCKET locally. Run `.venv/bin/python -m scripts.aws_check`. It makes read-only checks for active plan, remaining USD credits, expiry, matching account, bucket ownership, region and public access blocks. The billing control plane is queried in us-east-1. Resume writes target Hyderabad only.
5. After verifying permissions and Free Plan eligibility, select STORAGE_DRIVER=s3, restart and test with one synthetic PDF. Confirm its metadata and private object. The adapter repeats the checks before each write and refuses failed checks. A quota is not a monetary cap. Keep the AWS account on Free Plan. Switching drivers does not migrate existing files.

## Verification and limits

Run `.venv/bin/python -m scripts.benchmark_uploads` to validate, store and read back 1,000 tiny generated one-page PDFs with four local workers. The initial run took 92.1 seconds. This excludes HTTP, database, S3, malware scanning and AI. The integration suite covers corrupt and oversized files, tenant isolation and duplicate suppression. No cloud load test is authorized under the zero-spend pilot.

Before real data, add malware scanning, sandboxing, retention and deletion workflows, object reconciliation after database failures, and review the data region. Before enterprise load, replace sequential API uploads and serialized storage writes with bounded direct uploads, durable reservations and asynchronous processing. Benchmark realistic file sizes and concurrent users. No automatic migration, download, extraction or scoring is included in this intake step.
