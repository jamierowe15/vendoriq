# AI Suite scope and cost estimate

## Scope
| Area | Stories | Points |
|---|---|---|
| Legal clause review + fallback | AI-01, AI-02 | 7 |
| Policy copilot + privacy | AI-03, AI-04 | 8 |
| Onboarding workflow + controls | AI-05, AI-06, AI-08 | 12 |
| Angular Legal portal | AI-07 | 5 |
| Operability + agent tool | AI-09, AI-10 | 3 |
| Break/fix | BF-01, BF-02 | 2 |
| **Total** | | **37** |

At about 10 points per one-week sprint for one associate engineer: about 4 sprints.

## Azure run cost (illustrative, check current pricing)
| Item | Basis |
|---|---|
| AI service App Service | Can share the existing App Service plan (no extra plan cost) |
| Azure OpenAI | Tokens: `/api/ai/status` → `usage.estimated_cost_usd` per measured call x monthly volume |
| Azure SQL | Two small tables; no tier change expected |
| Static website | Angular portal adds a few hundred KB |

<!-- SPDX-License-Identifier: MIT -->
