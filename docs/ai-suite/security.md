# AI Suite secure-coding notes

| Weakness | Control |
|---|---|
| Broken access control | Entra ID JWT + role checks at Express for every AI and onboarding route; Legal/HR cannot read vendor data |
| Service-to-service trust | Shared internal key compared in constant time (`hmac.compare_digest`); AI service has no database access |
| Injection (SQL) | Parameterized queries only (`.input()`), transactions for multi-row writes |
| Prompt injection | Keyword screen; contract text marked as data; rules not decided by the model |
| Sensitive data exposure | PII redaction before model calls; output check; secrets in `.env`/Key Vault only |
| Security misconfiguration | Model endpoint must be https; App Service access restrictions documented |
| Vulnerable components | npm audit (server, client, portal) and Bandit in CI; Dependabot |
| Excessive input / cost | Size limits (zod + pydantic), rate limits, demo mode blocked |

<!-- SPDX-License-Identifier: MIT -->
