import { useState } from 'react';
import { Search, ShieldCheck, UserCheck, UserPlus, Users as UsersIcon, Eye } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import Pagination from '../components/common/Pagination';
import SampleBanner from '../components/common/SampleBanner';
import StatusBadge, { RoleBadge } from '../components/common/StatusBadge';
import { EmptyState, ErrorState, Loading } from '../components/common/States';
import GrowthChart from '../components/charts/GrowthChart';
import StatusDonut from '../components/charts/StatusDonut';
import OrgUsersBar from '../components/charts/OrgUsersBar';
import { ROLE_COLORS } from '../components/charts/chartTheme';
import useAsync from '../hooks/useAsync';
import useDebounce from '../hooks/useDebounce';
import { getUsers } from '../services/userService';
import { formatDate } from '../utils/format';

const LIMIT = 8;

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search);

  const { data, meta, loading, error, reload } = useAsync(
    () => getUsers({ page, limit: LIMIT, search: debounced, role, organizationId }),
    [page, debounced, role, organizationId],
  );

  const s = data?.summary;
  const first = loading && !data;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>User statistics</h1>
          <p>Users and role distribution across every organization.</p>
        </div>
      </div>

      <SampleBanner />

      {error && !data ? (
        <div className="card"><ErrorState error={error} onRetry={reload} /></div>
      ) : (
        <>
          <div className="grid grid-4 mb">
            <StatCard loading={first} label="Total Users" value={s?.totalUsers} icon={UsersIcon} footer={s && 'Across all organizations'} />
            <StatCard loading={first} label="Admins" value={s?.admins} icon={ShieldCheck} />
            <StatCard loading={first} label="Managers" value={s?.managers} icon={UserCheck} />
            <StatCard loading={first} label="Viewers" value={s?.viewers} icon={Eye} />
          </div>

          <div className="grid grid-3 mb">
            <div className="card card-pad">
              <div className="card-head"><div><h3>Role distribution</h3><p>Admin, manager and viewer</p></div></div>
              {data && <StatusDonut data={data.roleDistribution.map((r) => ({ key: r.role, count: r.count }))} colors={ROLE_COLORS} centerLabel="Users" />}
            </div>
            <div className="card card-pad" style={{ gridColumn: 'span 2' }}>
              <div className="card-head">
                <div><h3>New user registrations</h3><p>Last 6 months</p></div>
                {s && <span className="badge badge-neutral"><UserPlus size={13} style={{ marginRight: 4 }} />{s.newUsersLast30Days} in the last 30 days</span>}
              </div>
              {data && <GrowthChart data={data.monthlyNewUsers} kind="bar" name="New users" />}
            </div>
          </div>

          <div className="card card-pad mb">
            <div className="card-head"><div><h3>Users by organization</h3><p>Role split for each organization</p></div></div>
            {data && <OrgUsersBar data={data.usersByOrganization} stacked />}
          </div>

          <div className="card">
            <div className="toolbar">
              <div className="input-wrap">
                <Search size={17} className="lead" />
                <input className="input" placeholder="Search by name, email or ID" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search users" />
              </div>
              <select className="select" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter by role">
                <option value="">All roles</option>
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="viewer">Viewer</option>
              </select>
              <select className="select" value={organizationId} onChange={(e) => { setOrganizationId(e.target.value); setPage(1); }} aria-label="Filter by organization">
                <option value="">All organizations</option>
                {(data?.organizations || []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </div>

            {first ? <Loading /> : !data?.users.length ? (
              <EmptyState title="No users found" message="Try a different search term or filter." />
            ) : (
              <div className="table-wrap" style={{ opacity: loading ? 0.6 : 1 }}>
                <table className="table">
                  <thead>
                    <tr><th>User</th><th>Organization</th><th>Role</th><th>Account</th><th>Joined</th></tr>
                  </thead>
                  <tbody>
                    {data.users.map((u) => (
                      <tr key={u.id}>
                        <td><div className="cell-main">{u.name}</div><div className="cell-sub">{u.email}</div></td>
                        <td>{u.organizationName}</td>
                        <td><RoleBadge role={u.role} /></td>
                        <td><StatusBadge status={u.status} /></td>
                        <td>{formatDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination pagination={meta} onPageChange={setPage} />
          </div>
        </>
      )}
    </>
  );
}
