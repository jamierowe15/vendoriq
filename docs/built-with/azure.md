<!-- SPDX-License-Identifier: MIT -->

<a href="https://stvendoriqjr3311.z9.web.core.windows.net"><img src="../images/ui/hero-azure.svg" width="100%" alt="Open the live site"></a>

# Azure

VendorIQ runs on Azure, and every change that passes its tests goes live by itself.

```mermaid
flowchart LR
  P["Push"] --> T{"Tests, scans,<br/>AI exam"}
  T -->|pass| D["Goes live"]
  T -->|fail| S["Stops here"]
  classDef a fill:#9cc9f5,stroke:#3f7dc2,color:#0c2f5c
  classDef b fill:#c0b8f4,stroke:#7066c6,color:#281e66
  classDef c fill:#9ddcbd,stroke:#3f9c74,color:#0b412b
  classDef d fill:#f8b0a0,stroke:#cd6650,color:#5b1c10
  classDef e fill:#fac39b,stroke:#d57b46,color:#592709
  class P e
  class T a
  class D c
  class S d
```

| Piece | What it does |
|---|---|
| App Service | Runs the API |
| Storage | Serves both apps |
| Azure SQL | Holds the data, and sleeps when idle |
| Key Vault | Holds the secrets |
| Application Insights | Records what happens |

It sleeps between visits to keep the cost low, so the first page can take a minute or two.

<p align="right"><a href="../../README.md"><img src="../images/ui/button-home.svg" height="48" alt="Back to the front page"></a></p>

## Open it

- [The workflow](../../.github/workflows/ci-cd.yml)
- [Build it from an empty account](../COMMANDS.md)
- [What was built](../ai-suite/as-built.md)

---

[Front page](../../README.md) · [Back: Azure SQL](sql.md)
