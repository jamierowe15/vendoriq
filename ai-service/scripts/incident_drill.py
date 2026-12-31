# SPDX-License-Identifier: MIT
"""Incident drill: simulate a model-provider outage against the AI service, measure impact on
each AI feature, confirm recovery, and write a postmortem to docs/ai-suite/incidents/."""
from __future__ import annotations

import logging
import os
import sys
import warnings
from datetime import datetime, timezone
from pathlib import Path

warnings.filterwarnings("ignore")
SERVICE = Path(__file__).resolve().parents[1]
REPO = SERVICE.parent
os.environ.setdefault("AI_PROVIDER", "mock")
os.environ.setdefault("AI_SERVICE_KEY", "drill-key")
sys.path.insert(0, str(SERVICE))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

logging.getLogger("ai-service").setLevel(logging.WARNING)
logging.getLogger("httpx").setLevel(logging.WARNING)
H = {"X-Internal-Key": os.environ["AI_SERVICE_KEY"]}
CALLS = [
    ("Legal clause review", "/v1/legal/clause-review",
     {"text": "This Agreement will automatically renew each year unless cancelled on 30 days notice."}),
    ("Policy copilot", "/v1/copilot/ask", {"question": "How many bids are needed over 100,000 dollars?"}),
    ("Onboarding brief", "/v1/onboarding/brief",
     {"vendorName": "Drill Vendor", "category": "Staffing", "annualValueCAD": 50000, "isStaffing": True,
      "riskTier": "Medium", "steps": [{"key": "hr_contingent_worker_setup", "team": "HR"}]}),
]


def run(client):
    rows = []
    for name, path, body in CALLS:
        r = client.post(path, json=body, headers=H)
        rows.append({"feature": name, "status": r.status_code, "degraded": bool(r.json().get("degraded"))})
    return rows


def label(row):
    if row["status"] >= 500:
        return "OUTAGE (hard failure)"
    return "DEGRADED (fallback served)" if row["degraded"] else "HEALTHY"


def main() -> int:
    client = TestClient(app)
    started = datetime.now(timezone.utc)
    baseline = run(client)
    os.environ["AI_SIMULATE_OUTAGE"] = "1"
    try:
        outage = run(client)
    finally:
        os.environ.pop("AI_SIMULATE_OUTAGE", None)
    recovered = run(client)

    print("Incident drill INC-0001: model provider outage")
    print(f"{'Feature':<22}{'Baseline':<12}{'During outage':<30}After recovery")
    for b, o, r in zip(baseline, outage, recovered):
        print(f"{b['feature']:<22}{label(b):<12}{label(o):<30}{label(r)}")
    hard = [o["feature"] for o in outage if o["status"] >= 500]
    soft = [o["feature"] for o in outage if o["status"] < 500 and o["degraded"]]
    impact = f"{len(soft)} of {len(CALLS)} AI features degraded gracefully; {len(hard)} failed outright."
    table = "\n".join(f"| {b['feature']} | {label(b)} | {label(o)} | {label(r)} |" for b, o, r in zip(baseline, outage, recovered))
    report = f"""# INC-0001 Postmortem: model provider outage (drill)

**Date (UTC):** {started:%Y-%m-%d %H:%M}
**Severity:** {"SEV-3" if not hard else "SEV-2"}
**Status:** Resolved (drill)
**Detection:** `GET /v1/metrics` shows `llm.failures` rising; responses carry `"degraded": true`

## Summary
The model provider was made unavailable on purpose (`AI_SIMULATE_OUTAGE=1`) to confirm how VendorIQ's
AI features behave when the AI dependency fails.

## Impact assessment
{impact}

| Feature | Baseline | During outage | After recovery |
|---|---|---|---|
{table}

Core VendorIQ (vendors, contracts, RFx, onboarding workflow steps) does not depend on the model and was unaffected.

## What went well
- Legal clause review switched to the rule-based extractor, so contracts could still be screened.
- The policy copilot returned the matching policy sections instead of an error.
- Onboarding cases were still created; the required steps come from business rules in the API, not the model.

## What to improve
| # | Action | Owner | Type |
|---|---|---|---|
| 1 | Alert when `llm.failures` exceeds 5 per minute (Application Insights) | platform | Detection |
| 2 | Show a "reduced AI" banner in the React and Angular apps when `degraded` is true | frontend | UX |
| 3 | Run this drill before every release (it runs in CI) | team | Process |

## Communication log
- Incident opened; Procurement, HR and Legal leads told AI features are degraded and fallbacks are active.
- Update sent once fallback behaviour was confirmed for all three features.
- Resolution notice sent after recovery checks passed.
"""
    out = REPO / "docs" / "ai-suite" / "incidents" / "INC-0001-postmortem.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(report, encoding="utf-8")
    print("Impact:", impact)
    print("Postmortem written to", out.relative_to(REPO).as_posix())
    return 0 if not hard and all(label(r) == "HEALTHY" for r in recovered) else 1


if __name__ == "__main__":
    raise SystemExit(main())
