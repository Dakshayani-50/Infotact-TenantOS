import { Layers } from 'lucide-react';

export default function Logo({ subtitle = true }) {
  return (
    <span className="logo">
      <span className="logo-mark">
        <Layers size={20} strokeWidth={2.2} />
      </span>
      <span>
        <span className="logo-text">
          Tenant<span>OS</span>
        </span>
        {subtitle && <span className="logo-sub">Super Admin</span>}
      </span>
    </span>
  );
}
