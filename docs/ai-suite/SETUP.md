# AI Suite setup

`scripts\ai-suite\RUN_AI_SUITE.bat` does steps 1, 2 and 6 for you. Steps 3 to 5 are one-time portal/SSMS work.

## 1. Tools
Python 3.10+ (tick "Add to PATH"), Node.js 22, Git. GitHub CLI is optional (used to open the pull request).

## 2. Configuration (automatic)
The setup script:
- generates one random `AI_SERVICE_KEY` and writes it to `server/.env` and `ai-service/.env`
- adds `AI_SERVICE_URL=http://127.0.0.1:8001` to `server/.env`
- writes `legal-portal/public/config.json` from your `client/.env.local` (tenant, SPA and API client IDs)

The AI service reads your existing LLM settings (`OPENAI_API_KEY` or `AZURE_OPENAI_*` and `LLM_MODEL`) from
`server/.env`. With no key it uses the offline mock model.

## 3. Database `[SSMS]`
- Local (`localhost\SQLEXPRESS`): open and run `database/06-onboarding.sql`.
- Azure SQL (VendorIQ database selected): run `database/07-onboarding-azure.sql`.

## 4. Entra ID `[Portal]` (portal.azure.com → Microsoft Entra ID → App registrations)
1. **VendorIQ API** → App roles → Create app role, twice (member types: Users/Groups; enabled):
   - Display name `Legal Reviewer`, value `Legal.Reviewer`, description "Contract clause review and Legal onboarding steps"
   - Display name `HR Coordinator`, value `HR.Coordinator`, description "Contingent-worker onboarding steps"
2. **VendorIQ SPA** → Authentication → Single-page application → add redirect URIs:
   - `http://localhost:4200/legal/`
   - `https://<your static website host>/legal/`
3. Enterprise applications → **VendorIQ API** → Users and groups → assign `Legal.Reviewer` to one test user and
   `HR.Coordinator` to another (create them under Users if needed). Sign out and in again so the token has the new role.

## 5. Try every role locally
Four windows (the setup script can open them for you): AI service (8001), API (4000), React (5173), Angular (4200).

| Sign in as | Try |
|---|---|
| Admin (you) | Onboarding → open a case for a staffing vendor that handles personal data; see Legal and HR steps added |
| Analyst | Complete Procurement intake and Risk assessment |
| Legal reviewer | http://localhost:4200/legal/ → Legal queue → approve; Clause review → paste a contract. Vendors tab is hidden and `/api/vendors` returns 403 |
| HR coordinator | Onboarding → complete the HR step |
| Admin | Final approval is refused (you opened the case). A second Admin approves |
| Any | Policy copilot: "When must a contract worker complete a background check?" |
| Admin | Assistant: "Which onboarding cases are waiting on Legal?" (new MCP tool) |
| SSMS | `SELECT TOP 20 * FROM AuditLog ORDER BY LogId DESC;` shows every AI call and step |

## 6. Azure deployment (optional, uses your existing resources) `[Git Bash]`
Run your PART 9.1 session-variable block first, then:

```bash
AI_APP=vendoriq-ai-$UNIQUE
AI_KEY=$(openssl rand -hex 32)

# Python web app on the existing App Service plan
az webapp create -g $RG -p $PLAN -n $AI_APP --runtime "PYTHON:3.12"
az webapp config set -g $RG -n $AI_APP --startup-file "python -m uvicorn app.main:app --host 0.0.0.0 --port 8000"
az webapp config appsettings set -g $RG -n $AI_APP --settings \
  SCM_DO_BUILD_DURING_DEPLOYMENT=true AI_SERVICE_KEY=$AI_KEY \
  AZURE_OPENAI_ENDPOINT=<endpoint> AZURE_OPENAI_API_KEY=<key> AZURE_OPENAI_API_VERSION=2024-10-21 LLM_MODEL=<deployment>

# Point the API at it (same key)
az webapp config appsettings set -g $RG -n $API_APP --settings \
  AI_SERVICE_URL=https://$AI_APP.azurewebsites.net AI_SERVICE_KEY=$AI_KEY

# Only the API may call the AI service
for ip in $(az webapp show -g $RG -n $API_APP --query outboundIpAddresses -o tsv | tr ',' ' '); do
  az webapp config access-restriction add -g $RG -n $AI_APP --rule-name api-$ip --action Allow --ip-address $ip/32 --priority 100
done
```

Then in GitHub → Settings → Secrets and variables → Actions → Variables:
- `AZURE_AI_WEBAPP_NAME` = the `$AI_APP` value
- `AI_DEPLOY_ENABLED` = `true`

Grant the existing deploy identity access to the new app (same command you used in PART 10.1, with the new app's scope).
Every push to `main` then deploys the AI service, and the Legal portal is uploaded to `/legal/` on the static website.

<!-- SPDX-License-Identifier: MIT -->
