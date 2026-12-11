#!/usr/bin/env python3
"""Validate the specification scaffold without app dependencies."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
required = [
    "AGENTS.md", "README.md", "docs/PRODUCT.md", "docs/ARCHITECTURE.md",
    "docs/CURRICULUM.md", "docs/CONTENT_POLICY.md", "docs/DESIGN.md",
    "docs/API.md", "docs/TESTING.md", "docs/TASKS.md", "docs/WORKSTREAMS.md", ".env.example",
    ".dev.vars.example", ".gitignore",
]
for name in required:
    path = root / name
    assert path.is_file() and path.stat().st_size, f"Missing or empty: {name}"
    assert "Fitrah" not in path.read_text(), f"Old brand in {name}"
for name in (".env", ".env.local", ".dev.vars"):
    assert not (root / name).exists(), f"Local secret file present: {name}"
print("Sabilo rails check passed")
