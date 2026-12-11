import { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Eye, PauseCircle, Search } from 'lucide-react';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Pagination from '../components/common/Pagination';
import StatusBadge, { RoleBadge } from '../components/common/StatusBadge';
import SampleBanner from '../components/common/SampleBanner';
import { EmptyState, ErrorState, Loading } from '../components/common/States';
import { useToast } from '../context/ToastContext';
import useAsync from '../hooks/useAsync';
import useDebounce from '../hooks/useDebounce';
import { getOrganizationById, getOrganizations, updateOrganizationStatus } from '../services/organizationService';
import { BASE_DOMAIN } from '../constants';
import { formatDate, formatDateTime, formatNumber, getErrorMessage } from '../utils/format';

const LIMIT = 8;

function SortHeader({ label, field, sort, onSort }) {
  const active = sort.sortBy === field;
  const Icon = !active ? ArrowUpDown : sort.order === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th aria-sort={active ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button className="th-sort" onClick={() => onSort(field)}>
        {label} <Icon size={13} />
      </button>
    </th>
  );
}

function OrganizationDetails({ id, onClose }) {
  const { data: org, loading, error } = useAsync(() => getOrganizationById(id), [id]);
  return (
    <Modal title="Organization details" wide onClose={onClose} footer={<button className="btn" onClick={onClose}>Close</button>}>
      {loading ? <Loading height={200} /> : error ? <ErrorState error={error} /> : (
        <>
          <dl className="detail-grid">
            <div><dt>Name</dt><dd>{org.name}</dd></div>
            <div><dt>Organization ID</dt><dd className="mono">{org.id}</dd></div>
            <div><dt>Subdomain</dt><dd>{org.subdomain}.{BASE_DOMAIN}</dd></div>
            <div><dt>Status</dt><dd><StatusBadge status={org.status} /></dd></div>
            <div><dt>Registered</dt><dd>{formatDate(org.registeredAt)}</dd></div>
            <div><dt>Total users</dt><dd>{formatNumber(org.usersCount)}</dd></div>
            <div><dt>Tenant database</dt><dd className="mono">{org.tenantDb || '—'}</dd></div>
            <div><dt>Role breakdown</dt><dd>{org.roleBreakdown.admin} admin · {org.roleBreakdown.manager} manager · {org.roleBreakdown.viewer} viewer</dd></div>
          </dl>

          <div className="section-title">Newest users</div>
          {org.recentUsers.length ? (
            <div className="list">
              {org.recentUsers.map((u) => (
                <div className="list-item" key={u.id}>
                  <div className="grow"><div className="title">{u.name}</div><div className="sub">{u.email}</div></div>
                  <RoleBadge role={u.role} />
                </div>
              ))}
            </div>
          ) : <p className="field-hint">No users yet.</p>}

          <div className="section-title">Recent activity</div>
          {org.recentActivities.length ? (
            <div className="list">
              {org.recentActivities.map((l) => (
                <div className="list-item" key={l.id}>
                  <div className="grow"><div className="title" style={{ fontWeight: 500, whiteSpace: 'normal' }}>{l.description}</div><div className="sub">{formatDateTime(l.createdAt)}</div></div>
                </div>
              ))}
            </div>
          ) : <p className="field-hint">No activity recorded.</p>}
        </>
      )}
    </Modal>
  );
}

export default function OrganizationsPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState({ sortBy: 'registeredAt', order: 'desc' });
  const [page, setPage] = useState(1);
  const [viewId, setViewId] = useState(null);
  const [pending, setPending] = useState(null); // { organization, targetStatus }
  const debounced = useDebounce(search);

  const { data, meta, loading, error, reload } = useAsync(
    () => getOrganizations({ page, limit: LIMIT, search: debounced, status, ...sort }),
    [page, debounced, status, sort.sortBy, sort.order],
  );

  const onSort = (field) => {
    setSort((s) => (s.sortBy === field ? { sortBy: field, order: s.order === 'asc' ? 'desc' : 'asc' } : { sortBy: field, order: field === 'name' ? 'asc' : 'desc' }));
    setPage(1);
  };

  const confirmChange = async (reason) => {
    try {
      await updateOrganizationStatus(pending.organization.id, { status: pending.targetStatus, reason });
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not update the organization.'));
    }
    toast.success(`${pending.organization.name} is now ${pending.targetStatus}.`);
    setPending(null);
    reload();
  };

  const rows = data || [];

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Organizations</h1>
          <p>Search, review and control access for every tenant organization.</p>
        </div>
      </div>

      <SampleBanner />

      <div className="card">
        <div className="toolbar">
          <div className="input-wrap">
            <Search size={17} className="lead" />
            <input className="input" placeholder="Search by name, ID or subdomain" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search organizations" />
          </div>
          <select className="select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        {error && !data ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <Loading /> : rows.length === 0 ? (
          <EmptyState title="No organizations found" message="Try a different search term or status filter." />
        ) : (
          <div className="table-wrap" style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
            <table className="table">
              <thead>
                <tr>
                  <SortHeader label="Organization" field="name" sort={sort} onSort={onSort} />
                  <th>ID</th>
                  <th>Subdomain</th>
                  <SortHeader label="Registered" field="registeredAt" sort={sort} onSort={onSort} />
                  <SortHeader label="Users" field="usersCount" sort={sort} onSort={onSort} />
                  <SortHeader label="Status" field="status" sort={sort} onSort={onSort} />
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <td><div className="cell-main">{o.name}</div></td>
                    <td className="mono">{o.id}</td>
                    <td><div>{o.subdomain}</div><div className="cell-sub">.{BASE_DOMAIN}</div></td>
                    <td>{formatDate(o.registeredAt)}</td>
                    <td>{formatNumber(o.usersCount)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td>
                      <div className="cell-actions">
                        <button className="btn btn-sm" onClick={() => setViewId(o.id)}><Eye size={14} /> View</button>
                        {o.status === 'active' ? (
                          <button className="btn btn-sm" style={{ color: 'var(--red-600)' }} onClick={() => setPending({ organization: o, targetStatus: 'suspended' })}><PauseCircle size={14} /> Suspend</button>
                        ) : (
                          <button className="btn btn-sm" style={{ color: 'var(--green-600)' }} onClick={() => setPending({ organization: o, targetStatus: 'active' })}><CheckCircle2 size={14} /> Activate</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={meta} onPageChange={setPage} />
      </div>

      {viewId && <OrganizationDetails id={viewId} onClose={() => setViewId(null)} />}
      {pending && <ConfirmDialog organization={pending.organization} targetStatus={pending.targetStatus} onCancel={() => setPending(null)} onConfirm={confirmChange} />}
    </>
  );
}
