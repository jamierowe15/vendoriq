# VendorIQ — AI-assisted third-party risk & contract management

Secure full-stack app for Procurement, Legal and HR teams: Microsoft Entra ID single sign-on with role-based
access, a REST API on SQL Server / Azure SQL, sourcing (RFx) bid comparison, an AI agent that calls tools through
an MCP server, and an **AI Suite**: contract clause review, a policy copilot and an intelligent vendor-onboarding
workflow, powered by a Python AI service. Every AI call runs with the signed-in user's own permissions.

> **Live demo:** https://stvendoriqjr3311.z9.web.core.windows.net (click "Try the demo", no account needed)

[![VendorIQ demo](docs/demo.gif)](https://stvendoriqjr3311.z9.web.core.windows.net)

[![CI/CD](https://github.com/jamierowe15/vendoriq/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/jamierowe15/vendoriq/actions/workflows/ci-cd.yml)
![Tests](https://img.shields.io/badge/tests-60%20passing-brightgreen)
![Evals](https://img.shields.io/badge/prompt%20evals-17%2F17-brightgreen)
![Python](https://img.shields.io/badge/python-FastAPI-3776AB?logo=python&logoColor=white)
![Angular](https://img.shields.io/badge/angular-22-DD0031?logo=angular&logoColor=white)
![Node.js](https://img.shields.io/badge/node-22-339933?logo=nodedotjs&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

## Architecture

```mermaid
flowchart LR
    U[User] -->|Sign in: OAuth 2.0 + PKCE| E[Microsoft Entra ID]
    U --> R[React SPA<br/>Azure Storage static website]
    U --> LP[Angular Legal portal<br/>/legal/]
    R -->|Bearer access token| A[Express API<br/>App Service]
    LP -->|Bearer access token| A
    A -->|internal key| PY[Python AI service<br/>FastAPI]
    PY --> LLM[Azure OpenAI]
    A -->|JWT check + RBAC| A
    A --> S[(Azure SQL)]
    A --> AG[AI agent]
    AG -->|MCP, user's token| M[MCP tool server]
    M -->|REST + same RBAC| A
    A -.-> K[Key Vault<br/>Managed Identity]
    A -.-> I[Application Insights]
    A -.-> SL[Slack webhook]
```

The API is the security boundary: every path, including the agent's tool calls, passes JWT
validation and role checks before reaching SQL.

## Features

- Vendors, contracts and risk assessments, with search and contracts-expiring reports
- Microsoft Entra ID SSO with three app roles:

  | Role | Read | Create / edit / flag vendors | Offboard vendors, award RFx |
  | --- | :---: | :---: | :---: |
  | `Procurement.Viewer` | ✅ | ❌ | ❌ |
  | `Procurement.Analyst` | ✅ | ✅ | ❌ |
  | `Procurement.Admin` | ✅ | ✅ | ✅ |

- RFx (sourcing) module: bids ranked by a transparent 60% price / 40% risk score
- AI assistant: LLM tool calling through a Model Context Protocol (MCP) server with 8 tools

### AI Suite (Procurement, Legal, HR)

| Feature | For | How it works |
| --- | --- | --- |
| Contract clause review | Legal | Angular portal → structured LLM extraction of 8 clause types, risk rated against the contract playbook, missing standard clauses listed; rule-based fallback if the model is down |
| Policy copilot | Everyone | Retrieval-augmented answers from Procurement, HR, Legal and risk policies, with citations; personal data redacted first |
| Vendor onboarding workflow | Procurement, Risk, Legal, HR | Rules pick the required sign-offs and risk tier; the AI writes a brief and vendor questions; steps run in order by role, with separation of duties on final approval |
| Prompt engineering discipline | Engineering | Versioned prompt library with owners and changelogs; 17-case eval suite with a 90% CI gate |
| Operability | Support | Usage, cost and prompt versions at `/api/ai/status`; outage drill and postmortem in CI |

Two new least-privilege app roles: `Legal.Reviewer` and `HR.Coordinator` (AI tools and their own workflow steps,
no vendor data). Details: [docs/ai-suite](docs/ai-suite/architecture.md) · setup: [SETUP.md](docs/ai-suite/SETUP.md)
- Slack alerts when a vendor is flagged or an RFx is awarded; full audit log
- Optional read-only public demo mode

## Security decisions

- JWT validated on every request: signature (Entra JWKS), issuer, audience, expiry and scope
- RBAC enforced in the API, not just hidden in the UI
- Parameterized SQL only; zod input validation; rate limiting; helmet security headers
- Soft deletes and an audit trail of every write
- Least-privilege database user (read/write data, no schema changes)
- Secrets in Key Vault via Managed Identity; GitHub deploys with OIDC (no stored passwords)
- The AI agent forwards the user's token, so it can never exceed the user's access; write tools
  are hidden from users who can't use them; tool output is treated as data, not instructions

## Testing & CI/CD

44 Jest/Supertest tests cover authentication (401), authorization for all five roles (403),
validation (400), RFx scoring, demo mode, error handling, the onboarding workflow controls and AI-service
outages. The Python AI service has 13 pytest tests, a Bandit scan, 17 prompt evals and an outage drill; the
Angular portal has unit tests. They use a fake token checker and a
mocked database, so they run in CI with no Entra ID or SQL Server. Every push runs all of these,
`npm audit` and both frontend builds; deploys to Azure run only when the tests pass.

## Run locally

Requirements: Node.js 22, SQL Server Express, SSMS (AI Suite also: Python 3.10+).

1. In SSMS run `database/01-login.sql`, `02-schema.sql` and `03-seed.sql`.
2. `cd server && cp .env.example .env` and fill in the values, then `npm install && npm run dev`.
3. `cd client && cp .env.example .env.local` and fill in the values, then `npm install && npm run dev`.
4. Open http://localhost:5173.
5. AI Suite: run `database/06-onboarding.sql`, then `scripts\ai-suite\RUN_AI_SUITE.bat` (sets up and checks
   everything, then starts the AI service and the Legal portal at http://localhost:4200/legal/).

## Deploy to Azure

The full build, from an empty Azure subscription to the live site (Entra ID app registrations,
Azure SQL, App Service, Key Vault, Storage static website and the GitHub OIDC connection), is in
[docs/COMMANDS.md](docs/COMMANDS.md). After setup, every push to `main` that passes the tests
deploys automatically.

## Project structure

```
database/        SQL scripts (local and Azure)
server/src/
  app.js         Express app: security middleware and routes
  middleware/    auth.js (JWT + roles), validate.js (zod, ids)
  routes/        vendors, contracts, rfx, agent, ai, onboarding
  onboardingRules.js  workflow business rules (controls in code)
  mcp/server.js  MCP tool server used by the AI agent
server/tests/    Jest + Supertest security and workflow tests
client/src/      React (Vite) app with MSAL sign-in
ai-service/      Python FastAPI AI service: prompts, evals, RAG, guardrails, drill
legal-portal/    Angular Legal portal with MSAL sign-in
docs/ai-suite/   architecture, ADRs, user stories, runbook, risk register, estimates, as-built
scripts/ai-suite/  one-click setup + checklist
.github/workflows/ci-cd.yml
```

## Tech stack

React, Vite, Angular, Node.js, Express, Python, FastAPI, SQL Server / Azure SQL, Microsoft Entra ID (MSAL), Azure App Service,
Azure Storage static website, Key Vault, Application Insights, Model Context Protocol, OpenAI / Azure OpenAI,
retrieval-augmented generation, Jest, Supertest, pytest, Vitest, Bandit, GitHub Actions.

## License

[MIT](LICENSE) © 2026 Jamie Rowe
