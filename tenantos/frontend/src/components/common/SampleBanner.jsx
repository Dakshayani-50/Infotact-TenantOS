import { FlaskConical } from 'lucide-react';
import { USE_MOCK } from '../../constants';

// Shown on every page while sample data is active so nobody mistakes it for real statistics.
export default function SampleBanner() {
  if (!USE_MOCK) return null;
  return (
    <div className="alert alert-warn sample-banner" role="note">
      <FlaskConical size={18} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>
        <strong>Sample data mode.</strong> All numbers on this screen are fictional development data, not real platform statistics.
      </span>
    </div>
  );
}
