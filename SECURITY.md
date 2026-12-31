# Security policy

VendorIQ is a portfolio project, but security issues are taken seriously.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private reporting instead:
**Security** tab → **Report a vulnerability**. You'll get a reply within 5 business days.

## What is in place

- Microsoft Entra ID sign-in; JWT signature, issuer, audience, expiry and scope checked on every request
- Role-based access enforced in the API for all five roles, covered by automated tests
- Parameterized SQL only; zod and pydantic input validation; rate limiting; helmet security headers
- Secrets in Azure Key Vault via managed identity; GitHub deploys use OIDC (no stored passwords)
- The internal AI service accepts only calls carrying the API's key, and only from the API's IP addresses
- Personal data is redacted before any model call; prompt-injection attempts are blocked
- Bandit and `npm audit` run on every push; Dependabot keeps dependencies current

## Supported versions

Only the latest release on `main` receives fixes.

<!-- SPDX-License-Identifier: MIT -->
