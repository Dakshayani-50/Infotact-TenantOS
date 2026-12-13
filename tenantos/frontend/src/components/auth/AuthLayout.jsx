import { BarChart3, Building2, ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo';

// Shared two-column layout for Login, Forgot password and Reset password.
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="login-page">
      <section className="login-hero">
        <Logo subtitle={false} />
        <div className="hero-copy">
          <h2>One console for your entire tenant ecosystem.</h2>
          <p>Monitor organizations, manage access and keep a full audit trail from a single, secure platform dashboard.</p>
          <div className="hero-points">
            <div><Building2 size={20} /> Manage every tenant organization</div>
            <div><BarChart3 size={20} /> Platform-wide growth analytics</div>
            <div><ShieldCheck size={20} /> Audited, role-restricted access</div>
          </div>
        </div>
        <div className="hero-foot">© {new Date().getFullYear()} TenantOS. Platform administration.</div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-mobile-logo"><Logo subtitle={false} /></div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}