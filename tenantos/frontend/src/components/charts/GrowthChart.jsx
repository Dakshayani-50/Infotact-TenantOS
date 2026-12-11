import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS, ChartTooltip, axisProps } from './chartTheme';

// kind="bar"  -> new records per month
// kind="area" -> cumulative total over time
export default function GrowthChart({ data, kind = 'bar', dataKey = 'count', name = 'New', color = COLORS.indigo, tall = false }) {
  const Chart = kind === 'area' ? AreaChart : BarChart;
  return (
    <div className={`chart-box ${tall ? 'tall' : ''}`}>
      <ResponsiveContainer width="100%" height="100%">
        <Chart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={`fill-${name}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="month" {...axisProps} interval="preserveStartEnd" />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99,102,241,0.06)' }} />
          {kind === 'area' ? (
            <Area type="monotone" dataKey={dataKey} name={name} stroke={color} strokeWidth={2.5} fill={`url(#fill-${name})`} />
          ) : (
            <Bar dataKey={dataKey} name={name} fill={color} radius={[6, 6, 0, 0]} maxBarSize={34} />
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  );
}
