<!-- SPDX-License-Identifier: MIT -->

<a href="../../server/src/mcp/server.js"><img src="../images/ui/hero-agent.svg" width="100%" alt="Open the tools"></a>

# Put the AI agent to work

*"Which contracts end in the next 60 days, and are any of those vendors risky?"*

The agent answers by using tools, the way a person would click through screens. There are eight.

| It can look up | It can change |
|---|---|
| Vendors, and one vendor in detail | Put a vendor under review |
| Contracts about to end | Award a bid, only when asked to |
| Sourcing events, and compare bids | |
| Onboarding cases | |

```mermaid
flowchart LR
  U["You"] --> G["AI agent"] --> T["Tool"] --> A{"Are **you**<br/>allowed?"}
  A -->|yes| D[("Data")]
  A -->|no| N["Refused"]
  classDef a fill:#9cc9f5,stroke:#3f7dc2,color:#0c2f5c
  classDef b fill:#c0b8f4,stroke:#7066c6,color:#281e66
  classDef c fill:#9ddcbd,stroke:#3f9c74,color:#0b412b
  classDef d fill:#f8b0a0,stroke:#cd6650,color:#5b1c10
  classDef e fill:#fac39b,stroke:#d57b46,color:#592709
  class U e
  class G,T b
  class A a
  class D c
  class N d
```

<details>
<summary><b>A viewer asks the agent to award a contract. What happens?</b></summary>
<br>

Nothing. The agent uses the permissions of the person asking, and a viewer cannot award anything. It has no secret powers of its own.

</details>

And that is Fabrikam Staffing, from request to approval: 50 points, five teams, one person who could not say yes.

<p align="right"><a href="../../README.md"><img src="../images/ui/button-home.svg" height="48" alt="Back to the front page"></a></p>

## Open it

- [The eight tools](../../server/src/mcp/server.js)
- [The agent](../../server/src/routes/agent.js)
- [How it is secured](../built-with/security.md)

---

[Front page](../../README.md) · [Back: Compare the bids](sourcing.md)
