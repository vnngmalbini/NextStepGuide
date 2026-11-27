"""Isolated PDF parser entry point; no settings or server credentials are inherited."""
import json
import os
import sys
from dataclasses import asdict

if os.name == 'posix':
    import resource
    resource.setrlimit(resource.RLIMIT_AS, (512 * 1024 * 1024, 512 * 1024 * 1024))
    resource.setrlimit(resource.RLIMIT_CPU, (20, 20))

from .extract import extract_pdf

try:
    body = sys.stdin.buffer.read(12 * 1024 * 1024 + 1)
    if len(body) > 12 * 1024 * 1024:
        raise ValueError()
    output = asdict(extract_pdf(body, ''))
    sys.stdout.write(json.dumps(output))
except Exception:
    sys.exit(2)
