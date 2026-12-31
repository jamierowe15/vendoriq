# SPDX-License-Identifier: MIT
"""Small retrieval layer (TF-IDF + cosine) over policy documents, no external services required."""
from __future__ import annotations

import math
import re
from collections import Counter
from pathlib import Path

_TOKEN = re.compile(r"[a-z0-9]+")


def _tokens(text: str) -> list[str]:
    return _TOKEN.findall(text.lower())


class PolicyIndex:
    def __init__(self, folder: Path) -> None:
        self.chunks: list[dict] = []
        for path in sorted(folder.glob("*.md")):
            for para in path.read_text(encoding="utf-8").split("\n\n"):
                para = para.strip()
                if para and not para.startswith("#"):
                    self.chunks.append({"source": path.name, "text": para})
        df: Counter = Counter()
        for c in self.chunks:
            df.update(set(_tokens(c["text"])))
        n = len(self.chunks)
        self.idf = {t: math.log((n + 1) / (f + 1)) + 1 for t, f in df.items()}
        self.vectors = [self._vec(c["text"]) for c in self.chunks]

    def _vec(self, text: str) -> dict:
        tf = Counter(_tokens(text))
        v = {t: tf[t] * self.idf.get(t, 0.0) for t in tf}
        norm = math.sqrt(sum(x * x for x in v.values())) or 1.0
        return {t: x / norm for t, x in v.items()}

    def search(self, query: str, k: int = 3) -> list[dict]:
        q = self._vec(query)
        scored = []
        for chunk, vec in zip(self.chunks, self.vectors):
            score = sum(q[t] * vec.get(t, 0.0) for t in q)
            if score > 0:
                scored.append({**chunk, "score": round(score, 4)})
        scored.sort(key=lambda c: -c["score"])
        return scored[:k]
