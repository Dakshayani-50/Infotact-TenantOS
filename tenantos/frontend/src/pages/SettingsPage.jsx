import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, RefreshCw } from 'lucide-react';
import SampleBanner from '../components/common/SampleBanner';
import { ErrorState, Loading } from '../components/common/States';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useAsync from '../hooks/useAsync';
import * as settings from '../services/settingsService';
import { MODULES, checkModule } from '../services/integrationService';
import { USE_MOCK, API_BASE_URL } from '../constants';
import { getErrorMessage, getFieldErrors, initials } from '../utils/format';

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'account', label: 'Account security' },
  { id: 'platform', label: 'Platform configuration' },
  { id: 'integrations', label: 'Module connections' },
];

function Field({ label, id, error, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

function ProfileTab() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await settings.updateProfile(form);
      updateUser({ ...user, ...res.data });
      toast.success('Profile updated.');
    } catch (err) {
      const fe = getFieldErrors(err);
      setErrors(fe);
      if (!Object.keys(fe).length) toast.error(getErrorMessage(err));
    }
    setBusy(false);
  };

  return (
    <form className="card card-pad" onSubmit={save} noValidate>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22 }}>
        <span className="avatar lg">{initials(form.name || user?.name)}</span>
        <div><h3>{user?.name}</h3><p className="field-hint">Platform Super Admin</p></div>
      </div>
      <div className="form-grid">
        <Field label="Full name" id="p-name" error={errors.name}>
          <input id="p-name" className={`input ${errors.name ? 'has-error' : ''}`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Email address" id="p-email" error={errors.email} hint={USE_MOCK ? undefined : 'Your sign-in email cannot be changed here.'}>
          <input id="p-email" type="email" disabled={!USE_MOCK} className={`input ${errors.email ? 'has-error' : ''}`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Phone (optional)" id="p-phone" error={errors.phone}>
          <input id="p-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Field label="Role" id="p-role"><input id="p-role" className="input" value="Super Admin" disabled /></Field>
      </div>
      <div style={{ marginTop: 20 }}><button className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />}Save changes</button></div>
    </form>
  );
}

function AccountTab() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (!form.currentPassword) er.currentPassword = 'Enter your current password.';
    if (form.newPassword.length < 8) er.newPassword = 'Use at least 8 characters.';
    else if (!/[A-Za-z]/.test(form.newPassword) || !/\d/.test(form.newPassword)) er.newPassword = 'Include at least one letter and one number.';
    if (form.confirm !== form.newPassword) er.confirm = 'Passwords do not match.';
    setErrors(er);
    if (Object.keys(er).length) return;

    setBusy(true);
    try {
      await settings.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password changed.');
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      const fe = getFieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setErrors({ currentPassword: getErrorMessage(err) });
    }
    setBusy(false);
  };

  return (
    <div className="grid grid-2">
      <form className="card card-pad" onSubmit={save} noValidate>
        <div className="card-head"><div><h3>Change password</h3><p>Use a strong password you do not use elsewhere.</p></div></div>
        <div style={{ display: 'grid', gap: 16 }}>
          <Field label="Current password" id="a-cur" error={errors.currentPassword}>
            <input id="a-cur" type="password" autoComplete="current-password" className={`input ${errors.currentPassword ? 'has-error' : ''}`} value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
          </Field>
          <Field label="New password" id="a-new" error={errors.newPassword} hint="At least 8 characters, with letters and numbers.">
            <input id="a-new" type="password" autoComplete="new-password" className={`input ${errors.newPassword ? 'has-error' : ''}`} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
          </Field>
          <Field label="Confirm new password" id="a-conf" error={errors.confirm}>
            <input id="a-conf" type="password" autoComplete="new-password" className={`input ${errors.confirm ? 'has-error' : ''}`} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          </Field>
          <div><button className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />}Update password</button></div>
        </div>
      </form>

      <div className="card card-pad" style={{ alignSelf: 'start' }}>
        <div className="card-head"><div><h3>Session</h3><p>Sign out of the Super Admin console on this device.</p></div></div>
        <button className="btn" onClick={() => { logout(); navigate('/login', { replace: true }); }}><LogOut size={16} /> Log out</button>
      </div>
    </div>
  );
}

