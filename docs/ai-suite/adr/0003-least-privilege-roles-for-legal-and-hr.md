# ADR-0003: New least-privilege roles for Legal and HR

**Status:** Accepted

## Context
Legal and HR staff need the AI tools and their onboarding steps, but not vendor, contract or RFx data.

## Decision
Add Entra ID app roles `Legal.Reviewer` and `HR.Coordinator`. They pass `canUseAi` but not `canRead`.
Final approval stays Admin-only and must be a different person from the case creator.

## Consequences
- Tested: a Legal reviewer gets 403 on `/api/vendors` and on the HR step.
- Two more app roles to create and assign in Entra ID (see SETUP.md).

<!-- SPDX-License-Identifier: MIT -->
