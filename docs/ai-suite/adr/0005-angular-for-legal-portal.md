# ADR-0005: Angular for the Legal portal

**Status:** Accepted

## Context
Legal needs a focused tool (clause review and sign-off queue). Some partner teams standardise on Angular.

## Decision
Build a standalone Angular app served at `/legal/` from the same static website, signing in with the same
Entra ID registrations through MSAL, and calling the same Express API.

## Consequences
- Same origin as the React app in Azure: no extra CORS rules; demo mode is shared.
- One more build in CI and one more redirect URI per environment.

<!-- SPDX-License-Identifier: MIT -->
