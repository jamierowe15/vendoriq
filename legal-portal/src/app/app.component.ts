// SPDX-License-Identifier: MIT
import { Component, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';
import { ClauseReviewComponent } from './clause-review.component';
import { LegalQueueComponent } from './legal-queue.component';

@Component({
  selector: 'app-root',
  imports: [ClauseReviewComponent, LegalQueueComponent],
  template: `
    <div class="container">
      <header>
        <h1>VendorIQ <span>Legal review</span></h1>
        <nav>
          <button [class.secondary]="tab() !== 'review'" (click)="tab.set('review')">Clause review</button>
          <button [class.secondary]="tab() !== 'queue'" (click)="tab.set('queue')">Legal queue</button>
          <a href="/">Back to VendorIQ</a>
        </nav>
        <div class="user">
          @if (auth.demo()) { Demo visitor <button class="secondary" (click)="auth.endDemo()">Exit demo</button> }
          @else if (auth.signedIn()) { {{ auth.userName() }} <button class="secondary" (click)="auth.logout()">Sign out</button> }
        </div>
      </header>
      <main>
        @if (auth.signedIn() || auth.demo()) {
          @if (tab() === 'review') { <app-clause-review /> } @else { <app-legal-queue /> }
        } @else {
          <section class="landing">
            <p>Sign in with your VendorIQ account. Legal reviewers, Admins and Procurement staff can use clause review.</p>
            @if (auth.configured) { <button (click)="auth.login()">Sign in with Microsoft</button> }
            @else { <p class="error">Sign-in isn't configured: fill in public/config.json (see docs/ai-suite/SETUP.md).</p> }
            <button class="secondary" (click)="auth.startDemo()">Try the demo (read-only)</button>
          </section>
        }
      </main>
    </div>
  `,
  styles: [`
    .container { max-width: 1040px; margin: 0 auto; padding: 24px; }
    header { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; padding-bottom: 16px; margin-bottom: 24px; border-bottom: 2px solid var(--navy); }
    h1 { color: var(--navy); margin: 0; font-size: 1.6rem; } h1 span { font-weight: 400; }
    nav { display: flex; gap: 10px; flex: 1; align-items: center; } nav a { color: var(--navy); }
    .user { display: flex; gap: 10px; align-items: center; font-size: .9rem; }
    main { background: #fff; border: 1px solid var(--line); border-radius: 8px; padding: 24px; }
    .landing { display: flex; flex-direction: column; gap: 12px; max-width: 480px; }
  `]
})
export class AppComponent {
  auth = inject(AuthService);
  tab = signal<'review' | 'queue'>('review');
}
