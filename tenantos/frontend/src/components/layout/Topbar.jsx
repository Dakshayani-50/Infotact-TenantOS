import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { initials } from '../../utils/format';

const TITLES = {
  '/dashboard': 'Dashboard',
  '/organizations': 'Organization Management',
  '/users': 'User Statistics',
  '/analytics': 'Analytics & Reports',
  '/activity': 'Activity & Audit Logs',
  '/settings': 'System Settings',
};

export default function Topbar({ onMenu }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar">
      <button className="btn btn-icon menu-btn" onClick={onMenu} aria-label="Open menu">
        <Menu size={18} />
      </button>
      <h2 className="topbar-title">{TITLES[pathname] || 'TenantOS'}</h2>
      <div className="topbar-spacer" />
      <div className="user-menu" ref={ref}>
        <button className="user-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
          <span className="avatar">{initials(user?.name)}</span>
          <span className="user-meta">
            <strong>{user?.name}</strong>
            <span>Super Admin</span>
          </span>
          <ChevronDown size={16} color="var(--slate-400)" />
        </button>
        {open && (
          <div className="dropdown" role="menu">
            <Link to="/settings"><Settings size={16} /> Account settings</Link>
            <button className="danger" onClick={handleLogout}><LogOut size={16} /> Log out</button>
          </div>
        )}
      </div>
    </header>
  );
}
