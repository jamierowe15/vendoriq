<!-- SPDX-License-Identifier: MIT -->

<a href="../../ai-service/app/main.py"><img src="../images/ui/hero-python.svg" width="100%" alt="Open the AI service"></a>

# Python and FastAPI

A separate service for the AI features, so a problem there cannot take the rest down.

**What if the AI goes dark?** It is switched off on purpose in every run.

| Feature | While the AI is off |
|---|---|
| Contract review | Written rules take over |
| Policy copilot | Shows the matching policy text |
| Onboarding | Carries on, without the AI summary |

Then it is switched back on, and a report of the outage is written by itself.

<p align="right"><a href="sql.md"><img src="../images/ui/button-next.svg" height="48" alt="Next: Azure SQL"></a></p>

<p align="right"><a href="sql.md">Azure SQL</a></p>

## Open it

- [The service](../../ai-service/app/main.py)
- [The outage drill](../../ai-service/scripts/incident_drill.py)
- [The report it wrote](../ai-suite/incidents/INC-0001-postmortem.md)
- [Why it is separate](../ai-suite/adr/0001-python-ai-service-behind-express.md)

---

[Front page](../../README.md) · [Back: Node.js and Express](node.md)
