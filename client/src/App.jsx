// SPDX-License-Identifier: MIT
import { useEffect, useState } from 'react';
import { Routes, Route, NavLink } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { apiRequest, authConfigured, ROLES } from './authConfig.js';
import { api, isDemo, startDemo, endDemo } from './api.js';
import VendorList from './pages/VendorList.jsx';
import VendorDetail from './pages/VendorDetail.jsx';
import VendorForm from './pages/VendorForm.jsx';
import Rfx from './pages/Rfx.jsx';
import Assistant from './pages/Assistant.jsx';
import Onboarding from './pages/Onboarding.jsx';
import PolicyCopilot from './pages/PolicyCopilot.jsx';

const LEGAL_PORTAL = import.meta.env.VITE_LEGAL_PORTAL_URL || '/legal/';

export default function App() {
  const { instance, accounts } = useMsal();
  const demo = isDemo();
  const signedIn = accounts.length > 0 || demo;
  const [me, setMe] = useState(null);
  const [meError, setMeError] = useState('');

  useEffect(() => {
    if (!signedIn) return;
    api('/api/me').then(setMe).catch(e => setMeError(e.message));
  }, [signedIn]);

  // Hiding buttons is only for user experience. The API enforces every rule.
  const roles = me?.roles || [];
  const canEdit = roles.includes(ROLES.ADMIN) || roles.includes(ROLES.ANALYST);
  const isAdmin = roles.includes(ROLES.ADMIN);
  const perms = { canEdit, isAdmin };
  // Legal and HR staff use the AI Suite only; vendor data stays with Procurement roles.
  const procurementUser = !me || roles.some(r => r.startsWith('Procurement.'));

  if (!signedIn) {
    return (
      <div className="container landing">
        <h1>VendorIQ</h1>
        <p>AI-assisted third-party risk and contract management.</p>
        {authConfigured ? (
          <button onClick={() => instance.loginRedirect(apiRequest)}>Sign in with Microsoft</button>
        ) : (
          <p className="error">Sign-in isn't configured yet: fill in client/.env.local (see the lab, Part 4).</p>
        )}
        <button className="secondary" onClick={startDemo}>Try the demo (read-only)</button>
      </div>
    );
  }

  return (
    <div className="container">
      {demo && (
        <div className="demo-banner">
          Demo mode: read-only sample data. Writes are blocked by role-based access control.
          <button onClick={endDemo}>Exit demo</button>
        </div>
      )}
      <header>
        <h1>VendorIQ</h1>
        <nav>
          {procurementUser && <NavLink to="/" end>Vendors</NavLink>}
          {procurementUser && <NavLink to="/rfx">RFx</NavLink>}
          {procurementUser && <NavLink to="/assistant">Assistant</NavLink>}
          <NavLink to={procurementUser ? '/onboarding' : '/'} end>Onboarding</NavLink>
          <NavLink to="/copilot">Policy copilot</NavLink>
          <a href={LEGAL_PORTAL}>Legal review</a>
          {canEdit && <NavLink to="/vendors/new">Add vendor</NavLink>}
        </nav>
        <div className="user">
          {me ? <>{me.name} <span className="role">{roles.map(r => r.replace('Procurement.', '').replace('.Reviewer', '').replace('.Coordinator', ' Coordinator')).join(', ') || 'no role'}</span></> : meError ? <span className="error">{meError}</span> : '…'}
          {!demo && <button className="secondary" onClick={() => instance.logoutRedirect()}>Sign out</button>}
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={procurementUser ? <VendorList /> : <Onboarding roles={roles} canEdit={canEdit} />} />
          <Route path="/onboarding" element={<Onboarding roles={roles} canEdit={canEdit} />} />
          <Route path="/copilot" element={<PolicyCopilot />} />
          <Route path="/vendors/:id" element={<VendorDetail perms={perms} />} />
          {canEdit && <Route path="/vendors/new" element={<VendorForm />} />}
          {canEdit && <Route path="/vendors/:id/edit" element={<VendorForm />} />}
          <Route path="/rfx" element={<Rfx perms={perms} />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </div>
  );
}
