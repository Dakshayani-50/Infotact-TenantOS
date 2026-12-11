import { formatNumber } from '../../utils/format';

export default function StatCard({ label, value, icon: Icon, tone = '', footer, loading }) {
  return (
    <div className="card stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className={`stat-icon ${tone}`}>
          <Icon size={19} />
        </span>
      </div>
      {loading ? (
        <div className="skeleton" style={{ height: 30, width: '45%' }} />
      ) : (
        <div className="stat-value">{formatNumber(value)}</div>
      )}
      {footer && <div className="stat-foot">{loading ? <span className="skeleton" style={{ display: 'block', height: 12, width: '70%' }} /> : footer}</div>}
    </div>
  );
}
