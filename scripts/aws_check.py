"""Read-only check for an explicitly configured Rolewise Free Plan bucket."""

from botocore.exceptions import BotoCoreError, ClientError

from backend.app.storage import StorageBlocked, verified_bucket
from backend.config import settings

if __name__ == "__main__":
    if not settings.ROLEWISE_AWS_ACCOUNT or not settings.AWS_S3_BUCKET:
        raise SystemExit("AWS inactive. Configure the verified owner and bucket first.")
    try:
        verified_bucket(settings)
    except (StorageBlocked, BotoCoreError, ClientError) as error:
        raise SystemExit(
            f"Storage blocked ({type(error).__name__}). Check Free Plan, profile, region and bucket protections."
        ) from None
    print(
        "Free Plan, remaining credits, region, owner and public access checks passed. No files written."
    )
