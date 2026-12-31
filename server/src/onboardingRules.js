// SPDX-License-Identifier: MIT
// Vendor onboarding business rules. These are controls, so they live in code (tested and audited),
// not in a prompt. The AI only writes a summary and questions on top of these decisions.
import { ROLES } from './middleware/auth.js';

export function riskTier({ annualValueCAD, handlesPersonalData, outsideCanada, isStaffing }) {
  let score = 0;
  if (annualValueCAD >= 250000) score += 30;
  else if (annualValueCAD >= 25000) score += 15;
  if (handlesPersonalData) score += 25;
  if (outsideCanada) score += 20;
  if (isStaffing) score += 10;
  return score >= 50 ? 'High' : score >= 25 ? 'Medium' : 'Low';
}

export function requiredSteps(c) {
  const steps = [
    { key: 'procurement_intake', team: 'Procurement', label: 'Procurement intake and quotes check', reason: 'Every new vendor' }
  ];
  steps.push({
    key: 'risk_assessment', team: 'Risk', label: 'Third-party risk assessment',
    reason: c.handlesPersonalData ? 'Handles personal data: security review and SOC 2 report required' : 'Every new vendor'
  });
  const legalReasons = [];
  if (c.annualValueCAD >= 25000) legalReasons.push('value of 25,000 CAD or more');
  if (c.handlesPersonalData) legalReasons.push('personal data');
  if (c.outsideCanada) legalReasons.push('data or services outside Canada');
  if (legalReasons.length) {
    steps.push({ key: 'legal_review', team: 'Legal', label: 'Legal contract review', reason: legalReasons.join('; ') });
  }
  if (c.isStaffing) {
    steps.push({ key: 'hr_contingent_worker_setup', team: 'HR', label: 'HR contingent-worker setup and background checks', reason: 'Staffing vendor supplies workers' });
  }
  steps.push({ key: 'final_approval', team: 'Approver', label: 'Final approval', reason: 'Separation of duties: not the case creator' });
  return steps.map((s, i) => ({ ...s, seq: i + 1 }));
}

// Who may complete a step for each team
export const TEAM_ROLES = {
  Procurement: [ROLES.ADMIN, ROLES.ANALYST],
  Risk: [ROLES.ADMIN, ROLES.ANALYST],
  Legal: [ROLES.ADMIN, ROLES.LEGAL],
  HR: [ROLES.ADMIN, ROLES.HR],
  Approver: [ROLES.ADMIN]
};
