import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import { resetPassword } from '../services/authService';
import { getErrorMessage, getFieldErrors } from '../utils/format';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!token) {
    return (
      <AuthLayout title="Reset link not valid" subtitle="This page needs the link from your reset email.">
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>The reset link is missing or incomplete. Request a new one to continue.</span>
        </div>
        <p className="auth-foot"><Link to="/forgot-password" className="link-btn">Request a new reset link</Link></p>
      </AuthLayout>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.password.length < 8) er.password = 'Use at least 8 characters.';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) er.password = 'Include at least one letter and one number.';
    if (form.confirm !== form.password) er.confirm = 'Passwords do not match.';
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    setServerError('');
    try {
      await resetPassword({ token, password: form.password });
      navigate('/login', { replace: true, state: { notice: 'Your password has been updated. Sign in with your new password.' } });
    } catch (err) {
      const fe = getFieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setServerError(getErrorMessage(err, 'Could not reset the password. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password you do not use anywhere else.">
      <form onSubmit={submit} noValidate style={{ display: 'grid', gap: 18 }}>
        {serverError && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{serverError} <Link to="/forgot-password" className="link-btn">Request a new link</Link></span>
          </div>
        )}

        <div className="field">
          <label htmlFor="rp-password">New password</label>
          <div className="input-wrap has-trail">
            <Lock size={17} className="lead" />
            <input id="rp-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" autoFocus className={`input ${errors.password ? 'has-error' : ''}`} value={form.password} onChange={(e) => { setForm({ ...form, password: e.target.value }); setErrors({ ...errors, password: undefined }); }} />
            <button type="button" className="btn btn-icon btn-ghost trail" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {errors.password ? <span className="field-error">{errors.password}</span> : <span className="field-hint">At least 8 characters, with letters and numbers.</span>}
        </div>

        <div className="field">
          <label htmlFor="rp-confirm">Confirm new password</label>
          <div className="input-wrap">
            <Lock size={17} className="lead" />
            <input id="rp-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" className={`input ${errors.confirm ? 'has-error' : ''}`} value={form.confirm} onChange={(e) => { setForm({ ...form, confirm: e.target.value }); setErrors({ ...errors, confirm: undefined }); }} />
          </div>
          {errors.confirm && <span className="field-error">{errors.confirm}</span>}
        </div>

        <button className="btn btn-primary" type="submit" disabled={busy} style={{ height: 42, width: '100%' }}>
          {busy && <span className="spinner" />}
          {busy ? 'Updating…' : 'Update password'}
        </button>
      </form>
      <p className="auth-foot"><Link to="/login" className="link-btn">Back to sign in</Link></p>
    </AuthLayout>
  );
}