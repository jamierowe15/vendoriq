<!-- SPDX-License-Identifier: MIT -->

<a href="../../server/src/onboardingRules.js"><img src="../images/ui/hero-risk.svg" width="100%" alt="Open the rules"></a>

# Rate the risk

Points decide the rating. Here is Fabrikam Staffing's score.

| | Points |
|---|--:|
| Worth 25,000 CAD or more | 15 |
| Handles personal data | 25 |
| Supplies workers | 10 |
| **Total** | **50** |

**50 is exactly where High begins.** One point less and it would have been Medium.

| Score | Rating |
|---|---|
| 50 and up | High |
| 25 to 49 | Medium |
| Below 25 | Low |

<details>
<summary><b>Could the AI be talked into a lower rating?</b></summary>
<br>

No. The rating is ordinary code with tests around it. The AI writes a summary and some questions to ask the vendor, after the decision has been made.

</details>

<p align="right"><a href="legal.md"><img src="../images/ui/button-next.svg" height="48" alt="Next: Read the contract"></a></p>

<p align="right"><a href="legal.md">Read the contract</a></p>

## Open it

- [The rules](../../server/src/onboardingRules.js)
- [Why rules live in code](../ai-suite/adr/0002-rules-in-code-ai-on-top.md)
- [The tests](../../server/tests/ai-suite.test.js)

---

[Front page](../../README.md) · [Back: A request comes in](request.md)
