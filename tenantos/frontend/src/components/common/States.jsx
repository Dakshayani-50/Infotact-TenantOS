import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import { getErrorMessage } from '../../utils/format';

export function Loading({ label = 'Loading…', height = 220 }) {
  return (
    <div className="state-box" style={{ minHeight: height }}>
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title = 'Nothing to show', message = 'No records match your filters.', action }) {
  return (
    <div className="state-box">
      <span className="state-icon">
        <Inbox size={22} />
      </span>
      <h4>{title}</h4>
      <p>{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state-box">
      <span className="state-icon red">
        <AlertTriangle size={22} />
      </span>
      <h4>Unable to load data</h4>
      <p style={{ maxWidth: 420 }}>{getErrorMessage(error)}</p>
      {onRetry && (
        <button className="btn btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Try again
        </button>
      )}
    </div>
  );
}
