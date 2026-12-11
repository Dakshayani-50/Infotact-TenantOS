import { useState } from 'react';
import { CheckCircle2, PauseCircle } from 'lucide-react';
import Modal from './Modal';

// Confirmation before an organization status change.
// `onConfirm(reason)` must return a promise; the dialog shows progress and any error.
export default function ConfirmDialog({ organization, targetStatus, onCancel, onConfirm }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const suspending = targetStatus === 'suspended';

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm(reason);
    } catch (e) {
      setError(e.message || 'Could not update the organization.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={suspending ? 'Suspend organization?' : 'Activate organization?'}
      onClose={busy ? () => {} : onCancel}
      footer={
        <>
          <button className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className={`btn ${suspending ? 'btn-danger' : 'btn-primary'}`} onClick={submit} disabled={busy}>
            {busy && <span className="spinner" />}
            {suspending ? 'Suspend' : 'Activate'}
          </button>
        </>
      }
    >
      <div className={`confirm-icon ${suspending ? 'red' : 'green'}`}>
        {suspending ? <PauseCircle size={22} /> : <CheckCircle2 size={22} />}
      </div>
      <p>
        {suspending
          ? <>Suspending <strong>{organization.name}</strong> will block its {organization.usersCount} user(s) from signing in until it is activated again.</>
          : <>Activating <strong>{organization.name}</strong> will restore access for its {organization.usersCount} user(s).</>}
      </p>
      <div className="field" style={{ marginTop: 16 }}>
        <label htmlFor="reason">Reason (optional, saved in the audit log)</label>
        <textarea id="reason" className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. Overdue invoice, compliance review…" />
      </div>
      {error && <div className="alert alert-error" style={{ marginTop: 14 }}>{error}</div>}
    </Modal>
  );
}
