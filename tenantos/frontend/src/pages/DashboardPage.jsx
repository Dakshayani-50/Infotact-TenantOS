import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, PauseCircle, RefreshCw, Users } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import ActivityItem from '../components/common/ActivityItem';
import SampleBanner from '../components/common/SampleBanner';
import { EmptyState, ErrorState } from '../components/common/States';
import GrowthChart from '../components/charts/GrowthChart';
import StatusDonut from '../components/charts/StatusDonut';
import OrgUsersBar from '../components/charts/OrgUsersBar';
import { COLORS } from '../components/charts/chartTheme';
import useAsync from '../hooks/useAsync';
import { getDashboard } from '../services/dashboardService';
import { formatDate, formatNumber, initials } from '../utils/format';

const RANGES = [
  { value: '3m', label: 'Last 3 months' },
  { value: '6m', label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
];

export default function DashboardPage() {
  const [range, setRange] = useState('12m');
  const { data, loading, error, reload } = useAsync(() => getDashboard({ range }), [range]);

  const s = data?.stats;
  const rangeLabel = RANGES.find((r) => r.value === range).label.toLowerCase();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Platform overview</h1>
          <p>Monitor and manage the complete tenant ecosystem.</p>
        </div>
        <div className="page-actions">
          <select className="select" style={{ width: 'auto' }} value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range">
            {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          <button className="btn btn-icon" onClick={reload} aria-label="Refresh"><RefreshCw size={16} /></button>
        </div>
      </div>

      <SampleBanner />

      {error && !data ? (
        <div className="card"><ErrorState error={error} onRetry={reload} /></div>
      ) : (
        <>
          <div className="grid grid-4 mb">
            <StatCard loading={loading && !data} label="Total Organizations" value={s?.totalOrganizations} icon={Building2} footer={s && `${s.newOrganizationsInRange} new in ${rangeLabel}`} />
            <StatCard loading={loading && !data} label="Total Users" value={s?.totalUsers} icon={Users} footer={s && `${s.newUsersInRange} new in ${rangeLabel}`} />
            <StatCard loading={loading && !data} label="Active Organizations" value={s?.activeOrganizations} icon={CheckCircle2} tone="green" footer={s && `${s.pendingOrganizations} pending approval`} />
            <StatCard loading={loading && !data} label="Suspended Organizations" value={s?.suspendedOrganizations} icon={PauseCircle} tone="red" footer={s && 'Access blocked for their users'} />
          </div>

          <div className="grid grid-2 mb">
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Organization registrations</h3><p>New organizations per month</p></div>
              </div>
              {data && <GrowthChart data={data.organizationGrowth} kind="bar" name="New organizations" />}
            </div>
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>User growth</h3><p>Total users over time</p></div>
              </div>
              {data && <GrowthChart data={data.userGrowth} kind="area" dataKey="cumulative" name="Total users" color={COLORS.violet} />}
            </div>
          </div>

          <div className="grid grid-2-1 mb">
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Users by organization</h3><p>Top organizations by user count</p></div>
              </div>
              {data && <OrgUsersBar data={data.usersByOrganization} />}
            </div>
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Organization status</h3><p>Active vs suspended</p></div>
              </div>
              {data && <StatusDonut data={data.statusDistribution.map((d) => ({ key: d.status, count: d.count }))} centerLabel="Organizations" />}
            </div>
          </div>

          <div className="grid grid-2">
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Recent registrations</h3><p>Latest organizations on the platform</p></div>
                <Link to="/organizations" className="btn btn-sm">View all</Link>
              </div>
              {data?.recentOrganizations.length ? (
                <div className="list">
                  {data.recentOrganizations.map((o) => (
                    <div className="list-item" key={o.id}>
                      <span className="avatar sm">{initials(o.name)}</span>
                      <div className="grow">
                        <div className="title">{o.name}</div>
                        <div className="sub">{formatDate(o.registeredAt)} · {formatNumber(o.usersCount)} users</div>
                      </div>
                      <StatusBadge status={o.status} />
                    </div>
                  ))}
                </div>
              ) : <EmptyState title="No organizations yet" message="Newly registered organizations will appear here." />}
            </div>

            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Recent platform activity</h3><p>Latest audit events</p></div>
                <Link to="/activity" className="btn btn-sm">View all</Link>
              </div>
              {data?.recentActivities.length ? (
                <div className="list">
                  {data.recentActivities.map((l) => <ActivityItem key={l.id} log={l} />)}
                </div>
              ) : <EmptyState title="No activity yet" message="Platform events will appear here." />}
            </div>
          </div>
        </>
      )}
    </>
  );
}
