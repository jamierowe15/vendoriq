<!-- SPDX-License-Identifier: MIT -->

<a href="../../ai-service/policies/contingent-workforce-policy.md"><img src="../images/ui/hero-people.svg" width="100%" alt="Open the policy"></a>

# Check the people

Because Fabrikam sends people, HR gets a step of its own.

- Every worker needs a **background check before their first day**.
- Each contract ends within **12 months**. Going longer needs the HR director.
- Access is switched off on the last day.

HR can finish the HR step and nothing else. It cannot even open the vendor list.

<details>
<summary><b>HR is ready, but Legal has not finished. Can HR go ahead?</b></summary>
<br>

No. Steps are done in order, and the system refuses anything out of turn. It says which step everyone is waiting for.

</details>

<p align="right"><a href="approve.md"><img src="../images/ui/button-next.svg" height="48" alt="Next: Approve it"></a></p>

<p align="right"><a href="approve.md">Approve it</a></p>

## Open it

- [The policy](../../ai-service/policies/contingent-workforce-policy.md)
- [How steps are kept in order](../../server/src/routes/onboarding.js)
- [Why HR sees so little](../ai-suite/adr/0003-least-privilege-roles-for-legal-and-hr.md)

---

[Front page](../../README.md) · [Back: Read the contract](legal.md)
