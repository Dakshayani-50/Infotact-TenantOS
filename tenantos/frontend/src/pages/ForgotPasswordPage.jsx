import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import { forgotPassword } from '../services/authService';
import { USE_MOCK } from '../constants';
import { getErrorMessage, getFieldErrors } from '../utils/format';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { message, devResetLink? }

  const submit = async (e) => {
    e.preventDefault();
    const value = email.trim();
    if (!value) return setError('Email is required.');
    if (!/^\S+@\S+\.\S+$/.test(value)) return setError('Enter a valid email address.');

    setBusy(true);
    setError('');
    try {
      const res = await forgotPassword({ email: value });
      setResult(res.data);
    } catch (err) {
      setError(getFieldErrors(err).email || getErrorMessage(err, 'Could not send the reset link. Please try again.'));
    }
    setBusy(false);
  };

  if (result) {
    return (
      <AuthLayout title="Check your email" subtitle="Password reset instructions are on their way.">
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <span>{result.message}</span>
        </div>

        {/* Sample mode cannot send email, so the link is shown here. Never shown for a real backend unless it returns one. */}
        {result.devResetLink && (
          <div className="reset-link-box">
            <strong>{USE_MOCK ? 'Sample mode: no email is sent.' : 'Development only.'} Open your reset link:</strong>
            <a href={result.devResetLink}>{result.devResetLink}</a>
          </div>
        )}

        <p className="auth-foot"><Link to="/login" className="link-btn"><ArrowLeft size={13} style={{ verticalAlign: -2 }} /> Back to sign in</Link></p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your account email and we will send you a link to reset it.">
      <form onSubmit={submit} noValidate style={{ display: 'grid', gap: 18 }}>
        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}
        <div className="field">
          <label htmlFor="fp-email">Email address</label>
          <div className="input-wrap">
            <Mail size={17} className="lead" />
            <input id="fp-email" type="email" autoComplete="username" autoFocus className={`input ${error ? 'has-error' : ''}`} placeholder="you@company.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} />
          </div>
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ height: 42, width: '100%' }}>
          {busy && <span className="spinner" />}
          {busy ? 'Sending…' : 'Send reset link'}
        </button>
      </form>

      {USE_MOCK && (
        <div className="demo-box">
          <strong>Sample data mode</strong>
          Enter <code>admin@tenantos.io</code> to try it. No real email is sent; the reset link will appear on the next screen.
        </div>
      )}

      <p className="auth-foot"><Link to="/login" className="link-btn"><ArrowLeft size={13} style={{ verticalAlign: -2 }} /> Back to sign in</Link></p>
    </AuthLayout>
  );
}