// SPDX-License-Identifier: MIT
import { label, legalQueue, legalStepPending, sortByRisk, CaseDetail, CaseSummary, Clause } from './legal';

describe('legal helpers', () => {
  it('formats clause types for display', () => {
    expect(label('limitation_of_liability')).toBe('Limitation of liability');
  });

  it('puts high-risk clauses first', () => {
    const clauses: Clause[] = [
      { type: 'governing_law', text: '', risk: 'low' },
      { type: 'indemnification', text: '', risk: 'high' },
      { type: 'auto_renewal', text: '', risk: 'medium' }
    ];
    expect(sortByRisk(clauses).map(c => c.risk)).toEqual(['high', 'medium', 'low']);
  });

  it('keeps only open cases waiting on Legal', () => {
    const cases: CaseSummary[] = [
      { CaseId: 1, VendorName: 'A', RiskTier: 'High', Status: 'In Progress', CurrentTeam: 'Legal', CurrentStep: 'Legal contract review' },
      { CaseId: 2, VendorName: 'B', RiskTier: 'Low', Status: 'In Progress', CurrentTeam: 'Risk', CurrentStep: 'Risk' },
      { CaseId: 3, VendorName: 'C', RiskTier: 'Low', Status: 'Approved', CurrentTeam: null, CurrentStep: null }
    ];
    expect(legalQueue(cases).map(c => c.CaseId)).toEqual([1]);
  });

  it('shows the Legal buttons only while the Legal step is next', () => {
    const base = { CaseId: 1, VendorName: 'A', RiskTier: 'High', CurrentTeam: null, CurrentStep: null, AiSummary: '', AiQuestions: [] };
    const step = (Team: string, Status: string) => ({ StepId: 1, Seq: 1, Team, Label: '', Reason: '', Status, CompletedBy: null });
    const waitingOnLegal: CaseDetail = { ...base, Status: 'In Progress', steps: [step('Legal', 'Pending'), step('HR', 'Pending')] };
    const waitingOnHr: CaseDetail = { ...base, Status: 'In Progress', steps: [step('Legal', 'Done'), step('HR', 'Pending')] };
    expect(legalStepPending(waitingOnLegal)).toBe(true);
    expect(legalStepPending(waitingOnHr)).toBe(false);
  });
});
