// SPDX-License-Identifier: MIT
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from './auth.service';
import { ClauseReview, label, sortByRisk } from './legal';

const SAMPLE = `This Agreement will automatically renew for successive one-year terms unless either party gives notice.
The Supplier's total liability shall not exceed the fees paid in the three months preceding the claim.
The Customer shall indemnify the Supplier against all third-party claims.
Customer data may be stored and processed outside Canada in Supplier data centres.
The Supplier may subcontract any part of the services without consent.`;

@Component({
  selector: 'app-clause-review',
  imports: [FormsModule],
  template: `
    <p class="muted">Paste a vendor contract. The AI flags key clauses, rates their risk against the contract standards
      playbook, and lists standard clauses that are missing.</p>
    <textarea [(ngModel)]="text" rows="8" aria-label="Contract text"></textarea>
    <div class="row">
      <button (click)="review()" [disabled]="busy()">{{ busy() ? 'Reviewing…' : 'Review contract' }}</button>
      <span class="muted">{{ text.length.toLocaleString() }} / 50,000 characters</span>
    </div>
    @if (error()) { <p class="error">{{ error() }}</p> }
    @if (result(); as r) {
      <section class="card">
        @if (r.degraded) { <p class="banner">Reduced mode: the AI model is unavailable, so rule-based screening was used.</p> }
        <p class="rec" [class.alert]="r.recommendation !== 'Standard review'">{{ r.recommendation }}
          ({{ r.highRiskCount }} high-risk clause{{ r.highRiskCount === 1 ? '' : 's' }})</p>
        @if (r.missingStandardClauses.length) {
          <p><strong>Missing standard clauses:</strong> {{ missing(r) }}</p>
        }
        <table>
          <thead><tr><th>Clause</th><th>Risk</th><th>Text</th></tr></thead>
          <tbody>
            @for (c of sorted(r); track c.type) {
              <tr><td>{{ label(c.type) }}</td><td><span class="pill risk-{{ c.risk }}">{{ c.risk }}</span></td><td>{{ c.text }}</td></tr>
            }
          </tbody>
        </table>
        <p class="muted">{{ r.disclaimer }} Prompt version {{ r.promptVersion }}.</p>
      </section>
    }
  `,
  styles: [`
    textarea { width: 100%; }
    .row { display: flex; gap: 12px; align-items: center; margin: 8px 0; }
    .card { border: 1px solid var(--line); border-radius: 8px; padding: 16px; margin-top: 12px; }
    .rec { font-weight: 600; } .rec.alert { color: var(--red); }
    .banner { background: #fff4ce; padding: 8px; border-radius: 6px; }
  `]
})
export class ClauseReviewComponent {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  text = SAMPLE;
  busy = signal(false);
  error = signal('');
  result = signal<ClauseReview | null>(null);
  label = label;

  sorted = (r: ClauseReview) => sortByRisk(r.clauses);
  missing = (r: ClauseReview) => r.missingStandardClauses.map(label).join(', ');

  review(): void {
    this.busy.set(true);
    this.error.set('');
    this.http.post<ClauseReview>(this.auth.url('/api/ai/clause-review'), { text: this.text }).subscribe({
      next: r => { this.result.set(r); this.busy.set(false); },
      error: (e: HttpErrorResponse) => { this.error.set(e.error?.error ?? 'Review failed'); this.busy.set(false); }
    });
  }
}
