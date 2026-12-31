# INC-0001 Postmortem: model provider outage (drill)

**Date (UTC):** 2026-12-09 20:04
**Severity:** SEV-3
**Status:** Resolved (drill)
**Detection:** `GET /v1/metrics` shows `llm.failures` rising; responses carry `"degraded": true`

## Summary
The model provider was made unavailable on purpose (`AI_SIMULATE_OUTAGE=1`) to confirm how VendorIQ's
AI features behave when the AI dependency fails.

## Impact assessment
3 of 3 AI features degraded gracefully; 0 failed outright.

| Feature | Baseline | During outage | After recovery |
|---|---|---|---|
| Legal clause review | HEALTHY | DEGRADED (fallback served) | HEALTHY |
| Policy copilot | HEALTHY | DEGRADED (fallback served) | HEALTHY |
| Onboarding brief | HEALTHY | DEGRADED (fallback served) | HEALTHY |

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

<!-- SPDX-License-Identifier: MIT -->
