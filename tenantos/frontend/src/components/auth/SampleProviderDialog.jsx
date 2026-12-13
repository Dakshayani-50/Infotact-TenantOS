import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';

const NAMES = { google: 'Google', microsoft: 'Microsoft' };

// SAMPLE MODE ONLY. Stands in for the real Google / Microsoft account page, which needs the
// backend and client IDs. It lets you try the whole flow without any external account.
export default function SampleProviderDialog({ provider, onCancel, onSubmit }) {
  const [email, setEmail] = useState('admin@tenantos.io');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const name = NAMES[provider];

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onSubmit(email.trim());
    } catch (err) {
      setError(err.message || 'Sign-in failed.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`Continue with ${name}`}
      onClose={busy ? () => {} : onCancel}
      footer={
        <>
          <button className="btn" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="btn btn-primary" type="submit" form="sample-provider-form" disabled={busy}>
            {busy && <span className="spinner" />}
            Continue
          </button>
        </>
      }
    >
      <div className="alert alert-warn" style={{ marginBottom: 16 }}>
        <span><strong>Simulated.</strong> This is a stand-in for the real {name} account page. Pick the email you want to sign in with.</span>
      </div>
      <form id="sample-provider-form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="provider-email">{name} account email</label>
          <input id="provider-email" type="email" className={`input ${error ? 'has-error' : ''}`} value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} autoFocus />
        </div>
        {error && (
          <div className="alert alert-error" role="alert" style={{ marginTop: 14 }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}
      </form>
      <p className="field-hint" style={{ marginTop: 12 }}>
        Only the email of an existing Super Admin is accepted. Try <code>admin@tenantos.io</code>, or any other email to see the rejection.
      </p>
    </Modal>
  );
}