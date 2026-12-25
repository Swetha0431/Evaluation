"""Validate and round-trip 1,000 generated PDFs locally. No network or database."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic

from backend.app.storage import put
from backend.app.uploads import validate
from backend.config import HOME, settings
from backend.tests.test_uploads import synthetic

with TemporaryDirectory(dir=HOME) as folder:
    cfg = settings.model_copy(
        update={"STORAGE_DRIVER": "local", "STORAGE_PATH": folder}
    )

    def run(i):
        data = synthetic(i)
        validate(data)
        put(f"test/{i}.pdf", data, cfg)
        return (Path(folder) / f"test/{i}.pdf").read_bytes() == data

    start = monotonic()
    with ThreadPoolExecutor(max_workers=4) as workers:
        print(
            sum(workers.map(run, range(1000))),
            "verified in",
            round(monotonic() - start, 1),
            "seconds",
        )
