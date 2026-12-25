"""Parse synthetic PDF structure in a short-lived subprocess."""

import io
import resource
import sys

resource.setrlimit(resource.RLIMIT_CPU, (3, 4))
if sys.platform.startswith("linux"):
    resource.setrlimit(resource.RLIMIT_AS, (256 * 1024**2, 256 * 1024**2))
from pypdf import PdfReader  # noqa: E402

pdf = PdfReader(io.BytesIO(sys.stdin.buffer.read(5_000_001)), strict=True)
if pdf.is_encrypted or not 1 <= len(pdf.pages) <= 100:
    sys.exit(1)

if "--text" in sys.argv:
    import json

    pages = []
    total = 0
    for page in pdf.pages:
        text = page.extract_text() or ""
        total += len(text)
        if total > 100000:
            sys.exit(1)
        pages.append(text)
    print(json.dumps(pages))
