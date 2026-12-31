# SPDX-License-Identifier: MIT
"""Model provider layer for the AI service.

Providers (picked from the same settings the Express API uses in server/.env):
  * azure-openai  AZURE_OPENAI_ENDPOINT + AZURE_OPENAI_API_KEY (+ LLM_MODEL = deployment name)
  * openai        OPENAI_API_KEY (+ LLM_MODEL)
  * mock          deterministic and offline; used by tests, evals, CI and when no key is set
Set AI_PROVIDER=mock to force the mock (CI does this).

Every call is metered (approximate tokens, latency and cost) for /v1/metrics.
"""
from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field


class LLMError(Exception):
    """The model provider could not serve the request."""


@dataclass
class Usage:
    calls: int = 0
    failures: int = 0
    prompt_tokens: int = 0
    completion_tokens: int = 0
    latency_ms_total: float = 0.0
    by_prompt: dict = field(default_factory=dict)

    def record(self, prompt_id: str, p_tok: int, c_tok: int, ms: float) -> None:
        self.calls += 1
        self.prompt_tokens += p_tok
        self.completion_tokens += c_tok
        self.latency_ms_total += ms
        self.by_prompt[prompt_id] = self.by_prompt.get(prompt_id, 0) + 1

    def as_dict(self) -> dict:
        price_in = float(os.environ.get("AI_PRICE_IN_PER_1K", "0.00015"))
        price_out = float(os.environ.get("AI_PRICE_OUT_PER_1K", "0.0006"))
        return {
            "calls": self.calls,
            "failures": self.failures,
            "prompt_tokens": self.prompt_tokens,
            "completion_tokens": self.completion_tokens,
            "avg_latency_ms": round(self.latency_ms_total / self.calls, 2) if self.calls else 0,
            "estimated_cost_usd": round(self.prompt_tokens / 1000 * price_in + self.completion_tokens / 1000 * price_out, 6),
            "calls_by_prompt": dict(self.by_prompt),
        }


