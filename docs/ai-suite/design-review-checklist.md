# Design and prototype review checklist (AI features)

- [ ] Story has acceptance criteria and an estimate
- [ ] Which roles can call it? Least privilege checked; tests for 401/403
- [ ] Business rules and controls are in code, not in the prompt
- [ ] Input validated at the API (zod) and the AI service (pydantic)
- [ ] Prompt injection and personal data handling reviewed
- [ ] Fallback behaviour defined and covered by the drill
- [ ] Prompt versioned, owned, changelogged, with eval cases
- [ ] Audit log entry for the action
- [ ] Cost per call estimated; rate limits in place
- [ ] ADR written for any significant decision; as-built updated

<!-- SPDX-License-Identifier: MIT -->
