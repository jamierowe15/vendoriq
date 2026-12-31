## AI Suite: Python AI service, Angular Legal portal, onboarding workflow, policy copilot

### What
- **Python AI service** (`ai-service/`, FastAPI): contract clause review, policy copilot (retrieval with citations), onboarding brief; versioned prompt library, 17 evals with a 90% gate, guardrails, fallbacks, usage and cost metering.
- **Angular Legal portal** (`legal-portal/`, served at `/legal/`): clause review and the Legal sign-off queue, Entra ID sign-in via MSAL.
- **Onboarding workflow** (`/api/onboarding`): rules decide risk tier and required sign-offs (Procurement, Risk, Legal, HR, Approver); steps in order, by role, with separation of duties; audited; Slack alert on approval.
- **React**: Onboarding and Policy copilot pages; Legal/HR users see only the AI Suite.
- **RBAC**: new app roles `Legal.Reviewer` and `HR.Coordinator` (least privilege, no vendor data).
- **Agent**: new MCP tool `list_onboarding_cases`.
- **Break/fix**: BF-01 critical `cross-spawn` advisory (lockfile update); BF-02 liability-cap false positive found by evals.
- **Docs**: `docs/ai-suite/` architecture, 5 ADRs, user stories with DoR/DoD, runbook, risk register, estimates, as-built, setup.

### Tests
44 Jest (was 26) · 13 pytest · 3 Angular · 17/17 evals · Bandit clean · npm audit clean (3 apps) · outage drill: 3 of 3 AI features degrade gracefully.
Full results: `docs/ai-suite/CHECKLIST.md`.

### Deploy notes
Run `database/07-onboarding-azure.sql` on Azure SQL; add the two app roles and the `/legal/` redirect URI; optional AI service App Service steps in `docs/ai-suite/SETUP.md` (`AI_DEPLOY_ENABLED`).

<!-- SPDX-License-Identifier: MIT -->
