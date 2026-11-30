# VendorIQ — AI-assisted third-party risk & contract management

Secure full-stack app for procurement teams: Microsoft Entra ID single sign-on with role-based access,
a REST API on SQL Server / Azure SQL, sourcing (RFx) bid comparison, and an AI agent that answers
questions by calling tools through an MCP server, always with the signed-in user's own permissions.

> **Live demo:** https://stvendoriqjr3311.z9.web.core.windows.net (click "Try the demo", no account needed)

[![VendorIQ demo](docs/demo.gif)](https://stvendoriqjr3311.z9.web.core.windows.net)

[![CI/CD](https://github.com/jamierowe15/vendoriq/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/jamierowe15/vendoriq/actions/workflows/ci-cd.yml)
![Tests](https://img.shields.io/badge/tests-26%20passing-brightgreen)
![Node.js](https://img.shields.io/badge/node-22-339933?logo=nodedotjs&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

## Architecture

```mermaid
flowchart LR
    U[User] -->|Sign in: OAuth 2.0 + PKCE| E[Microsoft Entra ID]
    U --> R[React SPA<br/>Azure Storage static website]
    R -->|Bearer access token| A[Express API<br/>App Service]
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
- AI assistant: LLM tool calling through a Model Context Protocol (MCP) server with 7 tools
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

26 Jest/Supertest tests cover authentication (401), authorization for all three roles (403),
validation (400), RFx scoring, demo mode and error handling. They use a fake token checker and a
mocked database, so they run in CI with no Entra ID or SQL Server. Every push runs the tests,
`npm audit` and a frontend build; deploys to Azure run only when the tests pass.

## Run locally

Requirements: Node.js 22, SQL Server Express, SSMS.

1. In SSMS run `database/01-login.sql`, `02-schema.sql` and `03-seed.sql`.
2. `cd server && cp .env.example .env` and fill in the values, then `npm install && npm run dev`.
3. `cd client && cp .env.example .env.local` and fill in the values, then `npm install && npm run dev`.
4. Open http://localhost:5173.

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
  routes/        vendors, contracts, rfx, agent
  mcp/server.js  MCP tool server used by the AI agent
server/tests/    Jest + Supertest security tests
client/src/      React (Vite) app with MSAL sign-in
.github/workflows/ci-cd.yml
```

## Tech stack

React, Vite, Node.js, Express, SQL Server / Azure SQL, Microsoft Entra ID (MSAL), Azure App Service,
Azure Storage static website, Key Vault, Application Insights, Model Context Protocol, OpenAI / Azure OpenAI,
Jest, Supertest, GitHub Actions.

## License

[MIT](LICENSE) © 2026 Jamie Rowe
