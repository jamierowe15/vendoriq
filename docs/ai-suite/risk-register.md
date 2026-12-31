# AI Suite technical risk register

| ID | Risk | Likelihood | Impact | Mitigation | Status |
|---|---|---|---|---|---|
| R-01 | Model output used to skip an approval | Low | High | Steps, order and roles enforced in code (ADR-0002); tests | Mitigated |
| R-02 | Prompt injection in a contract or question | Medium | Medium | Injection screen; contract text treated as data in the prompt; rules not changeable by the model | Partly mitigated |
| R-03 | Personal data sent to the model | Medium | High | Redaction before every call; output check | Mitigated |
| R-04 | AI service reachable from the internet | Medium | High | Internal key; App Service access restriction to the API's outbound IPs (SETUP.md) | Mitigated when restriction applied |
| R-05 | Provider outage | Medium | Medium | Fallbacks; drill in CI | Mitigated |
| R-06 | Cost growth | Medium | Medium | Rate limits; demo blocked; usage and cost in `/api/ai/status`; Azure budget alert | Monitoring |
| R-07 | Vulnerable dependencies | Medium | High | npm audit (3 apps) and Bandit in CI; Dependabot | Mitigated |
| R-08 | Wrong legal reading of a clause | Medium | High | Decision support only, disclaimer, high risk routes to counsel | Accepted with controls |

## Escalation
Any change to approval rules, roles or separation of duties is reviewed by the practice lead before merge.

## Lessons learned
- Evals catch business-logic defects, not just prompt wording (BF-02).
- Dependency advisories can break a green pipeline overnight; audit on every push and keep Dependabot on (BF-01).
- Design the fallback before the feature; the drill then just proves it.

<!-- SPDX-License-Identifier: MIT -->
