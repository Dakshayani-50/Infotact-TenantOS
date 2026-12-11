import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS, ROLE_COLORS, ChartTooltip, Legend, axisProps } from './chartTheme';

// Horizontal bars. Pass `stacked` with rows { name, admin, manager, viewer } to split by role,
// otherwise rows are { name, users }.
export default function OrgUsersBar({ data, stacked = false, height }) {
  const h = height || Math.max(240, data.length * 38 + 30);
  return (
    <>
      <div className="chart-box" style={{ height: h }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid stroke={COLORS.grid} horizontal={false} />
            <XAxis type="number" {...axisProps} allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={130} {...axisProps} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99,102,241,0.06)' }} />
            {stacked ? (
              <>
                <Bar dataKey="admin" name="Admin" stackId="r" fill={ROLE_COLORS.admin} maxBarSize={20} />
                <Bar dataKey="manager" name="Manager" stackId="r" fill={ROLE_COLORS.manager} maxBarSize={20} />
                <Bar dataKey="viewer" name="Viewer" stackId="r" fill={ROLE_COLORS.viewer} radius={[0, 6, 6, 0]} maxBarSize={20} />
              </>
            ) : (
              <Bar dataKey="users" name="Users" fill={COLORS.indigo} radius={[0, 6, 6, 0]} maxBarSize={20} />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {stacked && (
        <Legend items={[
          { label: 'Admin', color: ROLE_COLORS.admin },
          { label: 'Manager', color: ROLE_COLORS.manager },
          { label: 'Viewer', color: ROLE_COLORS.viewer },
        ]} />
      )}
    </>
  );
}