def approx_tokens(text: str) -> int:
    return max(1, len(text) // 4)


class BaseLLM:
    name = "base"

    def __init__(self) -> None:
        self.usage = Usage()

    def complete(self, system: str, user: str, *, prompt_id: str) -> str:
        """Returns a JSON string. Raises LLMError on any provider failure."""
        if os.environ.get("AI_SIMULATE_OUTAGE") == "1":
            self.usage.failures += 1
            raise LLMError("model provider unavailable (simulated outage)")
        start = time.perf_counter()
        try:
            out = self._complete(system, user)
        except LLMError:
            self.usage.failures += 1
            raise
        self.usage.record(prompt_id, approx_tokens(system + user), approx_tokens(out), (time.perf_counter() - start) * 1000)
        return out

    def _complete(self, system: str, user: str) -> str:  # pragma: no cover
        raise NotImplementedError


class _ChatCompletionsLLM(BaseLLM):
    url = ""
    headers: dict = {}
    model: str | None = None

    def _complete(self, system: str, user: str) -> str:
        if not self.url.startswith("https://"):
            raise LLMError("model endpoint must use https")
        body = {
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
            "temperature": 0,
            "response_format": {"type": "json_object"},
        }
        if self.model:
            body["model"] = self.model
        req = urllib.request.Request(self.url, data=json.dumps(body).encode(),  # nosec B310
                                     headers={"Content-Type": "application/json", **self.headers}, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:  # nosec B310
                data = json.loads(resp.read())
        except (urllib.error.URLError, TimeoutError, ValueError) as exc:
            raise LLMError(f"model request failed: {exc}") from exc
        return data["choices"][0]["message"]["content"]


class AzureOpenAILLM(_ChatCompletionsLLM):
    name = "azure-openai"

    def __init__(self) -> None:
        super().__init__()
        endpoint = os.environ["AZURE_OPENAI_ENDPOINT"].rstrip("/")
        deployment = os.environ.get("LLM_MODEL", "gpt-4o-mini")
        version = os.environ.get("AZURE_OPENAI_API_VERSION", "2024-10-21")
        self.url = f"{endpoint}/openai/deployments/{deployment}/chat/completions?api-version={version}"
        self.headers = {"api-key": os.environ.get("AZURE_OPENAI_API_KEY", "")}


class OpenAILLM(_ChatCompletionsLLM):
    name = "openai"

    def __init__(self) -> None:
        super().__init__()
        self.url = "https://api.openai.com/v1/chat/completions"
        self.headers = {"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}"}
        self.model = os.environ.get("LLM_MODEL", "gpt-4o-mini")


# ---------------------------------------------------------------------------
# Deterministic mock, keyed by the "#task=" tag every prompt in the library carries
# ---------------------------------------------------------------------------
_WORD = re.compile(r"[a-z0-9]+")
_STOP = {"the", "a", "an", "is", "are", "of", "to", "and", "or", "for", "in", "on", "do", "i", "my", "what",
         "how", "can", "be", "it", "with", "at", "by", "if", "does", "much", "many", "we", "our", "need"}


def _words(text: str) -> set[str]:
    return {w for w in _WORD.findall(text.lower()) if w not in _STOP}


class MockLLM(BaseLLM):
    name = "mock"

    def _complete(self, system: str, user: str) -> str:
        m = re.search(r"#task=(\w+)", system)
        handler = getattr(self, f"_task_{m.group(1)}", None) if m else None
        return handler(user) if handler else json.dumps({"echo": user[:200]})

    def _task_extract_clauses(self, user: str) -> str:
        from .clauses import rule_based_clauses  # same rules the fallback uses
        return json.dumps({"clauses": rule_based_clauses(user)})

    def _task_answer_with_context(self, user: str) -> str:
        payload = json.loads(user)
        q = _words(payload["question"])
        best = []
        for chunk in payload["context"]:
            for sent in re.split(r"(?<=[.!?])\s+", chunk["text"]):
                overlap = len(q & _words(sent))
                if overlap:
                    best.append((overlap, sent.strip(), chunk["source"]))
        best.sort(key=lambda x: -x[0])
        if not best:
            return json.dumps({"answer": "I could not find this in the policy documents. Please contact the policy owner.", "citations": []})
        # Keep the best sentence, plus a second only if it is nearly as relevant (avoids off-topic filler).
        top = [best[0]] + [b for b in best[1:2] if b[0] >= max(2, 0.75 * best[0][0])]
        return json.dumps({"answer": " ".join(s for _, s, _ in top), "citations": sorted({src for _, _, src in top})})

    def _task_onboarding_brief(self, user: str) -> str:
        p = json.loads(user)
        teams = ", ".join(dict.fromkeys(s["team"] for s in p["steps"]))
        questions = ["Please provide your SOC 2 Type II report or equivalent."]
        if p.get("handlesPersonalData"):
            questions.append("Where will our personal data be stored and who can access it?")
        if p.get("outsideCanada"):
            questions.append("Can data stay in Canada, or what cross-border safeguards apply?")
        if p.get("isStaffing"):
            questions.append("Confirm background checks are complete for every worker you will place with us.")
        return json.dumps({
            "summary": f"{p['vendorName']} ({p['category']}) is rated {p['riskTier']} risk and needs sign-off from: {teams}.",
            "questionsForVendor": questions,
        })


def get_llm() -> BaseLLM:
    forced = os.environ.get("AI_PROVIDER", "").lower()
    if forced == "mock":
        return MockLLM()
    if os.environ.get("AZURE_OPENAI_ENDPOINT") and os.environ.get("AZURE_OPENAI_API_KEY"):
        return AzureOpenAILLM()
    if os.environ.get("OPENAI_API_KEY"):
        return OpenAILLM()
    return MockLLM()
