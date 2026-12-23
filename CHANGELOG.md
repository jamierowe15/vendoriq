# Changelog

All notable changes to VendorIQ. Versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed
- The first AI request no longer fails while the AI service is waking up.
- The website wakes the API, database and AI service as soon as it opens, and says so when loading is slow.
- Pages no longer show "Internal server error" when the database has gone back to sleep since the API last used it.
  Requests now wait for it to wake, and the website retries reads.

## [2.0.0] - 2026-12-09

### Added
- **AI Suite** for Procurement, Legal and HR:
  - Python (FastAPI) AI service with a versioned prompt library, 17 prompt evals with a 90% CI gate,
    personal-data redaction, a prompt-injection screen and fallbacks for every AI feature.
  - **Policy copilot** using retrieval-augmented generation over Procurement, HR, Legal and third-party risk policies, with citations.
  - **Contract clause review** in a new **Angular Legal portal** (`/legal/`), with risk ratings and missing-clause detection.
  - **Vendor onboarding workflow**: rule-based risk tier and required sign-offs, AI brief and vendor questions,
    steps in order by role, separation of duties on final approval, full audit trail.
- New least-privilege Entra ID app roles: `Legal.Reviewer` and `HR.Coordinator`.
- MCP tool `list_onboarding_cases` for the AI agent (8 tools total).
- CI jobs for the AI service (pytest, Bandit, evals, outage drill) and the Angular portal; automatic AI-service deploys.
- Engineering docs: architecture, 5 ADRs, user stories, runbook, risk register, estimates, as-built, postmortem.
- Optional AI Suite access for demo visitors (`DEMO_AI`), only while no paid model key is configured.

### Fixed
- Critical `cross-spawn` advisory in a transitive dependency of the MCP SDK.
- Compliant 12-month liability caps were rated high risk (found by prompt evals).
- Legal portal kept showing the approve buttons after the Legal step was complete.

## [1.0.0] - 2026-11-30

### Added
- Vendors, contracts and risk assessments with search and expiring-contract reports.
- Microsoft Entra ID single sign-on with Admin, Analyst and Viewer roles enforced in the API.
- RFx sourcing with bids ranked 60% price / 40% risk.
- AI agent with OpenAI tool calling through an MCP server.
- Azure deployment (App Service, Azure SQL, Key Vault, Storage static website) with GitHub Actions OIDC deploys.
- Public read-only demo mode, Slack alerts, audit log, demo GIF workflow.

[2.0.0]: https://github.com/jamierowe15/vendoriq/releases/tag/v2.0.0
