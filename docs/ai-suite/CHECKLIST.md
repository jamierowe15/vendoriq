# AI Suite checklist

Run: 2026-12-09 15:05  |  PASS 20  FAIL 0  SKIP 0

| ID | Capability | Result | Evidence |
|---|---|---|---|
| C01 | Python (FastAPI) AI service tests | PASS | 13 passed, 1 warning in 0.40s |
| C02 | Secure-coding scan of Python code (Bandit) | PASS | no medium/high findings |
| C03 | Prompt evals meet the 90% quality gate | PASS | Score: 17/17 = 100% (threshold 90%) |
| C04 | Incident drill: outage simulated, impact assessed, postmortem written | PASS | Impact: 3 of 3 AI features degraded gracefully; 0 failed outright. |
| C05 | Legal: structured LLM clause extraction + risk + missing clauses | PASS | 4 clauses, 3 high risk, missing ['confidentiality', 'governing_law', 'termination'] |
| C06 | Custom copilot with retrieval (RAG) across Procurement, HR, Legal, Risk | PASS | cited ['contingent-workforce-policy.md', 'contract-standards-playbook.md', 'procurement-policy.md', 'third-party-risk-policy.md'] |
| C07 | Guardrails: prompt injection blocked, personal data redacted | PASS | injection -> HTTP 400; redacted ['SIN', 'EMAIL'] |
| C08 | Intelligent workflow: AI brief + vendor questions on rule-based steps | PASS | 3 questions; 'Checklist Staffing (Staffing) is rated High risk and needs sign-off fr...' |
| C09 | Prompt engineering: versioned, owned, changelogged prompt library | PASS | legal.clause_review v2.1.0, policy.copilot v1.2.0, onboarding.brief v1.0.0 |
| C10 | Azure OpenAI / OpenAI / offline provider switch by configuration | PASS | {'azure': 'azure-openai', 'openai': 'openai', 'mock': 'mock'} |
| C11 | Observability: request IDs, usage, latency, cost estimate | PASS | 7 model calls, est. $0.000482 |
| C12 | Service-to-service security: internal key required | PASS | no key -> HTTP 401 |
| C13 | Express API tests: auth, 5 roles, onboarding controls, AI outage | PASS | Tests:       48 passed, 48 total |
| C14 | Dependency audit (no high/critical) in server, client, portal | PASS | {'server': 0, 'client': 0, 'legal-portal': 0} |
| C15 | React app builds (onboarding + policy copilot pages) | PASS | client/dist |
| C16 | Angular Legal portal: unit tests + build | PASS |       Tests  4 passed (4) / build exit 0 |
| C17 | Agent orchestration: new MCP tool for onboarding | PASS | list_onboarding_cases registered |
| C18 | SQL schema for the workflow (local + Azure SQL) | PASS | OnboardingCases, OnboardingSteps |
| C19 | CI/CD: Python + Angular jobs, gates, Azure deploys | PASS | pytest, bandit, run_evals, incident_drill, legal-portal, npm audit, deploy-ai, destination-path legal |
| C20 | User stories (DoR/DoD, break/fix), ADRs, runbook, risk, estimates, as-built, KT | PASS | 11 stories + 3 break/fix, 5 ADRs, 9 docs |

<!-- SPDX-License-Identifier: MIT -->
