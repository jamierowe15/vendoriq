// SPDX-License-Identifier: MIT
// Policy copilot (AI Suite): answers from Procurement, HR and Legal policy documents only, with sources.
import { useState } from 'react';
import { api } from '../api.js';

const EXAMPLES = [
  'How many bids do I need for a 150,000 dollar purchase?',
  'When must a contract worker complete a background check?',
  'Who approves a liability cap below 12 months of fees?',
  'How often are high-risk vendors reassessed?'
];

export default function PolicyCopilot() {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);

  async function ask(q) {
    setBusy(true);
    try {
      const r = await api('/api/ai/copilot', { method: 'POST', body: JSON.stringify({ question: q }) });
      setHistory(h => [...h, { q, ...r }]);
    } catch (err) {
      setHistory(h => [...h, { q, answer: `Error: ${err.message}`, citations: [] }]);
    } finally { setBusy(false); setQuestion(''); }
  }

  return (
    <section>
      <h2>Policy copilot</h2>
      <p className="muted">Answers only from Procurement, HR (contingent workforce), Legal and third-party risk policies, and shows its sources.</p>
      <div className="examples">
        {EXAMPLES.map(e => <button key={e} className="secondary" onClick={() => ask(e)} disabled={busy}>{e}</button>)}
      </div>
      {history.map((h, i) => (
        <div key={i} className="turn">
          <p><strong>You:</strong> {h.q}</p>
          <p className="answer"><strong>Copilot:</strong> {h.answer}</p>
          {h.citations?.length > 0 && <p className="muted">Sources: {h.citations.join(', ')}</p>}
          {h.redacted?.length > 0 && <p className="muted">Personal data removed before the AI saw it: {h.redacted.join(', ')}</p>}
          {h.degraded && <p className="muted">Reduced mode: the AI model is unavailable, showing matching policy sections.</p>}
        </div>
      ))}
      <form className="ask" onSubmit={e => { e.preventDefault(); if (question.trim()) ask(question); }}>
        <input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask a policy question" disabled={busy} />
        <button type="submit" disabled={busy}>{busy ? 'Thinking…' : 'Ask'}</button>
      </form>
    </section>
  );
}
