# ADR-0002: Business rules in code, AI on top

**Status:** Accepted

## Context
Onboarding decides which teams must sign off. These are controls that auditors will ask about.

## Decision
Risk tier, required steps, step order and separation of duties are deterministic code in `server/src/onboardingRules.js`
and the onboarding route. The model only writes a summary and due-diligence questions.

## Consequences
- Controls are unit tested and identical with or without the model.
- A manipulated or wrong model answer cannot skip a step.

<!-- SPDX-License-Identifier: MIT -->