function PlatformTab() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => settings.getPlatformConfig(), []);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (data) setForm(data); }, [data]);

  if (loading && !form) return <div className="card"><Loading /></div>;
  if (error && !form) return <div className="card"><ErrorState error={error} onRetry={reload} /></div>;
  if (!form) return null;

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await settings.updatePlatformConfig(form);
      setForm(res.data);
      toast.success('Platform configuration saved.');
    } catch (err) {
      const fe = getFieldErrors(err);
      setErrors(fe);
      if (!Object.keys(fe).length) toast.error(getErrorMessage(err));
    }
    setBusy(false);
  };

  return (
    <form className="card card-pad" onSubmit={save} noValidate>
      <div className="form-grid">
        <Field label="Platform name" id="c-name" error={errors.platformName}>
          <input id="c-name" className={`input ${errors.platformName ? 'has-error' : ''}`} value={form.platformName} onChange={(e) => set('platformName', e.target.value)} />
        </Field>
        <Field label="Support email" id="c-mail" error={errors.supportEmail}>
          <input id="c-mail" type="email" className={`input ${errors.supportEmail ? 'has-error' : ''}`} value={form.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />
        </Field>
        <Field label="Default status for new organizations" id="c-status">
          <select id="c-status" className="select" value={form.defaultNewOrgStatus} onChange={(e) => set('defaultNewOrgStatus', e.target.value)}>
            <option value="pending">Pending (needs approval)</option>
            <option value="active">Active</option>
          </select>
        </Field>
        <Field label="Max users per organization" id="c-max" error={errors.maxUsersPerOrganization}>
          <input id="c-max" type="number" min="1" className={`input ${errors.maxUsersPerOrganization ? 'has-error' : ''}`} value={form.maxUsersPerOrganization} onChange={(e) => set('maxUsersPerOrganization', e.target.value)} />
        </Field>
      </div>

      <div className="setting-row" style={{ marginTop: 20 }}>
        <div><strong>Allow organization self-registration</strong><span className="d">New organizations can sign up without an invitation.</span></div>
        <label className="switch"><input type="checkbox" checked={form.allowSelfRegistration} onChange={(e) => set('allowSelfRegistration', e.target.checked)} /><span /></label>
      </div>
      <div className="setting-row">
        <div><strong>Maintenance mode</strong><span className="d">Show a maintenance notice to tenant users.</span></div>
        <label className="switch"><input type="checkbox" checked={form.maintenanceMode} onChange={(e) => set('maintenanceMode', e.target.checked)} /><span /></label>
      </div>
      <div style={{ marginTop: 20 }}><button className="btn btn-primary" disabled={busy}>{busy && <span className="spinner" />}Save configuration</button></div>
    </form>
  );
}

function IntegrationsTab() {
  const toast = useToast();
  const [statuses, setStatuses] = useState({});
  const [checking, setChecking] = useState(false);

  const run = async () => {
    setChecking(true);
    const entries = await Promise.all(MODULES.map(async (m) => [m.key, (await checkModule(m)).status]));
    setStatuses(Object.fromEntries(entries));
    setChecking(false);
  };
  useEffect(() => { run(); }, []);

  const LABEL = {
    sample: ['Sample data', 'badge-pending'],
    'not-configured': ['Not configured', 'badge-inactive'],
    connected: ['Connected', 'badge-active'],
    unreachable: ['Unreachable', 'badge-suspended'],
  };

  const reset = async () => {
    await settings.resetSampleData();
    toast.success('Sample data reset. Reloading…');
    setTimeout(() => window.location.reload(), 600);
  };

  return (
    <div className="grid" style={{ gap: 20 }}>
      <div className="card card-pad">
        <div className="card-head">
          <div><h3>Module connections</h3><p>Backend: <span className="mono">{USE_MOCK ? 'sample data (no backend)' : API_BASE_URL}</span></p></div>
          <button className="btn btn-sm" onClick={run} disabled={checking}><RefreshCw size={14} /> Check</button>
        </div>
        <div className="list">
          {MODULES.map((m) => {
            const [text, cls] = LABEL[statuses[m.key]] || ['Checking…', 'badge-inactive'];
            return (
              <div className="list-item" key={m.key}>
                <div className="grow"><div className="title">{m.name}</div><div className="sub">{m.provides}</div></div>
                <span className={`badge ${cls}`}>{text}</span>
              </div>
            );
          })}
        </div>
        <p className="field-hint" style={{ marginTop: 14 }}>Set <span className="mono">VITE_MODULE1_URL</span>, <span className="mono">VITE_MODULE2_URL</span> and <span className="mono">VITE_MODULE3_URL</span> in <span className="mono">frontend/.env</span> once your teammates' services are running. Each must expose <span className="mono">GET /health</span>.</p>
      </div>

      {USE_MOCK && (
        <div className="card card-pad">
          <div className="card-head"><div><h3>Sample data</h3><p>Restore the original fictional organizations, users and logs.</p></div></div>
          <button className="btn" onClick={reset}><RefreshCw size={16} /> Reset sample data</button>
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState('profile');
  return (
    <>
      <div className="page-header">
        <div><h1>System settings</h1><p>Manage your profile, account security and platform configuration.</p></div>
      </div>
      <SampleBanner />
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {tab === 'profile' && <ProfileTab />}
      {tab === 'account' && <AccountTab />}
      {tab === 'platform' && <PlatformTab />}
      {tab === 'integrations' && <IntegrationsTab />}
    </>
  );
}
