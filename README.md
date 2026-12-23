<p align="center">
  <img src="docs/images/banner.svg" alt="VendorIQ: AI-assisted third-party risk, contracts and onboarding for Procurement, Legal and HR teams" width="100%">
</p>

<p align="center">
  <a href="https://stvendoriqjr3311.z9.web.core.windows.net"><b>Live demo</b></a> ·
  <a href="#-try-it-in-30-seconds">Try it in 30 seconds</a> ·
  <a href="#-architecture">Architecture</a> ·
  <a href="#-engineering-highlights">Engineering highlights</a> ·
  <a href="#-run-it-locally">Run it locally</a>
</p>

<p align="center">
  <a href="https://github.com/jamierowe15/vendoriq/actions/workflows/ci-cd.yml"><img src="https://github.com/jamierowe15/vendoriq/actions/workflows/ci-cd.yml/badge.svg" alt="CI/CD"></a>
  <a href="https://github.com/jamierowe15/vendoriq/actions/workflows/ci-cd.yml"><img src="https://img.shields.io/badge/tests-65%20passing-brightgreen" alt="65 tests passing"></a>
  <a href="ai-service/evals"><img src="https://img.shields.io/badge/prompt%20evals-17%2F17-brightgreen" alt="17 of 17 prompt evals"></a>
  <a href=".github/workflows/ci-cd.yml"><img src="https://img.shields.io/badge/npm%20audit-0%20high-brightgreen" alt="npm audit clean"></a>
  <a href="https://stvendoriqjr3311.z9.web.core.windows.net"><img src="https://img.shields.io/badge/live-Azure-0078D4?logo=microsoftazure&logoColor=white" alt="Live on Azure"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
</p>

**VendorIQ** is a secure, full-stack platform that helps Procurement, Legal and HR teams bring on and manage
third-party vendors. It combines classic enterprise software (SSO, role-based access, audited workflows, SQL)
with practical AI: an agent that uses tools, a policy copilot that cites its sources, and contract review that
flags risky clauses. Every AI call runs with the signed-in user's own permissions.

<p align="center">
  <a href="https://stvendoriqjr3311.z9.web.core.windows.net"><img src="docs/demo.gif" alt="VendorIQ demo: vendors, RFx, onboarding workflow, policy copilot and Legal clause review" width="90%"></a>
</p>

## 🚀 Try it in 30 seconds

