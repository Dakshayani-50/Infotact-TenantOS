import { useState } from 'react';
import { Download, Search } from 'lucide-react';
import Pagination from '../components/common/Pagination';
import SampleBanner from '../components/common/SampleBanner';
import { ActivityIcon } from '../components/common/ActivityItem';
import { EmptyState, ErrorState, Loading } from '../components/common/States';
import { useToast } from '../context/ToastContext';
import useAsync from '../hooks/useAsync';
import useDebounce from '../hooks/useDebounce';
import { getActivityLogs } from '../services/activityService';
import { ACTION_LABELS, ACTION_OPTIONS } from '../constants';
import { downloadCsv } from '../utils/csv';
import { formatDateTime } from '../utils/format';

const LIMIT = 10;

export default function ActivityLogsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);
  const badRange = from && to && from > to;

  const { data, meta, loading, error, reload } = useAsync(
    () => getActivityLogs({ page, limit: LIMIT, search: debounced, action, from, to }),
    [page, debounced, action, from, to],
  );

  const reset = (setter) => (e) => { setter(e.target.value); setPage(1); };

  const exportPage = () => {
    const rows = (data || []).map((l) => ({
      Type: ACTION_LABELS[l.action] || l.action,
      Description: l.description,
      Organization: l.organization?.name || '',
      User: l.user?.name || '',
      'Date and time': formatDateTime(l.createdAt),
    }));
    if (downloadCsv('tenantos-activity-logs.csv', rows)) toast.success('Current page exported.');
    else toast.error('There is nothing to export.');
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Activity &amp; audit logs</h1>
          <p>Every organization change, registration and admin action on the platform.</p>
        </div>
        <div className="page-actions">
          <button className="btn" onClick={exportPage} disabled={!data?.length}><Download size={16} /> Export page (CSV)</button>
        </div>
      </div>

      <SampleBanner />

      <div className="card">
        <div className="toolbar">
          <div className="input-wrap">
            <Search size={17} className="lead" />
            <input className="input" placeholder="Search description, organization or user" value={search} onChange={reset(setSearch)} aria-label="Search activity" />
          </div>
          <select className="select" value={action} onChange={reset(setAction)} aria-label="Filter by activity type">
            <option value="">All activity types</option>
            {ACTION_OPTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
          <input type="date" className="input date-input" value={from} max={to || undefined} onChange={reset(setFrom)} aria-label="From date" />
          <input type="date" className="input date-input" value={to} min={from || undefined} onChange={reset(setTo)} aria-label="To date" />
          {(search || action || from || to) && (
            <button className="btn btn-sm btn-ghost" onClick={() => { setSearch(''); setAction(''); setFrom(''); setTo(''); setPage(1); }}>Clear filters</button>
          )}
        </div>
        {badRange && <div className="alert alert-error" style={{ margin: '14px 20px 0' }}>"From" date must be before "To" date.</div>}

        {error && !data ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <Loading /> : !data?.length ? (
          <EmptyState title="No activity found" message="Try a different search term, type or date range." />
        ) : (
          <div className="table-wrap" style={{ opacity: loading ? 0.6 : 1 }}>
            <table className="table">
              <thead>
                <tr><th>Activity</th><th>Description</th><th>Organization</th><th>User</th><th>Date &amp; time</th></tr>
              </thead>
              <tbody>
                {data.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap' }}>
                        <ActivityIcon action={l.action} />
                        <span style={{ fontWeight: 500 }}>{ACTION_LABELS[l.action] || l.action}</span>
                      </div>
                    </td>
                    <td style={{ minWidth: 260 }}>{l.description}</td>
                    <td>{l.organization?.name || <span className="cell-sub">Platform</span>}</td>
                    <td>{l.user?.name || <span className="cell-sub">System</span>}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(l.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={meta} onPageChange={setPage} />
      </div>
    </>
  );
}
