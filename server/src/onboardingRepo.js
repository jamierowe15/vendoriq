// SPDX-License-Identifier: MIT
// Data access for the onboarding workflow. Every value is parameterized.
import { getPool, sql } from './db.js';

export async function listCases() {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT c.CaseId, c.VendorName, c.Category, c.AnnualValueCAD, c.RiskTier, c.Status, c.CreatedBy, c.CreatedAt,
           s.Team AS CurrentTeam, s.Label AS CurrentStep
    FROM OnboardingCases c
    OUTER APPLY (SELECT TOP 1 Team, Label FROM OnboardingSteps
                 WHERE CaseId = c.CaseId AND Status = 'Pending' ORDER BY Seq) s
    ORDER BY c.CreatedAt DESC`);
  return result.recordset;
}

export async function getCase(id) {
  const pool = await getPool();
  const result = await pool.request().input('id', sql.Int, id).query(`
    SELECT * FROM OnboardingCases WHERE CaseId = @id;
    SELECT * FROM OnboardingSteps WHERE CaseId = @id ORDER BY Seq;`);
  const [cases, steps] = result.recordsets;
  if (!cases.length) return null;
  const c = cases[0];
  return { ...c, AiQuestions: JSON.parse(c.AiQuestions || '[]'), steps };
}

export async function createCase(c, tier, steps, brief, email) {
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const result = await new sql.Request(tx)
      .input('name', sql.NVarChar, c.vendorName)
      .input('cat', sql.NVarChar, c.category)
      .input('value', sql.Decimal(12, 2), c.annualValueCAD)
      .input('staff', sql.Bit, c.isStaffing)
      .input('pd', sql.Bit, c.handlesPersonalData)
      .input('out', sql.Bit, c.outsideCanada)
      .input('tier', sql.NVarChar, tier)
      .input('summary', sql.NVarChar, brief.summary?.slice(0, 1000) ?? null)
      .input('questions', sql.NVarChar, JSON.stringify(brief.questionsForVendor ?? []).slice(0, 2000))
      .input('by', sql.NVarChar, email)
      .query(`INSERT INTO OnboardingCases (VendorName, Category, AnnualValueCAD, IsStaffing, HandlesPersonalData,
                OutsideCanada, RiskTier, AiSummary, AiQuestions, CreatedBy)
              OUTPUT INSERTED.CaseId
              VALUES (@name, @cat, @value, @staff, @pd, @out, @tier, @summary, @questions, @by)`);
    const caseId = result.recordset[0].CaseId;
    for (const s of steps) {
      await new sql.Request(tx)
        .input('case', sql.Int, caseId).input('seq', sql.Int, s.seq).input('key', sql.NVarChar, s.key)
        .input('team', sql.NVarChar, s.team).input('label', sql.NVarChar, s.label).input('reason', sql.NVarChar, s.reason)
        .query(`INSERT INTO OnboardingSteps (CaseId, Seq, StepKey, Team, Label, Reason)
                VALUES (@case, @seq, @key, @team, @label, @reason)`);
    }
    await tx.commit();
    return caseId;
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

export async function completeStep(stepId, status, email, notes) {
  const pool = await getPool();
  await pool.request()
    .input('id', sql.Int, stepId).input('status', sql.NVarChar, status)
    .input('by', sql.NVarChar, email).input('notes', sql.NVarChar, notes ?? null)
    .query(`UPDATE OnboardingSteps SET Status = @status, CompletedBy = @by, CompletedAt = SYSUTCDATETIME(), Notes = @notes
            WHERE StepId = @id AND Status = 'Pending'`);
}

export async function setCaseStatus(caseId, status) {
  const pool = await getPool();
  await pool.request().input('id', sql.Int, caseId).input('status', sql.NVarChar, status)
    .query('UPDATE OnboardingCases SET Status = @status WHERE CaseId = @id');
}
