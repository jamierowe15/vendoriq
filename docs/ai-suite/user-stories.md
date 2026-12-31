# AI Suite user stories

**Definition of Ready:** user, goal and acceptance criteria written; estimate agreed; dependencies (roles, tables) known.
**Definition of Done:** pull request reviewed; Jest, pytest and Angular tests pass in CI; Bandit and npm audit clean;
evals at or above 90%; docs and as-built updated; demoed to the product owner.

| ID | Story | Acceptance criteria | Est. | Status |
|---|---|---|---|---|
| AI-01 | As a Legal reviewer, I want contract clauses flagged with a risk rating so I can focus on what matters. | 8 clause types; risk follows the playbook; missing standard clauses listed; disclaimer shown. | 5 | Done |
| AI-02 | As Legal, I want clause review to keep working if the AI provider fails. | With the model down, results come from rules and show `degraded: true`. | 2 | Done |
| AI-03 | As any staff member, I want policy answers with sources. | Answers only from policy files with citations; unknown questions say "could not find". | 5 | Done |
| AI-04 | As Privacy, I want personal data removed before it reaches the model. | SIN, email, phone, card numbers redacted; the response lists what was removed. | 3 | Done |
| AI-05 | As Procurement, I want an onboarding case to route to the right teams automatically. | Legal step for value 25K+, personal data or outside Canada; HR step for staffing vendors; risk tier computed. | 5 | Done |
| AI-06 | As an auditor, I want onboarding sign-offs in order, by the right role, with separation of duties. | Out-of-order → 409; wrong team → 403; creator cannot give final approval; every step audited. | 5 | Done |
| AI-07 | As Legal, I want a portal with my clause review and my sign-off queue. | Angular app at `/legal/`, Entra ID sign-in, queue shows only cases waiting on Legal. | 5 | Done |
| AI-08 | As HR, I want to complete contingent-worker setup steps. | `HR.Coordinator` can complete the HR step only. | 2 | Done |
| AI-09 | As a support engineer, I want to see AI provider, prompt versions, usage and cost. | `GET /api/ai/status` returns all four. | 2 | Done |
| AI-10 | As the agent user, I want to ask which onboarding cases are waiting on whom. | New MCP tool `list_onboarding_cases`. | 1 | Done |
| AI-11 | As a recruiter visiting the demo, I want to try the AI features without an account. | With `DEMO_AI=true` and no paid model key, demo visitors can use the copilot and clause review; it switches off automatically when a key is added. | 2 | Done |
| BF-01 | Break/fix: CI audit fails on a new critical advisory in `cross-spawn` (via the MCP SDK). | `npm audit --omit=dev --audit-level=high` passes; all tests still pass. | 1 | Done |
| BF-02 | Break/fix: compliant 12-month liability caps flagged as high risk (found by evals). | Caps of 12+ months rated low; test and eval added. | 1 | Done |
| BF-03 | Break/fix: Legal portal kept showing Approve/Reject after the Legal step was done. | Buttons only show while the next pending step belongs to Legal; unit test added. | 1 | Done |

<!-- SPDX-License-Identifier: MIT -->
