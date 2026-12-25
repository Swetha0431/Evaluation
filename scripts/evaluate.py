"""Offline evaluation of synthetic, normalized skill predictions."""

import json
import sys
from pathlib import Path


def evaluate(rows):
    counts = {"correct": 0, "predicted": 0, "expected": 0, "unverified": 0}
    for row in rows:
        expected = set(row["expected"])
        claims = row["claims"]
        predicted = {claim["skill"] for claim in claims}
        counts["correct"] += len(predicted & expected)
        counts["predicted"] += len(predicted)
        counts["expected"] += len(expected)
        for claim in claims:
            page = claim["page"]
            excerpt = claim["excerpt"].strip()
            if not (
                excerpt
                and 1 <= page <= len(row["pages"])
                and excerpt in row["pages"][page - 1]
            ):
                counts["unverified"] += 1
    for metric, key in [("precision", "predicted"), ("recall", "expected")]:
        counts[metric] = counts["correct"] / counts[key] if counts[key] else None
    return counts


if __name__ == "__main__":
    print(json.dumps(evaluate(json.loads(Path(sys.argv[1]).read_text())), indent=2))
