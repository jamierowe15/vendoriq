// SPDX-License-Identifier: MIT
// AI Suite tests: role checks for Legal and HR, the onboarding workflow rules, and behaviour when
// the Python AI service is down. The database and the AI service are replaced with fakes.
import request from 'supertest';
import { jest } from '@jest/globals';

jest.unstable_mockModule('../src/db.js', () => ({
  getPool: async () => { throw new Error('Tests must never reach the database'); },
  sql: {}
}));
jest.unstable_mockModule('../src/audit.js', () => ({ audit: async () => {} }));
const notified = [];
jest.unstable_mockModule('../src/notify.js', () => ({ notify: async text => { notified.push(text); } }));

// In-memory onboarding store standing in for SQL Server
const store = { cases: new Map(), nextCase: 1, nextStep: 1 };
jest.unstable_mockModule('../src/onboardingRepo.js', () => ({
  listCases: async () => [...store.cases.values()],
  getCase: async id => {
    const c = store.cases.get(id);
    return c ? structuredClone(c) : null;
  },
  createCase: async (c, tier, steps, brief, email) => {
    const id = store.nextCase++;
    store.cases.set(id, {
      CaseId: id, VendorName: c.vendorName, RiskTier: tier, Status: 'In Progress', CreatedBy: email,
      AiSummary: brief.summary, AiQuestions: brief.questionsForVendor,
      steps: steps.map(s => ({ StepId: store.nextStep++, Seq: s.seq, StepKey: s.key, Team: s.team, Label: s.label, Status: 'Pending' }))
    });
    return id;
  },
  completeStep: async (stepId, status, email) => {
    for (const c of store.cases.values()) {
      const s = c.steps.find(x => x.StepId === stepId);
      if (s) Object.assign(s, { Status: status, CompletedBy: email });
    }
  },
  setCaseStatus: async (id, status) => { store.cases.get(id).Status = status; }
}));

let app;
let rules;
let aiUp = true;
const aiCalls = [];

const claims = {
  admin:   { oid: '1', preferred_username: 'admin@test',   name: 'Admin',   scp: 'access_as_user', roles: ['Procurement.Admin'] },
  admin2:  { oid: '6', preferred_username: 'admin2@test',  name: 'Admin 2', scp: 'access_as_user', roles: ['Procurement.Admin'] },
  analyst: { oid: '2', preferred_username: 'analyst@test', name: 'Analyst', scp: 'access_as_user', roles: ['Procurement.Analyst'] },
  viewer:  { oid: '3', preferred_username: 'viewer@test',  name: 'Viewer',  scp: 'access_as_user', roles: ['Procurement.Viewer'] },
  legal:   { oid: '7', preferred_username: 'legal@test',   name: 'Legal',   scp: 'access_as_user', roles: ['Legal.Reviewer'] },
  hr:      { oid: '8', preferred_username: 'hr@test',      name: 'HR',      scp: 'access_as_user', roles: ['HR.Coordinator'] },
  norole:  { oid: '4', preferred_username: 'x@test',       name: 'X',       scp: 'access_as_user', roles: [] }
};
const as = who => ({ Authorization: `Bearer ${who}` });
const CONTRACT = 'This Agreement will automatically renew each year. Liability shall not exceed 100 dollars.';

beforeAll(async () => {
  const auth = await import('../src/middleware/auth.js');
  auth.__setVerifier(async token => {
    if (!claims[token]) throw new Error('bad token');
    return claims[token];
  });
  // Fake Python AI service
  global.fetch = jest.fn(async (url, opts) => {
    aiCalls.push({ url, headers: opts.headers });
    if (!aiUp) throw new TypeError('fetch failed');
    const path = new URL(url).pathname;
    const body = {
      '/v1/legal/clause-review': { clauses: [{ type: 'auto_renewal', risk: 'medium' }], recommendation: 'Send to Legal counsel' },
      '/v1/copilot/ask': { answer: 'Three bids are required.', citations: ['procurement-policy.md'] },
      '/v1/onboarding/brief': { summary: 'AI brief', questionsForVendor: ['SOC 2?'] }
    }[path] ?? {};
    return { ok: true, status: 200, json: async () => body };
  });
  app = (await import('../src/app.js')).default;
  rules = await import('../src/onboardingRules.js');
});

beforeEach(() => { aiUp = true; });

describe('AI endpoints: access control', () => {
  test('no token → 401', async () => {
    await request(app).post('/api/ai/clause-review').send({ text: CONTRACT }).expect(401);
  });
  test('user with no role → 403', async () => {
    await request(app).post('/api/ai/clause-review').set(as('norole')).send({ text: CONTRACT }).expect(403);
  });
  test('Legal reviewer can run clause review', async () => {
    const res = await request(app).post('/api/ai/clause-review').set(as('legal')).send({ text: CONTRACT }).expect(200);
    expect(res.body.recommendation).toBe('Send to Legal counsel');
  });
  test('HR coordinator can ask the policy copilot', async () => {
    const res = await request(app).post('/api/ai/copilot').set(as('hr')).send({ question: 'How many bids over 100k?' }).expect(200);
    expect(res.body.citations).toContain('procurement-policy.md');
  });
  test('Legal reviewer still cannot read vendor data (least privilege)', async () => {
    await request(app).get('/api/vendors').set(as('legal')).expect(403);
  });
  test('the internal key and user email are forwarded to the AI service', async () => {
    await request(app).post('/api/ai/copilot').set(as('viewer')).send({ question: 'sole source rule?' }).expect(200);
    const last = aiCalls.at(-1);
    expect(last.headers['X-Internal-Key']).toBeTruthy();
    expect(last.headers['X-User-Email']).toBe('viewer@test');
  });
  test('contract that is too short → 400', async () => {
    await request(app).post('/api/ai/clause-review').set(as('legal')).send({ text: 'short' }).expect(400);
  });
  test('AI service down → 503 with a clear message', async () => {
    aiUp = false;
    const res = await request(app).post('/api/ai/copilot').set(as('viewer')).send({ question: 'anything at all?' }).expect(503);
    expect(res.body.error).toMatch(/AI service unavailable/);
  });
});

