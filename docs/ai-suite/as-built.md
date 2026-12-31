# AI Suite as-built record

| Item | Value |
|---|---|
| Branch | `feature/ai-suite` → pull request into `main` |
| New components | `ai-service/` (Python 3.10+, FastAPI), `legal-portal/` (Angular 22, MSAL), `server/src/routes/ai.js`, `server/src/routes/onboarding.js` |
| Database | `database/06-onboarding.sql` (local), `database/07-onboarding-azure.sql` (Azure SQL) |
| Entra ID | New app roles `Legal.Reviewer`, `HR.Coordinator`; SPA redirect URIs `/legal/` |
| Config (API) | `AI_SERVICE_URL`, `AI_SERVICE_KEY` |
| Config (AI service) | `AI_SERVICE_KEY`, `AI_PROVIDER`; LLM settings read from `server/.env` locally or App Service settings |
| Config (portal) | `legal-portal/public/config.json` (created by the setup script or CI, never committed) |
| Ports (local) | API 4000, React 5173, Angular 4200, AI service 8001 |
| Prompts | `legal.clause_review` 2.1.0, `policy.copilot` 1.2.0, `onboarding.brief` 1.0.0 |
| Tests | 48 Jest, 13 pytest, 4 Angular, 17 evals |

## Configuration management
- Changes go through a branch and pull request; CI must be green before merge; `main` is protected.
- Prompt edits bump the prompt's version and add a changelog line.
- Schema changes are new numbered SQL scripts; scripts already run are never edited.
- This record is updated with every release tag.

<!-- SPDX-License-Identifier: MIT -->
