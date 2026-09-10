'use client';

import { useAuth } from '../../lib/AuthContext';

export default function DashboardHome() {
  const { user } = useAuth();

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>
        Good to see you, {user?.fullName?.split(' ')[0]}
      </h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 28 }}>
        Signed in as {user?.role}. Use the sidebar to jump into patients, appointments, or billing.
      </p>

      <div className="panel" style={{ padding: 20 }}>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--color-text-muted)' }}>
          This overview is a placeholder — wire in real counts (today&apos;s appointments,
          outstanding invoices, new patients this week) once the API has enough data to summarize.
        </p>
      </div>
    </div>
  );
}