describe('AI Suite in demo mode', () => {
  const demo = { 'X-Demo-Mode': '1' };
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; });

  test('blocked by default', async () => {
    process.env.DEMO_MODE = 'true';
    await request(app).post('/api/ai/copilot').set(demo).send({ question: 'sole source rule?' }).expect(403);
  });
  test('allowed with DEMO_AI=true while no paid model key is set', async () => {
    Object.assign(process.env, { DEMO_MODE: 'true', DEMO_AI: 'true' });
    delete process.env.OPENAI_API_KEY; delete process.env.AZURE_OPENAI_ENDPOINT;
    await request(app).post('/api/ai/copilot').set(demo).send({ question: 'sole source rule?' }).expect(200);
  });
  test('switches itself off as soon as a paid model key exists', async () => {
    Object.assign(process.env, { DEMO_MODE: 'true', DEMO_AI: 'true', OPENAI_API_KEY: 'sk-test' });
    await request(app).post('/api/ai/copilot').set(demo).send({ question: 'sole source rule?' }).expect(403);
  });
  test('demo visitors still cannot write', async () => {
    Object.assign(process.env, { DEMO_MODE: 'true', DEMO_AI: 'true' });
    await request(app).post('/api/onboarding').set(demo).send({ vendorName: 'Demo Co', category: 'Software', annualValueCAD: 1000 }).expect(403);
  });
});

describe('onboarding business rules', () => {
  test('risk tier scoring', () => {
    expect(rules.riskTier({ annualValueCAD: 5000 })).toBe('Low');
    expect(rules.riskTier({ annualValueCAD: 50000, isStaffing: true })).toBe('Medium');
    expect(rules.riskTier({ annualValueCAD: 300000, handlesPersonalData: true })).toBe('High');
  });
  test('small, simple vendor: no Legal or HR step', () => {
    const keys = rules.requiredSteps({ annualValueCAD: 5000 }).map(s => s.key);
    expect(keys).toEqual(['procurement_intake', 'risk_assessment', 'final_approval']);
  });
  test('staffing vendor with personal data: Legal and HR steps added', () => {
    const keys = rules.requiredSteps({ annualValueCAD: 80000, isStaffing: true, handlesPersonalData: true }).map(s => s.key);
    expect(keys).toEqual(['procurement_intake', 'risk_assessment', 'legal_review', 'hr_contingent_worker_setup', 'final_approval']);
  });
});

describe('onboarding workflow', () => {
  const newCase = { vendorName: 'Fabrikam Staffing', category: 'Staffing', annualValueCAD: 80000, isStaffing: true, handlesPersonalData: true };
  const step = (c, key) => c.steps.find(s => s.StepKey === key).StepId;
  const act = (who, c, key, decision = 'approve') =>
    request(app).post(`/api/onboarding/${c.CaseId}/steps/${step(c, key)}`).set(as(who)).send({ decision });

  test('viewer cannot open a case', async () => {
    await request(app).post('/api/onboarding').set(as('viewer')).send(newCase).expect(403);
  });
  test('invalid case body → 400', async () => {
    await request(app).post('/api/onboarding').set(as('admin')).send({ vendorName: 'X' }).expect(400);
  });
  test('full happy path with role checks and separation of duties', async () => {
    let res = await request(app).post('/api/onboarding').set(as('admin')).send(newCase).expect(201);
    const c = res.body;
    expect(c.RiskTier).toBe('High');
    expect(c.AiSummary).toBe('AI brief');

    await act('legal', c, 'legal_review').expect(409);                 // out of order
    await act('analyst', c, 'procurement_intake').expect(200);
    await act('analyst', c, 'risk_assessment').expect(200);
    await act('hr', c, 'legal_review').expect(403);                    // wrong team
    await act('legal', c, 'legal_review').expect(200);
    await act('legal', c, 'hr_contingent_worker_setup').expect(403);   // wrong team
    await act('hr', c, 'hr_contingent_worker_setup').expect(200);
    await act('admin', c, 'final_approval').expect(403);               // creator cannot approve
    res = await act('admin2', c, 'final_approval').expect(200);
    expect(res.body.Status).toBe('Approved');
    expect(notified.at(-1)).toMatch(/onboarding approved for Fabrikam Staffing/);
    await act('admin2', c, 'final_approval').expect(409);              // already closed
  });
  test('a rejection closes the case', async () => {
    const c = (await request(app).post('/api/onboarding').set(as('analyst')).send({ ...newCase, vendorName: 'Shady Co' }).expect(201)).body;
    const res = await act('analyst', c, 'procurement_intake', 'reject').expect(200);
    expect(res.body.Status).toBe('Rejected');
  });
  test('case is still created when the AI service is down', async () => {
    aiUp = false;
    const res = await request(app).post('/api/onboarding').set(as('analyst')).send({ ...newCase, vendorName: 'Offline Co' }).expect(201);
    expect(res.body.AiSummary).toMatch(/AI brief unavailable/);
  });
  test('Legal and HR can list cases', async () => {
    const res = await request(app).get('/api/onboarding').set(as('hr')).expect(200);
    expect(res.body.length).toBeGreaterThan(0);
  });
  test('unknown case → 404', async () => {
    await request(app).get('/api/onboarding/999').set(as('legal')).expect(404);
  });
});
