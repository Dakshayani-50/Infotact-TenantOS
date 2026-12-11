import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Download, Minus } from 'lucide-react';
import SampleBanner from '../components/common/SampleBanner';
import { ErrorState, Loading } from '../components/common/States';
import GrowthChart from '../components/charts/GrowthChart';
import StatusDonut from '../components/charts/StatusDonut';
import OrgUsersBar from '../components/charts/OrgUsersBar';
import { COLORS } from '../components/charts/chartTheme';
import { useToast } from '../context/ToastContext';
import useAsync from '../hooks/useAsync';
import { getAnalytics } from '../services/analyticsService';
import { downloadCsv } from '../utils/csv';
import { formatNumber, toInputDate } from '../utils/format';

const monthsBack = (n) => {
  const d = new Date();
  d.setMonth(d.getMonth() - (n - 1), 1);
  return toInputDate(d);
};

const PRESETS = [
  { label: '3M', months: 3 },
  { label: '6M', months: 6 },
  { label: '12M', months: 12 },
];

function Trend({ pct }) {
  if (pct === null || pct === undefined) return <span className="stat-foot">No previous period to compare</span>;
  if (pct === 0) return <span className="stat-foot"><Minus size={13} style={{ verticalAlign: -2 }} /> No change vs previous period</span>;
  const up = pct > 0;
  return (
    <span className="stat-foot">
      <span className={up ? 'trend-up' : 'trend-down'}>
        {up ? <ArrowUpRight size={14} style={{ verticalAlign: -3 }} /> : <ArrowDownRight size={14} style={{ verticalAlign: -3 }} />}
        {Math.abs(pct)}%
      </span>{' '}
      vs previous period
    </span>
  );
}

export default function AnalyticsPage() {
  const toast = useToast();
  const [range, setRange] = useState({ from: monthsBack(12), to: toInputDate(new Date()) });
  const [preset, setPreset] = useState(12);
  const invalid = range.from > range.to;

  const { data, loading, error, reload } = useAsync(
    () => (invalid ? Promise.reject(new Error('"From" date must be before "To" date.')) : getAnalytics(range)),
    [range.from, range.to],
  );

  const applyPreset = (months) => {
    setPreset(months);
    setRange({ from: monthsBack(months), to: toInputDate(new Date()) });
  };

  const exportCsv = (name, rows) => {
    if (downloadCsv(`tenantos-${name}-${range.from}_to_${range.to}.csv`, rows)) toast.success('Report exported.');
    else toast.error('There is no data to export for this range.');
  };

  const g = data?.growth;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Analytics &amp; reports</h1>
          <p>Platform growth and distribution for the selected period.</p>
        </div>
        <div className="page-actions">
          <div style={{ display: 'flex', gap: 4 }}>
            {PRESETS.map((p) => (
              <button key={p.label} className={`btn btn-sm ${preset === p.months ? 'btn-primary' : ''}`} onClick={() => applyPreset(p.months)}>{p.label}</button>
            ))}
          </div>
          <input type="date" className="input date-input" value={range.from} max={range.to} onChange={(e) => { setPreset(null); setRange((r) => ({ ...r, from: e.target.value })); }} aria-label="From date" />
          <input type="date" className="input date-input" value={range.to} min={range.from} onChange={(e) => { setPreset(null); setRange((r) => ({ ...r, to: e.target.value })); }} aria-label="To date" />
        </div>
      </div>

      <SampleBanner />
      {invalid && <div className="alert alert-error mb">"From" date must be before "To" date.</div>}

      {error && !data && !invalid ? (
        <div className="card"><ErrorState error={error} onRetry={reload} /></div>
      ) : loading && !data ? (
        <div className="card"><Loading height={360} /></div>
      ) : data ? (
        <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
          <div className="grid grid-4 mb">
            <div className="card stat-card">
              <span className="stat-label">New organizations</span>
              <div className="stat-value">{formatNumber(g.newOrganizations)}</div>
              <Trend pct={g.organizationGrowthPct} />
            </div>
            <div className="card stat-card">
              <span className="stat-label">New users</span>
              <div className="stat-value">{formatNumber(g.newUsers)}</div>
              <Trend pct={g.userGrowthPct} />
            </div>
            <div className="card stat-card">
              <span className="stat-label">Avg users per organization</span>
              <div className="stat-value">{g.averageUsersPerOrganization}</div>
              <span className="stat-foot">Across the whole platform</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Active organization rate</span>
              <div className="stat-value">{g.activeOrganizationRate}%</div>
              <span className="stat-foot">Share of organizations that are active</span>
            </div>
          </div>

          <div className="grid grid-2 mb">
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Monthly organization registrations</h3><p>New organizations per month</p></div>
                <button className="btn btn-sm" onClick={() => exportCsv('organization-registrations', data.monthlyOrganizations.map((m) => ({ Month: m.month, 'New organizations': m.count, 'Cumulative organizations': m.cumulative })))}><Download size={14} /> CSV</button>
              </div>
              <GrowthChart data={data.monthlyOrganizations} kind="bar" name="New organizations" />
            </div>
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Monthly user growth</h3><p>Total users over time</p></div>
                <button className="btn btn-sm" onClick={() => exportCsv('user-growth', data.monthlyUsers.map((m) => ({ Month: m.month, 'New users': m.count, 'Total users': m.cumulative })))}><Download size={14} /> CSV</button>
              </div>
              <GrowthChart data={data.monthlyUsers} kind="area" dataKey="cumulative" name="Total users" color={COLORS.violet} />
            </div>
          </div>

          <div className="grid grid-2-1">
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Organization-wise user comparison</h3><p>Users per organization, split by role</p></div>
                <button className="btn btn-sm" onClick={() => exportCsv('users-by-organization', data.organizationUserComparison.map((o) => ({ Organization: o.name, Admins: o.admin, Managers: o.manager, Viewers: o.viewer, Total: o.total })))}><Download size={14} /> CSV</button>
              </div>
              <OrgUsersBar data={data.organizationUserComparison} stacked />
            </div>
            <div className="card card-pad">
              <div className="card-head">
                <div><h3>Status distribution</h3><p>Current organization status</p></div>
                <button className="btn btn-sm" onClick={() => exportCsv('status-distribution', data.statusDistribution.map((s) => ({ Status: s.status, Organizations: s.count })))}><Download size={14} /> CSV</button>
              </div>
              <StatusDonut data={data.statusDistribution.map((d) => ({ key: d.status, count: d.count }))} centerLabel="Organizations" />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
