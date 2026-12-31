# ADR-0001: Python AI service behind the Express API

**Status:** Accepted

## Context
The AI Suite needs Python's AI ecosystem, but VendorIQ's security model (Entra ID, roles, audit) lives in Express.

## Decision
Add a separate FastAPI service. Only Express calls it, with a shared internal key and the user's email.
Express keeps all sign-in checks, role checks, business rules and database access.

## Consequences
- One security boundary, as before; the AI service cannot be used to bypass roles.
- Two runtimes to operate (Node and Python). Mitigated by one setup script and CI jobs for both.
- Risk: the internal key could leak. Mitigation: Key Vault in Azure, App Service access restrictions, rotation steps in the runbook.

<!-- SPDX-License-Identifier: MIT -->
