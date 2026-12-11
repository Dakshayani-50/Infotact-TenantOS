import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { STATUS_COLORS, ChartTooltip, Legend } from './chartTheme';
import { capitalize } from '../../utils/format';

// Generic donut. `data` = [{ key, label?, count }], `colors` = { key: '#hex' }.
export default function StatusDonut({ data, colors = STATUS_COLORS, centerLabel = 'Total' }) {
  const rows = data.map((d) => ({ name: d.label || capitalize(d.key), key: d.key, value: d.count }));
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <>
      <div className="chart-box donut-wrap" style={{ height: 220 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={62} outerRadius={90} paddingAngle={rows.filter((r) => r.value).length > 1 ? 3 : 0} stroke="none">
              {rows.map((r) => (
                <Cell key={r.key} fill={colors[r.key]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <div>
            <strong>{total}</strong>
            <span>{centerLabel}</span>
          </div>
        </div>
      </div>
      <Legend items={rows.map((r) => ({ label: `${r.name} (${r.value})`, color: colors[r.key] }))} />
    </>
  );
}
