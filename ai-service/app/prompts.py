# SPDX-License-Identifier: MIT
"""Versioned prompt library: prompts live in JSON, are reviewed like code, carry a changelog and are tested by evals."""
from __future__ import annotations

import json
from pathlib import Path

_LIB_PATH = Path(__file__).with_name("prompt_library.json")


class PromptLibrary:
    def __init__(self, path: Path = _LIB_PATH) -> None:
        data = json.loads(path.read_text(encoding="utf-8"))
        self._prompts = {p["id"]: p for p in data["prompts"]}

    def ids(self) -> list[str]:
        return sorted(self._prompts)

    def get(self, prompt_id: str) -> dict:
        return self._prompts[prompt_id]

    def render(self, prompt_id: str, **values: str) -> tuple[str, str]:
        p = self.get(prompt_id)
        return p["system"], p["template"].format(**values)

    def catalog(self) -> list[dict]:
        return [
            {"id": p["id"], "version": p["version"], "owner": p["owner"], "changes": len(p["changelog"])}
            for p in self._prompts.values()
        ]


LIBRARY = PromptLibrary()
