// Shared chart colours and tooltip so every chart looks like part of one system.
export const COLORS = {
  indigo: '#4f46e5',
  indigoLight: '#a5b4fc',
  violet: '#8b5cf6',
  green: '#059669',
  red: '#dc2626',
  amber: '#d97706',
  grid: '#e8edf3',
  axis: '#64748b',
};

export const STATUS_COLORS = { active: COLORS.green, suspended: COLORS.red, pending: COLORS.amber };
export const ROLE_COLORS = { admin: COLORS.indigo, manager: COLORS.violet, viewer: COLORS.indigoLight };

export const axisProps = {
  tick: { fill: COLORS.axis, fontSize: 12 },
  axisLine: false,
  tickLine: false,
};

export function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{labelFormatter ? labelFormatter(label) : label}</strong>
      {payload.map((p) => (
        <div key={p.dataKey || p.name}>
          <i style={{ background: p.color || p.payload?.fill }} />
          {p.name}: {p.value}
        </div>
      ))}
    </div>
  );
}

export function Legend({ items }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label}>
          <i style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
