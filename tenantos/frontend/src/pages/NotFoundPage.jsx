import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="not-found">
      <div>
        <h1>404</h1>
        <p style={{ color: 'var(--slate-500)', margin: '8px 0 20px' }}>This page does not exist.</p>
        <Link className="btn btn-primary" to="/dashboard">Back to dashboard</Link>
      </div>
    </div>
  );
}
