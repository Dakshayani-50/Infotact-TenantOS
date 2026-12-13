import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, BarChart3, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck, Building2 } from 'lucide-react';
import Logo from '../components/common/Logo';
import ProviderButtons from '../components/auth/ProviderButtons';
import SampleProviderDialog from '../components/auth/SampleProviderDialog';
import { useAuth } from '../context/AuthContext';
import { oauthStartUrl } from '../services/authService';
import { USE_MOCK } from '../constants';
import { getErrorMessage } from '../utils/format';

const validate = ({ email, password }) => {
  const errors = {};
  if (!email.trim()) errors.email = 'Email is required.';
  else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';
  else if (password.length < 6) errors.password = 'Password must be at least 6 characters.';
  return errors;
};

export default function LoginPage() {
  const { login, loginWithProvider } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [provider, setProvider] = useState(null); // NEW: provider whose sample dialog is open
  const notice = location.state?.notice; // NEW: "Password updated" message after a reset

  const change = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
    setServerError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setServerError('');
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Login failed. Please try again.'));
      setBusy(false);
    }
  };

  // NEW: Google / Microsoft buttons
  const chooseProvider = (name) => {
    setServerError('');
    if (USE_MOCK) setProvider(name); // sample mode: simulated account picker
    else window.location.assign(oauthStartUrl(name)); // live mode: backend redirect (added later)
  };

  const submitProvider = async (email) => {
    await loginWithProvider(provider, email); // throws on rejection, the dialog shows the message
    setProvider(null);
    navigate(location.state?.from || '/dashboard', { replace: true });
  };

  const fillDemo = () => {
    setForm({ email: 'admin@tenantos.io', password: 'Admin@123' });
    setErrors({});
    setServerError('');
  };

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
          <h1>Super Admin sign in</h1>
          <p>Enter your platform administrator credentials.</p>

          <form onSubmit={submit} noValidate>
            {notice && (
              <div className="alert alert-success" role="status">
                <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                <span>{notice}</span>
              </div>
            )}
            {serverError && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{serverError}</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="email">Email address</label>
              <div className="input-wrap">
                <Mail size={17} className="lead" />
                <input id="email" name="email" type="email" autoComplete="username" className={`input ${errors.email ? 'has-error' : ''}`} placeholder="you@company.com" value={form.email} onChange={change} />
              </div>
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="field">
              <div className="label-row">
                <label htmlFor="password">Password</label>
                <Link to="/forgot-password" className="link-btn">Forgot password?</Link>
              </div>
              <div className="input-wrap has-trail">
                <Lock size={17} className="lead" />
                <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" className={`input ${errors.password ? 'has-error' : ''}`} placeholder="Enter your password" value={form.password} onChange={change} />
                <button type="button" className="btn btn-icon btn-ghost trail" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy && <span className="spinner" />}
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <ProviderButtons onSelect={chooseProvider} disabled={busy} />

          {USE_MOCK && (
            <div className="demo-box">
              <strong>Sample data mode</strong>
              Use <code>admin@tenantos.io</code> / <code>Admin@123</code>. These are sample credentials, not a real account.
              <div><button type="button" className="btn btn-sm" onClick={fillDemo}>Fill sample credentials</button></div>
            </div>
          )}
        </div>
      </section>

      {provider && <SampleProviderDialog provider={provider} onCancel={() => setProvider(null)} onSubmit={submitProvider} />}
    </div>
  );
}