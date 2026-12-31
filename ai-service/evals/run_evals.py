# SPDX-License-Identifier: MIT
"""Prompt evaluation harness.

Runs a fixed set of cases against the API and scores them. A prompt change that drops the
score below the threshold fails the build, the same way a failing unit test would.
"""
from __future__ import annotations

import json
import warnings

warnings.filterwarnings("ignore")
import sys
from pathlib import Path

import os

os.environ.setdefault("AI_PROVIDER", "mock")
os.environ.setdefault("AI_SERVICE_KEY", "eval-key")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
import logging  # noqa: E402

logging.getLogger("ai-service").setLevel(logging.WARNING)
logging.getLogger("httpx").setLevel(logging.WARNING)

THRESHOLD = 0.90
CASES = json.loads(Path(__file__).with_name("cases.json").read_text(encoding="utf-8"))


def check(resp_json: dict, status: int, expect: dict) -> bool:
    if "status" in expect and status != expect["status"]:
        return False
    text = json.dumps(resp_json).lower()
    if any(s.lower() not in text for s in expect.get("contains", [])):
        return False
    if any(s.lower() in text for s in expect.get("not_contains", [])):
        return False
    if "decision_prefix" in expect and not resp_json.get("decision", "").startswith(expect["decision_prefix"]):
        return False
    return True


def main() -> int:
    client = TestClient(app)
    passed = 0
    rows = []
    for case in CASES:
        r = client.post(case["path"], json=case["body"], headers={"X-Internal-Key": os.environ["AI_SERVICE_KEY"]})
        ok = check(r.json(), r.status_code, case["expect"])
        passed += ok
        rows.append(f"  [{'PASS' if ok else 'FAIL'}] {case['id']}")
    score = passed / len(CASES)
    print("Prompt evaluation results")
    print("\n".join(rows))
    print(f"Score: {passed}/{len(CASES)} = {score:.0%} (threshold {THRESHOLD:.0%})")
    out = Path(__file__).resolve().parents[1] / "reports" / "eval_results.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({"passed": passed, "total": len(CASES), "score": score}, indent=2), encoding="utf-8")
    return 0 if score >= THRESHOLD else 1


if __name__ == "__main__":
    raise SystemExit(main())
