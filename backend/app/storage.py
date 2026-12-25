"""Private quarantine storage. Never silently switch provider."""

import os
from datetime import datetime, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile

import boto3
from botocore.config import Config

from backend.config import ROOT, settings


class StorageBlocked(Exception):
    pass


def require_free(plan, account):
    remaining = plan.get("accountPlanRemainingCredits") or {}
    expiry = plan.get("accountPlanExpirationDate")
    if not (
        account
        and plan.get("accountId") == account
        and plan.get("accountPlanType") == "FREE"
        and plan.get("accountPlanStatus") == "ACTIVE"
        and remaining.get("unit") == "USD"
        and (remaining.get("amount") or 0) > 0
        and expiry
        and expiry > datetime.now(timezone.utc)
    ):
        raise StorageBlocked("Active AWS Free Plan and credits required")


def verified_bucket(cfg):
    session = boto3.Session(profile_name=cfg.ROLEWISE_AWS_PROFILE)
    options = Config(
        connect_timeout=3,
        read_timeout=5,
        retries={"total_max_attempts": 1},
        ignore_configured_endpoint_urls=True,
    )
    plan = session.client(
        "freetier", region_name="us-east-1", config=options
    ).get_account_plan_state()
    require_free(plan, cfg.ROLEWISE_AWS_ACCOUNT)
    s3 = session.client("s3", region_name=cfg.AWS_REGION, config=options)
    args = {
        "Bucket": cfg.AWS_S3_BUCKET,
        "ExpectedBucketOwner": cfg.ROLEWISE_AWS_ACCOUNT,
    }
    if s3.get_bucket_location(**args).get("LocationConstraint") != cfg.AWS_REGION:
        raise StorageBlocked("Unexpected bucket region")
    block = s3.get_public_access_block(**args)["PublicAccessBlockConfiguration"]
    if not all(
        block.get(k)
        for k in (
            "BlockPublicAcls",
            "IgnorePublicAcls",
            "BlockPublicPolicy",
            "RestrictPublicBuckets",
        )
    ):
        raise StorageBlocked("Public access must be blocked")
    return s3


def put(key, data, cfg=settings):
    if cfg.STORAGE_DRIVER == "s3":
        verified_bucket(cfg).put_object(
            Bucket=cfg.AWS_S3_BUCKET,
            ExpectedBucketOwner=cfg.ROLEWISE_AWS_ACCOUNT,
            Key=key,
            Body=data,
            ContentType="application/pdf",
            ServerSideEncryption="AES256",
        )
        return
    root = (ROOT / cfg.STORAGE_PATH).resolve()
    target = (root / key).resolve()
    if root not in target.parents:
        raise StorageBlocked("Invalid key")
    target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=target.parent, delete=False) as tmp:
        try:
            tmp.write(data)
            tmp.flush()
            os.replace(tmp.name, target)
        finally:
            Path(tmp.name).unlink(missing_ok=True)


def get(key, cfg=settings):
    """Read a private object for server-side processing only."""
    if cfg.STORAGE_DRIVER == "s3":
        response = verified_bucket(cfg).get_object(
            Bucket=cfg.AWS_S3_BUCKET,
            ExpectedBucketOwner=cfg.ROLEWISE_AWS_ACCOUNT,
            Key=key,
        )
        return response["Body"].read()
    root = (ROOT / cfg.STORAGE_PATH).resolve()
    target = (root / key).resolve()
    if root not in target.parents or not target.is_file():
        raise StorageBlocked("Invalid key")
    return target.read_bytes()
