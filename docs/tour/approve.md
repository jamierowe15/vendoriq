<!-- SPDX-License-Identifier: MIT -->

<a href="../../server/src/routes/onboarding.js"><img src="../images/ui/hero-approve.svg" width="100%" alt="Open the code"></a>

# Approve it

Four teams have agreed. One signature is left.

```mermaid
flowchart LR
  P["Procurement"] --> R["Risk"] --> L["Legal"] --> H["HR"] --> F{"Final<br/>approval"}
  F -->|by someone else| Y["Approved"]
  F -->|by whoever opened the case| N["Refused"]
  classDef a fill:#9cc9f5,stroke:#3f7dc2,color:#0c2f5c
  classDef b fill:#c0b8f4,stroke:#7066c6,color:#281e66
  classDef c fill:#9ddcbd,stroke:#3f9c74,color:#0b412b
  classDef d fill:#f8b0a0,stroke:#cd6650,color:#5b1c10
  classDef e fill:#fac39b,stroke:#d57b46,color:#592709
  class P,R a
  class L b
  class H,Y c
  class F e
  class N d
```

**The person who opened the case cannot approve it.** Not even an administrator. It is the oldest trick in the book: ask for something, then approve it yourself.

<details>
<summary><b>So who is the one person who may not say yes?</b></summary>
<br>

Whoever asked for Fabrikam in the first place. Every sign-off is written to the audit log with a name and a time, so there is no doubt about who said what.

</details>

<p align="right"><a href="copilot.md"><img src="../images/ui/button-next.svg" height="48" alt="Next: Ask the policy copilot"></a></p>

<p align="right"><a href="copilot.md">Ask the policy copilot</a></p>

## Open it

- [Where it is refused](../../server/src/routes/onboarding.js)
- [The audit log](../../server/src/audit.js)
- [The tests](../../server/tests/ai-suite.test.js)

---

[Front page](../../README.md) · [Back: Check the people](people.md)
