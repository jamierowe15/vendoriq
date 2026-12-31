// SPDX-License-Identifier: MIT
// Microsoft Entra ID sign-in for the Legal portal, using the same app registrations as the React app.
// The token's roles are checked by the Express API; this service only obtains and attaches the token.
import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { InteractionRequiredAuthError, PublicClientApplication } from '@azure/msal-browser';
import { from, switchMap } from 'rxjs';

export interface PortalConfig { tenantId: string; spaClientId: string; apiClientId: string; apiUrl: string; }
const DEMO_KEY = 'vendoriq-demo'; // shared with the React app (same site in Azure)

@Injectable({ providedIn: 'root' })
export class AuthService {
  config: PortalConfig = { tenantId: '', spaClientId: '', apiClientId: '', apiUrl: '' };
  configured = false;
  readonly signedIn = signal(false);
  readonly demo = signal(false);
  readonly userName = signal('');
  private msal?: PublicClientApplication;

  async init(): Promise<void> {
    try { this.demo.set(sessionStorage.getItem(DEMO_KEY) === '1'); } catch { /* storage blocked */ }
    try {
      const res = await fetch('config.json', { cache: 'no-store' });
      if (res.ok) this.config = { ...this.config, ...(await res.json()) };
    } catch { /* no config: demo only */ }
    this.configured = Boolean(this.config.tenantId && this.config.spaClientId && this.config.apiClientId);
    if (!this.configured) return;

    this.msal = new PublicClientApplication({
      auth: {
        clientId: this.config.spaClientId,
        authority: `https://login.microsoftonline.com/${this.config.tenantId}`,
        redirectUri: `${window.location.origin}/legal/`
      },
      cache: { cacheLocation: 'sessionStorage' }
    });
    await this.msal.initialize();
    const result = await this.msal.handleRedirectPromise();
    const account = result?.account ?? this.msal.getAllAccounts()[0];
    if (account) {
      this.msal.setActiveAccount(account);
      this.signedIn.set(true);
      this.userName.set(account.name ?? account.username);
    }
  }

  private get scopes() { return [`api://${this.config.apiClientId}/access_as_user`]; }

  login(): void { this.msal?.loginRedirect({ scopes: this.scopes }); }
  logout(): void { this.msal?.logoutRedirect({ postLogoutRedirectUri: `${window.location.origin}/legal/` }); }
  startDemo(): void { sessionStorage.setItem(DEMO_KEY, '1'); this.demo.set(true); }
  endDemo(): void { sessionStorage.removeItem(DEMO_KEY); this.demo.set(false); }

  url(path: string): string { return `${this.config.apiUrl}${path}`; }

  async headers(): Promise<Record<string, string>> {
    if (this.demo()) return { 'X-Demo-Mode': '1' };
    const account = this.msal?.getActiveAccount();
    if (!this.msal || !account) return {};
    try {
      const { accessToken } = await this.msal.acquireTokenSilent({ scopes: this.scopes, account });
      return { Authorization: `Bearer ${accessToken}` };
    } catch (err) {
      if (err instanceof InteractionRequiredAuthError) await this.msal.acquireTokenRedirect({ scopes: this.scopes });
      throw err;
    }
  }
}

// Adds the bearer token (or demo header) to every call to the VendorIQ API.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  if (!req.url.includes('/api/')) return next(req);
  return from(auth.headers()).pipe(switchMap(h => next(req.clone({ setHeaders: h }))));
};
