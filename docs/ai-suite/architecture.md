# AI Suite architecture

```mermaid
flowchart LR
    U[Procurement / Legal / HR staff] -->|Entra ID sign-in| R[React app<br/>vendors, RFx, onboarding, copilot]
    U -->|Entra ID sign-in| L[Angular Legal portal<br/>/legal/]
    R -->|Bearer token| A[Express API<br/>JWT + RBAC + audit]
    L -->|Bearer token| A
    A --> S[(SQL Server / Azure SQL<br/>+ OnboardingCases, OnboardingSteps)]
    A -->|internal key + user email| P[Python AI service<br/>FastAPI]
    P --> M[Azure OpenAI / OpenAI<br/>or offline mock]
    P --> D[Policy documents<br/>Procurement, HR, Legal, Risk]
    A --> AG[MCP agent<br/>+ list_onboarding_cases tool]
```

## Responsibilities
| Layer | Owns | Never does |
|---|---|---|
| Express API | Sign-in check, roles, business rules (onboarding steps, risk tier, separation of duties), SQL, audit log | Call a model directly for the AI Suite |
| Python AI service | Prompts, model calls, retrieval, guardrails, fallbacks, usage metering | Touch the database or make approval decisions |
| React app | Procurement screens, onboarding workflow, policy copilot | Enforce rules (UI hides buttons only) |
| Angular portal | Legal clause review and Legal sign-off queue | Enforce rules |

## Request flow: Legal clause review
1. Angular posts the contract to `POST /api/ai/clause-review` with the user's Entra ID token.
2. Express validates the token and requires `Legal.Reviewer`, Admin, Analyst or Viewer; validates the body (zod).
3. Express forwards to `POST /v1/legal/clause-review` with the shared internal key and the user's email.
4. The AI service screens for prompt injection, redacts personal data, renders the versioned prompt, calls the model.
5. If the model fails or returns bad JSON, the rule-based extractor answers instead (`degraded: true`).
6. Express writes `AI_CLAUSE_REVIEW` to the audit log and returns the result.

## Request flow: vendor onboarding
1. An Analyst or Admin opens a case. Express computes the risk tier and the required steps from rules.
2. Express asks the AI service for a brief and vendor questions. If it is down, the case is still created.
3. Each step is completed in order by its team's role: Procurement, Risk, Legal (`Legal.Reviewer`), HR (`HR.Coordinator`), then a final Admin approval by someone other than the case creator.
4. Every step is audited; approval posts a Slack alert.

## Non-functional design
| Concern | Approach |
|---|---|
| Security | Entra ID + RBAC at the API; internal key between services; injection screen; PII redaction; Bandit and npm audit in CI |
| Resilience | Fallback for every AI feature; core VendorIQ never depends on the model; drill INC-0001 |
| Observability | Request IDs and JSON logs in the AI service; `/api/ai/status` shows provider, prompt versions, usage and cost |
| Cost | Per-prompt token and cost estimate; rate limit 20/min on `/api/ai`; demo visitors blocked unless `DEMO_AGENT=true` |
| Quality | 48 Jest + 13 pytest + 4 Angular tests; 17 prompt evals with a 90% gate; CI on every push |

<!-- SPDX-License-Identifier: MIT -->