1. Open the **[live site](https://stvendoriqjr3311.z9.web.core.windows.net)** and click **Try the demo**. No account needed.
2. Click **Onboarding**, then **Fabrikam Staffing**, to see one vendor move through Procurement, Risk, Legal, HR and final approval.
3. Click **Policy copilot** and ask *"When must a contract worker complete a background check?"*. You'll get an answer with its source.
4. Click **Legal review**, then **Review contract**, to see each clause rated against the contract playbook.

> Demo visitors get a read-only **Viewer** role. The app sleeps when idle, so the first page can take a minute or two to load.

## ✨ What it does

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/images/onboarding.png" alt="Vendor onboarding workflow">
      <h4>Vendor onboarding workflow</h4>
      Business rules decide the risk tier and which teams must sign off. The AI writes a brief and
      due-diligence questions. Each step can only be done in order, by the right role. The person who
      opened a case can't give it final approval.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/policy-copilot.png" alt="Policy copilot answering with sources">
      <h4>Policy copilot</h4>
      Answers come only from Procurement, HR, Legal and third-party risk policies, using retrieval-augmented
      generation, and every answer cites its sources. Personal data is removed before any model call, and
      prompt-injection attempts are blocked.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/legal-clause-review.png" alt="Angular Legal portal reviewing a contract">
      <h4>Legal clause review (Angular)</h4>
      Pulls eight clause types out of a contract as structured JSON, rates each one against the contract
      playbook, and lists missing standard clauses. If the model is down, a rule-based fallback keeps the
      review running.
    </td>
  </tr>
</table>

**Also included:** vendors, contracts and risk assessments · contracts-expiring reports ·
**RFx sourcing**, with bids ranked by a transparent 60% price / 40% risk score · an **AI agent** that calls
**8 tools** through a **Model Context Protocol (MCP)** server · Slack alerts · a full audit log ·
a public read-only demo mode.

### Who can do what

Five Microsoft Entra ID app roles, enforced by the API, not just hidden in the UI:

| Capability | Viewer | Analyst | Admin | Legal Reviewer | HR Coordinator |
| --- | :---: | :---: | :---: | :---: | :---: |
| Read vendors, contracts, RFx | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create / edit / flag vendors, open onboarding cases | ❌ | ✅ | ✅ | ❌ | ❌ |
| Offboard vendors, award RFx, final onboarding approval | ❌ | ❌ | ✅ | ❌ | ❌ |
| Policy copilot, clause review, view onboarding | ✅ | ✅ | ✅ | ✅ | ✅ |
| Complete the Legal / HR onboarding step | ❌ | ❌ | ✅ | Legal | HR |

## 🧭 Architecture

```mermaid
flowchart LR
    U[User] -->|OAuth 2.0 + PKCE| E[Microsoft Entra ID]
    U --> R[React SPA]
    U --> LP[Angular Legal portal]
    R -->|Bearer token| A[Express API<br/>JWT + RBAC + audit]
    LP -->|Bearer token| A
    A --> S[(Azure SQL)]
    A -->|internal key| PY[Python AI service<br/>FastAPI]
    PY --> LLM[Azure OpenAI / OpenAI<br/>or offline model]
    PY --> D[Policy documents]
    A --> AG[AI agent]
    AG -->|MCP, user's token| M[MCP tool server]
    M -->|REST, same RBAC| A
    A -.-> K[Key Vault]
    A -.-> I[Application Insights]
```

**One security boundary.** Every request, including the agent's tool calls and every AI Suite call, passes the
Express API's token validation and role checks first. The Python AI service never touches the database and
only accepts calls that carry the API's internal key. Business rules such as approval steps, risk tiers and
separation of duties live in tested code, not in prompts.

## 🛡️ Engineering highlights

**Security**
- JWT validated on every request: signature (Entra ID keys), issuer, audience, expiry and scope
- Parameterized SQL only · zod and pydantic input validation · rate limits · helmet security headers
- Least-privilege database user · secrets in Key Vault via managed identity · GitHub deploys with OIDC (no stored passwords)
- AI guardrails: personal-data redaction, a prompt-injection screen, and tool output treated as data, not instructions

**Quality, at a glance**

| | |
| --- | --- |
| Automated tests | **65**: 48 Jest/Supertest (API, 5 roles, workflow controls), 13 pytest (AI service), 4 Vitest (Angular) |
| Prompt evals | **17/17**, with a 90% gate in CI; versioned prompts with owners and changelogs |
| Security scans | Bandit (Python) and `npm audit` (3 apps) on every push; Dependabot for npm, pip and Actions |
| Resilience | Outage drill runs in CI: all 3 AI features degrade gracefully, with a postmortem written automatically |
| Delivery | Branch → pull request → green CI → merge; automatic deploys to Azure App Service and Storage |

**Lessons the tests caught** (documented as break/fix items in [`docs/ai-suite/user-stories.md`](docs/ai-suite/user-stories.md)):
- The prompt evals caught a business-rule bug: compliant 12-month liability caps were being flagged as high risk.
- `npm audit` caught a critical advisory in a transitive dependency of the MCP SDK before it reached production.

## 🧰 Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Angular 22 (standalone, zoneless), MSAL |
| Backend | Node.js 22, Express, Python 3.12, FastAPI, Pydantic, zod |
| AI | OpenAI / Azure OpenAI tool calling, Model Context Protocol, retrieval-augmented generation, prompt evals |
| Data | SQL Server / Azure SQL (serverless) |
| Identity & security | Microsoft Entra ID (OAuth 2.0 + PKCE, app roles), Key Vault, managed identity |
| Cloud & DevOps | Azure App Service, Azure Storage static website, Application Insights, GitHub Actions (OIDC) |
| Testing | Jest, Supertest, pytest, Vitest, Bandit, npm audit |

## 💻 Run it locally

Requirements: Node.js 22, Python 3.10+, SQL Server Express and SSMS.

1. In SSMS, run `database/01-login.sql`, `02-schema.sql`, `03-seed.sql` and `06-onboarding.sql`.
2. `cd server && cp .env.example .env`, fill in the values, then `npm install && npm run dev`.
3. `cd client && cp .env.example .env.local`, fill in the values, then `npm install && npm run dev`.
4. Run `scripts\ai-suite\RUN_AI_SUITE.bat`. It sets up the AI service, runs every check, and starts the AI service and the Legal portal.
5. Open http://localhost:5173 (main app) and http://localhost:4200/legal/ (Legal portal).

<details>
<summary><b>Deploy to Azure</b></summary>

The full build, from an empty subscription to the live site (Entra ID app registrations, Azure SQL, App Service,
Key Vault, Storage static website, the GitHub OIDC connection), is in [docs/COMMANDS.md](docs/COMMANDS.md).
The AI Suite additions are in [docs/ai-suite/SETUP.md](docs/ai-suite/SETUP.md). After setup, every push to
`main` that passes the tests deploys automatically.
</details>

<details>
<summary><b>Project structure</b></summary>

```
database/          SQL scripts (local and Azure)
server/src/
  app.js           Express app: security middleware and routes
  middleware/      auth.js (JWT + 5 roles), validate.js (zod, ids)
  routes/          vendors, contracts, rfx, agent, ai, onboarding
  onboardingRules.js   workflow business rules (controls in code)
  mcp/server.js    MCP tool server used by the AI agent
server/tests/      Jest + Supertest security and workflow tests
client/src/        React (Vite) app with MSAL sign-in
legal-portal/      Angular Legal portal with MSAL sign-in
ai-service/        Python FastAPI service: prompts, evals, retrieval, guardrails, outage drill
docs/              setup commands, AI Suite docs, ADRs, screenshots
scripts/           demo recorder, AI Suite setup and checklist
.github/           CI/CD, demo-GIF workflow, Dependabot, templates
```
</details>

<details>
<summary><b>Documentation</b></summary>

| Document | What's in it |
| --- | --- |
| [Architecture](docs/ai-suite/architecture.md) | Components, request flows, non-functional design |
| [Decision records](docs/ai-suite/adr/) | 5 ADRs: why a separate AI service, rules in code, least-privilege roles, eval gate, Angular |
| [User stories](docs/ai-suite/user-stories.md) | Acceptance criteria, Definitions of Ready and Done, break/fix items |
| [Runbook](docs/ai-suite/runbook.md) | Health checks and 4 incident playbooks |
| [Incident postmortem](docs/ai-suite/incidents/INC-0001-postmortem.md) | Model-provider outage drill with impact table |
| [Risk register](docs/ai-suite/risk-register.md) | Technical risks, mitigations, lessons learned |
| [Estimates](docs/ai-suite/estimates.md) · [As-built](docs/ai-suite/as-built.md) | Scope and run cost; configuration management |
| [Changelog](CHANGELOG.md) · [Security policy](SECURITY.md) | Release history; how to report a vulnerability |
</details>

## 🗺️ Roadmap

- [ ] Real Azure OpenAI model in production, with evals re-run against it before each release
- [ ] "Reduced AI" banner in both apps whenever a response comes back in fallback mode
- [ ] Alert in Application Insights when AI failures spike
- [ ] Vendor self-service portal for uploading due-diligence documents

## 📄 License

[MIT](LICENSE) © 2026 Jamie Rowe
