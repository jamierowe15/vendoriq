# ADR-0004: Offline model for tests, evals as a quality gate

**Status:** Accepted

## Context
Tests must be free, fast and repeatable. Prompt changes can silently break behaviour.

## Decision
A deterministic mock provider is used in tests and CI (`AI_PROVIDER=mock`). A 17-case eval suite runs in CI and
fails the build below 90%. Before a release, the evals are re-run against the real model.

## Consequences
- The evals already caught a defect: every liability cap was flagged high risk, even compliant 12-month caps (fixed, BF-02).
- Mock results prove the plumbing and rules, not the real model's quality; the pre-release run covers that.

<!-- SPDX-License-Identifier: MIT -->
