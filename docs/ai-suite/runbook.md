# AI Suite runbook

## Health
- AI service: `GET http://<ai-service>/v1/health` → `status`, `provider`, prompt ids.
- Through the API (signed in): `GET /api/ai/status` → provider, prompt versions, usage, failures, estimated cost.

## Incident: AI provider unavailable (model errors)
1. **Detect:** `usage.failures` rising; users see "Reduced mode" banners.
2. **Assess impact:** run `python ai-service/scripts/incident_drill.py` on a test copy to confirm which features degrade.
   Core VendorIQ and onboarding steps are unaffected.
3. **Communicate:** tell Procurement, HR and Legal leads: affected features, fallback in place, next update time.
4. **Mitigate:** check the Azure OpenAI resource (quota, key, deployment name). Fallbacks keep serving.
5. **Resolve:** confirm `/v1/health`; re-run `python ai-service/evals/run_evals.py` against the real provider.
6. **Postmortem:** template in `docs/ai-suite/incidents/INC-0001-postmortem.md`; action items go into GitHub Issues.

## Incident: AI service down (Express returns 503 "AI service unavailable")
1. Check the App Service / local window running uvicorn; check logs for the last request IDs.
2. Onboarding cases can still be opened (brief marked unavailable). Clause review and copilot are down: tell Legal.
3. Restart the service; confirm `/v1/health`, then one clause review end to end.

## Incident: "Missing or wrong internal key" (401 from the AI service)
`AI_SERVICE_KEY` differs between `server/.env` and `ai-service/.env` (or the App Service settings). Set both to the same value and restart both.

## Rotate the internal key
Generate a new random value, update Key Vault / both App Service settings, restart the AI service, then the API.

## Wrong AI answer reported
Get the request ID and the input, reproduce it, add it to `ai-service/evals/cases.json`, fix the prompt (bump its
version and changelog) or the rule, and merge only when the evals pass.

<!-- SPDX-License-Identifier: MIT -->
