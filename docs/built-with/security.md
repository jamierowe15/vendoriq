<!-- SPDX-License-Identifier: MIT -->

<a href="../../server/src/middleware/auth.js"><img src="../images/ui/hero-security.svg" width="100%" alt="Open the sign-in code"></a>

# How it is secured

Hiding a button is not security. Every request is checked on the server, whoever or whatever sent it.

```mermaid
flowchart LR
  U["You"] --> M["Microsoft<br/>sign-in"] --> A{"The API checks<br/>who and which role"}
  B["AI agent"] --> A
  A -->|allowed| D[("Database")]
  A -->|allowed| P["AI service"]
  A -->|not allowed| N["Refused"]
  classDef a fill:#9cc9f5,stroke:#3f7dc2,color:#0c2f5c
  classDef b fill:#c0b8f4,stroke:#7066c6,color:#281e66
  classDef c fill:#9ddcbd,stroke:#3f9c74,color:#0b412b
  classDef d fill:#f8b0a0,stroke:#cd6650,color:#5b1c10
  classDef e fill:#fac39b,stroke:#d57b46,color:#592709
  class U,B e
  class M b
  class A a
  class D,P c
  class N d
```

- **Five roles**, each with the least it needs. Legal and HR cannot open vendor data.
- **No stored passwords** for deployment. GitHub proves who it is each time.
- **The AI service never touches the database**, and only answers calls from the API.
- **Secrets** live in Azure Key Vault.

<p align="right"><a href="web.md"><img src="../images/ui/button-next.svg" height="48" alt="Next: React and Angular"></a></p>

<p align="right"><a href="web.md">React and Angular</a></p>

## Open it

- [Sign-in and roles](../../server/src/middleware/auth.js)
- [The tests that try to break in](../../server/tests/security.test.js)
- [Secure coding notes](../ai-suite/security.md)
- [Report a problem](../../SECURITY.md)

---

[Front page](../../README.md)
