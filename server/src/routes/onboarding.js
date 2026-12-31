// SPDX-License-Identifier: MIT
// Vendor onboarding workflow (AI Suite). Procurement opens a case; business rules decide which teams
// must sign off (Procurement, Risk, Legal, HR, final Approver); the AI adds a brief and vendor questions.
// Steps are completed in order, each by the right role, with separation of duties on final approval.
import { Router } from 'express';
import { z } from 'zod';
import { canEdit, canUseAi } from '../middleware/auth.js';
import { validate, parseId } from '../middleware/validate.js';
import { audit } from '../audit.js';
import { notify } from '../notify.js';
import { callAi } from '../aiClient.js';
import { requiredSteps, riskTier, TEAM_ROLES } from '../onboardingRules.js';
import * as repo from '../onboardingRepo.js';

const router = Router();

const caseSchema = z.object({
  vendorName: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(100),
  annualValueCAD: z.number().min(0).max(100000000),
  isStaffing: z.boolean().default(false),
  handlesPersonalData: z.boolean().default(false),
  outsideCanada: z.boolean().default(false)
});
const decisionSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  notes: z.string().trim().max(500).optional()
});

router.get('/', canUseAi, async (req, res, next) => {
  try { res.json(await repo.listCases()); } catch (err) { next(err); }
});

router.get('/:id', canUseAi, parseId, async (req, res, next) => {
  try {
    const c = await repo.getCase(req.id);
    if (!c) return res.status(404).json({ error: 'Onboarding case not found' });
    res.json(c);
  } catch (err) { next(err); }
});

router.post('/', canEdit, validate(caseSchema), async (req, res, next) => {
  try {
    const tier = riskTier(req.body);
    const steps = requiredSteps(req.body);
    // The brief is helpful, not essential: if the AI service is down the case is still created.
    const brief = await callAi('/v1/onboarding/brief', { ...req.body, riskTier: tier, steps }, req.user, { timeoutMs: 20000 })
      .catch(() => ({ summary: 'AI brief unavailable. Follow the required steps.', questionsForVendor: [], degraded: true }));
    const id = await repo.createCase(req.body, tier, steps, brief, req.user.email);
    await audit(req, 'ONBOARDING_CREATE', 'OnboardingCase', id);
    res.status(201).json(await repo.getCase(id));
  } catch (err) { next(err); }
});

router.post('/:id/steps/:stepId', canUseAi, parseId, validate(decisionSchema), async (req, res, next) => {
  try {
    const stepId = Number(req.params.stepId);
    if (!Number.isInteger(stepId) || stepId < 1) return res.status(400).json({ error: 'Invalid step id' });

    const c = await repo.getCase(req.id);
    if (!c) return res.status(404).json({ error: 'Onboarding case not found' });
    if (c.Status !== 'In Progress') return res.status(409).json({ error: `Case is already ${c.Status}` });

    const pending = c.steps.filter(s => s.Status === 'Pending');
    const current = pending[0];
    if (current.StepId !== stepId) {
      return res.status(409).json({ error: `Steps must be completed in order. Current step: ${current.Label}` });
    }
    if (!req.user.roles.some(r => TEAM_ROLES[current.Team].includes(r))) {
      return res.status(403).json({ error: `Requires role: ${TEAM_ROLES[current.Team].join(' or ')}` });
    }
    if (current.Team === 'Approver' && req.user.email === c.CreatedBy) {
      return res.status(403).json({ error: 'Separation of duties: the person who opened the case cannot give final approval' });
    }

    const approve = req.body.decision === 'approve';
    await repo.completeStep(stepId, approve ? 'Done' : 'Rejected', req.user.email, req.body.notes);
    if (!approve) await repo.setCaseStatus(req.id, 'Rejected');
    else if (pending.length === 1) {
      await repo.setCaseStatus(req.id, 'Approved');
      notify(`VendorIQ: onboarding approved for ${c.VendorName} (${c.RiskTier} risk) by ${req.user.email}`);
    }
    await audit(req, approve ? 'ONBOARDING_STEP_DONE' : 'ONBOARDING_REJECTED', 'OnboardingCase', req.id);
    res.json(await repo.getCase(req.id));
  } catch (err) { next(err); }
});

export default router;
