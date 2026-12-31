# SPDX-License-Identifier: MIT
"""Contract clause rules. Used as the offline model's logic AND as the fallback when the
real model is unavailable, so Legal review never goes dark."""
from __future__ import annotations

import re

RULES = [
    ("auto_renewal", r"[^.]*(automatically renew|auto-renew)[^.]*\.", "medium"),
    ("limitation_of_liability", r"[^.]*liability[^.]*(shall not exceed|limited to|cap)[^.]*\.", "high"),
    ("indemnification", r"[^.]*indemnif[^.]*\.", "high"),
    ("termination", r"[^.]*terminat[^.]*notice[^.]*\.", "medium"),
    ("governing_law", r"[^.]*governed by the laws of[^.]*\.", "low"),
    ("confidentiality", r"[^.]*confidential[^.]*\.", "medium"),
    ("data_residency", r"[^.]*data[^.]*(stored|hosted|processed)[^.]*(outside|in) [A-Z][^.]*\.", "high"),
    ("subcontracting", r"[^.]*subcontract[^.]*\.", "medium"),
]
CLAUSE_TYPES = [r[0] for r in RULES]


def rule_based_clauses(text: str) -> list[dict]:
    found = []
    for ctype, pattern, risk in RULES:
        m = re.search(pattern, text, flags=re.IGNORECASE)
        if m:
            sentence = m.group(0).strip()
            if ctype == "limitation_of_liability" and _cap_meets_playbook(sentence):
                risk = "low"  # playbook: caps of 12 months of fees or more are standard
            found.append({"type": ctype, "text": sentence[:400], "risk": risk})
    return found


def _cap_meets_playbook(sentence: str) -> bool:
    m = re.search(r"(\d+)\s*months", sentence, flags=re.IGNORECASE)
    return bool(m and int(m.group(1)) >= 12) or "annual fees" in sentence.lower()


def missing_standard_clauses(found: list[dict]) -> list[str]:
    """Clauses the contract standards playbook expects in every vendor agreement."""
    expected = {"limitation_of_liability", "termination", "governing_law", "confidentiality"}
    return sorted(expected - {c["type"] for c in found})
