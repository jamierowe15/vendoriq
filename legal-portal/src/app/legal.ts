// SPDX-License-Identifier: MIT
// Types and small pure helpers for the Legal portal (unit tested in legal.spec.ts).
export type Risk = 'low' | 'medium' | 'high';
export interface Clause { type: string; text: string; risk: Risk; }
export interface ClauseReview {
  clauses: Clause[]; highRiskCount: number; missingStandardClauses: string[];
  recommendation: string; degraded: boolean; promptVersion: string; disclaimer: string;
}
export interface CaseSummary { CaseId: number; VendorName: string; RiskTier: string; Status: string; CurrentTeam: string | null; CurrentStep: string | null; }
export interface Step { StepId: number; Seq: number; Team: string; Label: string; Reason: string; Status: string; CompletedBy: string | null; }
export interface CaseDetail extends CaseSummary { AiSummary: string; AiQuestions: string[]; steps: Step[]; }

export const label = (type: string) => type.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());

export const sortByRisk = (clauses: Clause[]): Clause[] => {
  const order: Record<Risk, number> = { high: 0, medium: 1, low: 2 };
  return [...clauses].sort((a, b) => order[a.risk] - order[b.risk]);
};

export const legalQueue = (cases: CaseSummary[]) =>
  cases.filter(c => c.Status === 'In Progress' && c.CurrentTeam === 'Legal');

// True only while the case is open and its next pending step belongs to Legal.
export const legalStepPending = (c: CaseDetail): boolean =>
  c.Status === 'In Progress' && c.steps.find(s => s.Status === 'Pending')?.Team === 'Legal';
