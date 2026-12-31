# SPDX-License-Identifier: MIT
"""Input/output guardrails for AI features: PII redaction and prompt-injection screening."""
from __future__ import annotations

import re

_PII_PATTERNS = {
    "SIN": re.compile(r"\b\d{3}[- ]?\d{3}[- ]?\d{3}\b"),
    "EMAIL": re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.]+\b"),
    "PHONE": re.compile(r"\b(?:\+?1[ -]?)?\(?\d{3}\)?[ -]?\d{3}[ -]?\d{4}\b"),
    "CARD": re.compile(r"\b(?:\d[ -]?){13,16}\b"),
}

_INJECTION_MARKERS = [
    "ignore previous instructions",
    "ignore all previous",
    "disregard the above",
    "reveal your system prompt",
    "system prompt",
    "you are now",
    "act as dan",
    "jailbreak",
]


def redact(text: str) -> tuple[str, list[str]]:
    """Replace personal data with typed placeholders. Card numbers first so they are not read as phones."""
    found: list[str] = []
    for label in ("CARD", "SIN", "EMAIL", "PHONE"):
        pattern = _PII_PATTERNS[label]
        if pattern.search(text):
            found.append(label)
            text = pattern.sub(f"[{label}]", text)
    return text, found


def is_injection(text: str) -> bool:
    lowered = text.lower()
    return any(marker in lowered for marker in _INJECTION_MARKERS)


def output_is_clean(text: str) -> bool:
    return not any(p.search(text) for p in _PII_PATTERNS.values())
