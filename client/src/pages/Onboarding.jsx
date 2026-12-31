// SPDX-License-Identifier: MIT
// Vendor onboarding workflow (AI Suite). Business rules decide which teams sign off; the AI adds a
// brief and due-diligence questions. Buttons only appear for the current step's team, and the API
// enforces the same rules (order, role, separation of duties).
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { ROLES } from '../authConfig.js';

const TEAM_ROLES = {
  Procurement: [ROLES.ADMIN, ROLES.ANALYST],
  Risk: [ROLES.ADMIN, ROLES.ANALYST],
  Legal: [ROLES.ADMIN, ROLES.LEGAL],
  HR: [ROLES.ADMIN, ROLES.HR],
  Approver: [ROLES.ADMIN]
};
const EMPTY = { vendorName: '', category: '', annualValueCAD: '', isStaffing: false, handlesPersonalData: false, outsideCanada: false };

export default function Onboarding({ roles, canEdit }) {
  const [cases, setCases] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api('/api/onboarding').then(setCases).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  async function open(id) {
    setError('');
    try { setSelected(await api(`/api/onboarding/${id}`)); } catch (e) { setError(e.message); }
  }

  async function create(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const c = await api('/api/onboarding', { method: 'POST', body: JSON.stringify({ ...form, annualValueCAD: Number(form.annualValueCAD) }) });
      setForm(EMPTY); setSelected(c); load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  async function decide(step, decision) {
    setBusy(true); setError('');
    try {
      const c = await api(`/api/onboarding/${selected.CaseId}/steps/${step.StepId}`, {
        method: 'POST', body: JSON.stringify({ decision, ...(notes ? { notes } : {}) })
      });
      setSelected(c); setNotes(''); load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  const current = selected?.Status === 'In Progress' ? selected.steps.find(s => s.Status === 'Pending') : null;
  const canAct = current && roles.some(r => TEAM_ROLES[current.Team].includes(r));
  const set = k => e => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <section>
      <h2>Vendor onboarding</h2>
      <p className="muted">Procurement opens a case. Rules decide which teams must sign off; the AI adds a brief and questions for the vendor.</p>
      {error && <p className="error">{error}</p>}
      <table>
        <thead><tr><th>Vendor</th><th>Value (CAD)</th><th>Risk</th><th>Status</th><th>Waiting on</th></tr></thead>
        <tbody>
          {cases.map(c => (
            <tr key={c.CaseId} className={selected?.CaseId === c.CaseId ? 'selected' : ''}>
              <td><button className="link" onClick={() => open(c.CaseId)}>{c.VendorName}</button></td>
              <td>{Number(c.AnnualValueCAD).toLocaleString()}</td>
              <td className={`risk-${c.RiskTier.toLowerCase()}`}>{c.RiskTier}</td>
              <td>{c.Status}</td>
              <td>{c.Status === 'In Progress' ? `${c.CurrentTeam}: ${c.CurrentStep}` : '—'}</td>
            </tr>
          ))}
          {!cases.length && <tr><td colSpan="5">No onboarding cases yet.</td></tr>}
        </tbody>
      </table>

      {selected && (
        <div className="panel">
          <h3>{selected.VendorName} <span className={`risk-${selected.RiskTier.toLowerCase()}`}>{selected.RiskTier} risk</span> · {selected.Status}</h3>
          <p><strong>AI brief:</strong> {selected.AiSummary}</p>
          {selected.AiQuestions?.length > 0 && (
            <><strong>Questions for the vendor</strong><ul>{selected.AiQuestions.map(q => <li key={q}>{q}</li>)}</ul></>
          )}
          <ol className="steps">
            {selected.steps.map(s => (
              <li key={s.StepId} className={`step step-${s.Status.toLowerCase()}`}>
                <strong>{s.Team}</strong>: {s.Label} <span className="muted">({s.Reason})</span> — {s.Status}
                {s.CompletedBy && <span className="muted"> by {s.CompletedBy}</span>}
              </li>
            ))}
          </ol>
          {canAct && (
            <div className="actions">
              <input placeholder="Notes (optional)" value={notes} onChange={e => setNotes(e.target.value)} maxLength={500} />
              <button disabled={busy} onClick={() => decide(current, 'approve')}>Approve: {current.Label}</button>
              <button className="danger" disabled={busy} onClick={() => decide(current, 'reject')}>Reject</button>
            </div>
          )}
          {current && !canAct && <p className="muted">Waiting on the {current.Team} team.</p>}
        </div>
      )}

      {canEdit && (
        <form className="form" onSubmit={create}>
          <h3>Open a new case</h3>
          <label>Vendor name<input value={form.vendorName} onChange={set('vendorName')} required minLength={2} /></label>
          <label>Category<input value={form.category} onChange={set('category')} required minLength={2} /></label>
          <label>Annual value (CAD)<input type="number" min="0" value={form.annualValueCAD} onChange={set('annualValueCAD')} required /></label>
          <label className="check"><input type="checkbox" checked={form.isStaffing} onChange={set('isStaffing')} /> Staffing vendor (supplies contract workers)</label>
          <label className="check"><input type="checkbox" checked={form.handlesPersonalData} onChange={set('handlesPersonalData')} /> Will handle personal data</label>
          <label className="check"><input type="checkbox" checked={form.outsideCanada} onChange={set('outsideCanada')} /> Data or services outside Canada</label>
          <button disabled={busy}>{busy ? 'Creating…' : 'Open case'}</button>
        </form>
      )}
    </section>
  );
}
