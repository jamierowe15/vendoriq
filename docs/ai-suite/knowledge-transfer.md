# AI Suite knowledge transfer

1. **Run it:** `scripts\ai-suite\RUN_AI_SUITE.bat`, then read `docs/ai-suite/CHECKLIST.md`.
2. **Read the flow:** `architecture.md`, then `server/src/routes/onboarding.js` and `ai-service/app/main.py`.
3. **Change a prompt:** edit `ai-service/app/prompt_library.json`, bump the version, add a changelog line, run
   `python ai-service/evals/run_evals.py`.
4. **Add a policy document:** drop a `.md` file in `ai-service/policies/` (paragraphs separated by blank lines) and add eval cases.
5. **Add a workflow rule:** change `server/src/onboardingRules.js` and its tests in `server/tests/ai-suite.test.js`.
6. **Support it:** `runbook.md`.

## Glossary
- **RAG:** the copilot first retrieves matching policy paragraphs, then answers only from them, with citations.
- **Eval:** a fixed test case that scores AI output; the build fails below 90%.
- **Guardrail:** a check before or after the model call (injection screen, personal-data redaction).
- **Separation of duties:** the person who opens a case cannot give its final approval.

<!-- SPDX-License-Identifier: MIT -->
