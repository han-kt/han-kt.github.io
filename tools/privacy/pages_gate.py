#!/usr/bin/env python3
"""Self-contained Pages gate. Copy this file to the public repository.

It intentionally duplicates the path and content rules in
src/scripts/_public_artifact_scan.py. tests/test_deploy_privacy.py checks that
the two copies still match.
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ALLOWED_TOP = re.compile(
    r"^(index\.html|publications\.html|404\.html|robots\.txt|sitemap\.xml|CNAME"
    r"|\.nojekyll|favicon\.ico|css/|js/|images/|publications/|research/|projects/"
    r"|acm20\d\d/|books/genai4cav/"
    r"|\.github/workflows/privacy-gate\.yml$|tools/privacy/pages_gate\.py$)"
)
PATH_DENY = re.compile(
    r"(^|/)(faculty_app|research-map|reviews|profile|private)(/|$)"
    r"|tamu|cover[_ -]?letter|(research|teaching|personal|diversity)[_ -]?statement"
    r"|recommendation|reference[_ -]?letter|job[_ -]?talk|_draft\b"
    r"|(^|/)(CLAUDE|AGENTS)\.md$|(^|/)\.(claude|cursor)(/|$)|(^|/)\.DS_Store$",
    re.I,
)
CONTENT_DENY = re.compile(
    r"faculty[ _-]?applications?\b|faculty_app\b|research-map\b|cover letter"
    r"|research statement|teaching statement|personal statement|diversity statement"
    r"|statement of (research|teaching)|letters? of (recommendation|reference)"
    r"|recommendation letter|search committee|job talk|chalk talk|startup package"
    r"|toyota confidential|internal use only|confidential peer review",
    re.I,
)


def main() -> None:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    problems = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [name for name in dirnames if name != ".git"]
        for name in filenames:
            if name == ".git":
                continue
            path = Path(dirpath) / name
            rel = path.relative_to(root).as_posix()
            if PATH_DENY.search(rel) or not ALLOWED_TOP.match(rel):
                problems.append(rel)
                continue
            if path.suffix.lower() == ".pdf" and shutil.which("pdftotext"):
                with tempfile.NamedTemporaryFile(suffix=".pdf") as handle:
                    handle.write(path.read_bytes())
                    handle.flush()
                    text = subprocess.run(["pdftotext", "-q", handle.name, "-"], capture_output=True).stdout
                if CONTENT_DENY.search(text.decode(errors="replace")):
                    problems.append(rel + " (private marker)")
            elif path.suffix.lower() in {".html", ".js", ".css", ".txt", ".svg", ".xml", ".json"}:
                if CONTENT_DENY.search(path.read_text(errors="replace")):
                    problems.append(rel + " (private marker)")
    if problems:
        print("privacy gate failed:", file=sys.stderr)
        for item in problems[:30]:
            print("  - " + item, file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
