<!-- SPDX-License-Identifier: MIT -->

<a href="../../server/src/app.js"><img src="../images/ui/hero-node.svg" width="100%" alt="Open the API"></a>

# Node.js and Express

Everything goes through this one door: both apps, the AI agent and the AI service.

| On the way in | |
|---|---|
| Who are you? | The Microsoft sign-in token is checked |
| May you do this? | The role is checked |
| Does the request make sense? | Bad input is refused |
| Too many requests? | Slowed down |
| On the way out | Written to the audit log |

The database falls asleep when nobody is using it, to save money. The API notices, waits for it to wake, and carries on.

<p align="right"><a href="python.md"><img src="../images/ui/button-next.svg" height="48" alt="Next: Python and FastAPI"></a></p>

<p align="right"><a href="python.md">Python and FastAPI</a></p>

## Open it

- [The API](../../server/src/app.js)
- [Input checks](../../server/src/middleware/validate.js)
- [Waiting for the database](../../server/src/warmup.js)
- [The tests](../../server/tests/security.test.js)

---

[Front page](../../README.md) · [Back: React and Angular](web.md)
