import { capitalize } from '../../utils/format';

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{capitalize(status)}</span>;
}

export function RoleBadge({ role }) {
  return <span className="badge badge-role">{capitalize(role)}</span>;
}
