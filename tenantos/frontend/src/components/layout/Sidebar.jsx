import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Building2, Users, BarChart3, ScrollText, Settings } from 'lucide-react';
import Logo from '../common/Logo';
import { USE_MOCK } from '../../constants';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/users', label: 'User Statistics', icon: Users },
  { to: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/activity', label: 'Activity Logs', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <Logo />
        </div>
        <div className="nav-section">Platform</div>
        <nav className="nav-list">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onClick={onClose}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className={`env-chip ${USE_MOCK ? '' : 'live'}`}>{USE_MOCK ? 'Sample data mode' : 'Live API mode'}</span>
        </div>
      </aside>
      <div className={`sidebar-backdrop ${open ? 'open' : ''}`} onClick={onClose} />
    </>
  );
}
