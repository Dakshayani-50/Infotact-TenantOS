import { Building2, CheckCircle2, LogIn, PauseCircle, ShieldCheck, UserPlus } from 'lucide-react';
import { timeAgo } from '../../utils/format';

export const ACTION_STYLE = {
  organization_created: { icon: Building2, tone: '' },
  organization_activated: { icon: CheckCircle2, tone: 'green' },
  organization_suspended: { icon: PauseCircle, tone: 'red' },
  user_registered: { icon: UserPlus, tone: '' },
  admin_action: { icon: ShieldCheck, tone: 'gray' },
  login: { icon: LogIn, tone: 'gray' },
};

export function ActivityIcon({ action }) {
  const { icon: Icon, tone } = ACTION_STYLE[action] || ACTION_STYLE.admin_action;
  return (
    <span className={`activity-dot ${tone}`}>
      <Icon size={17} />
    </span>
  );
}

export default function ActivityItem({ log }) {
  return (
    <div className="list-item">
      <ActivityIcon action={log.action} />
      <div className="grow">
        <div className="title" style={{ whiteSpace: 'normal', fontWeight: 500 }}>{log.description}</div>
        <div className="sub">
          {log.user?.name || 'System'}
          {log.organization ? ` · ${log.organization.name}` : ''} · {timeAgo(log.createdAt)}
        </div>
      </div>
    </div>
  );
}
