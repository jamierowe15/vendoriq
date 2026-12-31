// SPDX-License-Identifier: MIT
// AI Suite endpoints for Legal, HR and Procurement staff. Each one checks the role here,
// then forwards to the Python AI service, and records the call in the audit log.
import { Router } from 'express';
import { z } from 'zod';
import { canUseAi } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { audit } from '../audit.js';
import { callAi } from '../aiClient.js';

const router = Router();

// Demo visitors may use the AI Suite only when it costs nothing: DEMO_AI=true AND no paid model key is
// configured (the AI service then runs its offline model). DEMO_AGENT=true allows it regardless.
export const demoAiAllowed = () =>
  process.env.DEMO_AGENT === 'true' ||
  (process.env.DEMO_AI === 'true' && !process.env.OPENAI_API_KEY && !process.env.AZURE_OPENAI_ENDPOINT);

const noDemo = (req, res, next) =>
  req.user.demo && !demoAiAllowed()
    ? res.status(403).json({ error: 'AI features are off in demo mode.' })
    : next();

const contractSchema = z.object({ text: z.string().trim().min(20).max(50000) });
const questionSchema = z.object({ question: z.string().trim().min(3).max(1000) });

// POST /api/ai/clause-review  { text }
router.post('/clause-review', canUseAi, noDemo, validate(contractSchema), async (req, res, next) => {
  try {
    const result = await callAi('/v1/legal/clause-review', { text: req.body.text }, req.user);
    await audit(req, 'AI_CLAUSE_REVIEW', 'Contract', null);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/ai/copilot  { question }
router.post('/copilot', canUseAi, noDemo, validate(questionSchema), async (req, res, next) => {
  try {
    const result = await callAi('/v1/copilot/ask', { question: req.body.question }, req.user);
    await audit(req, 'AI_COPILOT', 'Policy', null);
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/ai/status  → provider, prompt versions and usage/cost (for support staff)
router.get('/status', canUseAi, async (req, res, next) => {
  try {
    const [health, prompts, metrics] = await Promise.all([
      callAi('/v1/health', null, req.user, { timeoutMs: 5000 }),
      callAi('/v1/prompts', null, req.user, { timeoutMs: 5000 }),
      callAi('/v1/metrics', null, req.user, { timeoutMs: 5000 })
    ]);
    res.json({ provider: health.provider, prompts, usage: metrics.llm });
  } catch (err) { next(err); }
});

export default router;
