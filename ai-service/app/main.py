# SPDX-License-Identifier: MIT
"""VendorIQ AI service (Python/FastAPI).

Internal microservice: only the Express API calls it. Express is still the security boundary
(Entra ID token + role checks happen there); this service accepts a request only when it
carries the shared internal key, and it never touches the database.
"""
from __future__ import annotations

import hmac
import json
import logging
import os
import time
import uuid
from pathlib import Path

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent
SERVICE = ROOT.parent


def _load_env(path: Path) -> None:
    """Minimal .env reader (KEY=VALUE). Never overrides variables that are already set."""
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip())


_load_env(SERVICE / ".env")
_load_env(SERVICE.parent / "server" / ".env")  # reuse the API's LLM settings

from .clauses import CLAUSE_TYPES, missing_standard_clauses, rule_based_clauses  # noqa: E402
from .guardrails import is_injection, output_is_clean, redact  # noqa: E402
from .llm import LLMError, get_llm  # noqa: E402
from .prompts import LIBRARY  # noqa: E402
from .rag import PolicyIndex  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(message)s")
log = logging.getLogger("ai-service")

DEV_KEY = "local-dev-only-key"
INTERNAL_KEY = os.environ.get("AI_SERVICE_KEY") or DEV_KEY
if INTERNAL_KEY == DEV_KEY:
    log.warning(json.dumps({"warning": "AI_SERVICE_KEY not set; using the local development key"}))

app = FastAPI(title="VendorIQ AI Service", version="1.0.0")
LLM = get_llm()
POLICIES = PolicyIndex(SERVICE / "policies")
METRICS: dict = {"requests": 0, "errors": 0, "by_path": {}}


@app.middleware("http")
async def observe(request: Request, call_next):
    rid = request.headers.get("x-request-id") or str(uuid.uuid4())[:8]
    start = time.perf_counter()
    response = await call_next(request)
    METRICS["requests"] += 1
    METRICS["by_path"][request.url.path] = METRICS["by_path"].get(request.url.path, 0) + 1
    if response.status_code >= 500:
        METRICS["errors"] += 1
    log.info(json.dumps({"rid": rid, "path": request.url.path, "status": response.status_code,
                         "ms": round((time.perf_counter() - start) * 1000, 2),
                         "user": request.headers.get("x-user-email", "-")}))
    response.headers["X-Request-ID"] = rid
    return response


def internal_only(x_internal_key: str = Header(default="")) -> None:
    if not hmac.compare_digest(x_internal_key.encode(), INTERNAL_KEY.encode()):
        raise HTTPException(401, "Missing or wrong internal key")


def screen(text: str) -> None:
    if is_injection(text):
        raise HTTPException(400, "Blocked by guardrail: possible prompt injection")


# ---------- models ----------
class ContractText(BaseModel):
    text: str = Field(min_length=20, max_length=50_000)


class Question(BaseModel):
    question: str = Field(min_length=3, max_length=1000)


class Step(BaseModel):
    key: str = Field(max_length=60)
    team: str = Field(max_length=30)


class OnboardingCase(BaseModel):
    vendorName: str = Field(min_length=2, max_length=200)
    category: str = Field(min_length=2, max_length=100)
    annualValueCAD: float = Field(ge=0, le=100_000_000)
    isStaffing: bool = False
    handlesPersonalData: bool = False
    outsideCanada: bool = False
    riskTier: str = Field(pattern="^(Low|Medium|High)$")
    steps: list[Step] = Field(min_length=1, max_length=12)


# ---------- endpoints ----------
@app.get("/v1/health")
def health() -> dict:
    return {"status": "ok", "provider": LLM.name, "prompts": LIBRARY.ids()}


@app.get("/v1/metrics", dependencies=[Depends(internal_only)])
def metrics() -> dict:
    return {"http": METRICS, "llm": LLM.usage.as_dict()}


@app.get("/v1/prompts", dependencies=[Depends(internal_only)])
def prompts() -> list[dict]:
    return LIBRARY.catalog()


@app.post("/v1/legal/clause-review", dependencies=[Depends(internal_only)])
def clause_review(body: ContractText) -> dict:
    screen(body.text)
    text, _ = redact(body.text)
    degraded = False
    system, user = LIBRARY.render("legal.clause_review", contract=text)
    try:
        clauses = json.loads(LLM.complete(system, user, prompt_id="legal.clause_review"))["clauses"]
        clauses = [c for c in clauses if c.get("type") in CLAUSE_TYPES and c.get("risk") in {"low", "medium", "high"}]
    except (LLMError, ValueError, KeyError, TypeError):
        clauses, degraded = rule_based_clauses(text), True  # Legal review keeps working
    missing = missing_standard_clauses(clauses)
    high = sum(1 for c in clauses if c["risk"] == "high")
    return {
        "clauses": clauses,
        "highRiskCount": high,
        "missingStandardClauses": missing,
        "recommendation": "Send to Legal counsel" if high or missing else "Standard review",
        "degraded": degraded,
        "provider": LLM.name,
        "promptVersion": LIBRARY.get("legal.clause_review")["version"],
        "disclaimer": "Decision support only - not legal advice.",
    }


@app.post("/v1/copilot/ask", dependencies=[Depends(internal_only)])
def copilot(body: Question) -> dict:
    screen(body.question)
    question, removed = redact(body.question)
    context = POLICIES.search(question, k=3)
    system, user = LIBRARY.render("policy.copilot", payload=json.dumps({"question": question, "context": context}))
    degraded = False
    try:
        data = json.loads(LLM.complete(system, user, prompt_id="policy.copilot"))
        answer, citations = str(data["answer"]), [str(c) for c in data.get("citations", [])]
    except (LLMError, ValueError, KeyError, TypeError):
        degraded = True
        answer = "The assistant is temporarily unavailable. These policy sections match your question."
        citations = sorted({c["source"] for c in context})
    if not output_is_clean(answer):
        answer, _ = redact(answer)
    return {"answer": answer, "citations": citations, "redacted": removed, "degraded": degraded,
            "retrieved": [{"source": c["source"], "score": c["score"]} for c in context]}


@app.post("/v1/onboarding/brief", dependencies=[Depends(internal_only)])
def onboarding_brief(case: OnboardingCase) -> dict:
    screen(case.vendorName + " " + case.category)
    system, user = LIBRARY.render("onboarding.brief", payload=case.model_dump_json())
    try:
        data = json.loads(LLM.complete(system, user, prompt_id="onboarding.brief"))
        return {"summary": str(data["summary"])[:1000],
                "questionsForVendor": [str(q)[:300] for q in data.get("questionsForVendor", [])][:4],
                "degraded": False}
    except (LLMError, ValueError, KeyError, TypeError):
        return {"summary": f"{case.vendorName}: {case.riskTier} risk. AI brief unavailable; follow the listed steps.",
                "questionsForVendor": [], "degraded": True}
