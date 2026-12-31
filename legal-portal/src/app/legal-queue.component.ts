// SPDX-License-Identifier: MIT
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from './auth.service';
import { CaseDetail, CaseSummary, legalQueue, legalStepPending } from './legal';

@Component({
  selector: 'app-legal-queue',
  imports: [FormsModule],
  template: `
    <p class="muted">Onboarding cases waiting for a Legal contract review. Only Legal reviewers (or Admins) can sign off.</p>
    @if (error()) { <p class="error">{{ error() }}</p> }
    <table>
      <thead><tr><th>Vendor</th><th>Risk</th><th>Step</th></tr></thead>
      <tbody>
        @for (c of queue(); track c.CaseId) {
          <tr><td><button class="secondary" (click)="open(c.CaseId)">{{ c.VendorName }}</button></td>
              <td><span class="pill risk-{{ c.RiskTier.toLowerCase() }}">{{ c.RiskTier }}</span></td><td>{{ c.CurrentStep }}</td></tr>
        } @empty { <tr><td colspan="3">Nothing waiting on Legal.</td></tr> }
      </tbody>
    </table>
    @if (selected(); as c) {
      <section class="card">
        <h3>{{ c.VendorName }}</h3>
        <p><strong>AI brief:</strong> {{ c.AiSummary }}</p>
        <ol>
          @for (s of c.steps; track s.StepId) {
            <li>{{ s.Team }}: {{ s.Label }} - {{ s.Status }} <span class="muted">({{ s.Reason }})</span></li>
          }
        </ol>
        @if (legalStepPending(c)) {
          <input [(ngModel)]="notes" placeholder="Review notes (optional)" maxlength="500" />
          <div class="row">
            <button (click)="decide('approve')" [disabled]="busy()">Approve legal review</button>
            <button class="danger" (click)="decide('reject')" [disabled]="busy()">Reject</button>
          </div>
        } @else {
          <p class="muted">Legal review is complete for this case. Status: {{ c.Status }}.</p>
        }
      </section>
    }
  `,
  styles: [`
    .card { border: 1px solid var(--line); border-radius: 8px; padding: 16px; margin-top: 12px; }
    .row { display: flex; gap: 8px; margin-top: 8px; } input { width: 100%; }
  `]
})
export class LegalQueueComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  queue = signal<CaseSummary[]>([]);
  selected = signal<CaseDetail | null>(null);
  error = signal('');
  busy = signal(false);
  notes = '';

  ngOnInit(): void { this.load(); }

  private fail = (e: HttpErrorResponse) => { this.error.set(e.error?.error ?? 'Request failed'); this.busy.set(false); };

  load(): void {
    this.http.get<CaseSummary[]>(this.auth.url('/api/onboarding')).subscribe({ next: c => this.queue.set(legalQueue(c)), error: this.fail });
  }

  open(id: number): void {
    this.error.set('');
    this.http.get<CaseDetail>(this.auth.url(`/api/onboarding/${id}`)).subscribe({ next: c => this.selected.set(c), error: this.fail });
  }

  legalStepPending = legalStepPending;

  decide(decision: 'approve' | 'reject'): void {
    const c = this.selected();
    const step = c?.steps.find(s => s.Status === 'Pending');
    if (!c || !step) return;
    this.busy.set(true);
    const body = { decision, ...(this.notes ? { notes: this.notes } : {}) };
    this.http.post<CaseDetail>(this.auth.url(`/api/onboarding/${c.CaseId}/steps/${step.StepId}`), body).subscribe({
      next: updated => { this.selected.set(updated); this.notes = ''; this.busy.set(false); this.load(); },
      error: this.fail
    });
  }
}
