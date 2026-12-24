'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/AuthContext';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', roles: null },
  { href: '/dashboard/patients', label: 'Patients', roles: ['admin', 'doctor', 'nurse', 'receptionist', 'accountant'] },
  { href: '/dashboard/appointments', label: 'Appointments', roles: ['admin', 'doctor', 'nurse', 'receptionist'] },
  { href: '/dashboard/opd-queue', label: 'OPD Queue', roles: ['admin', 'doctor', 'nurse', 'receptionist'] }, // ← added back
  { href: '/dashboard/medical-records', label: 'Medical Records', roles: ['admin', 'doctor', 'nurse'] },
  { href: '/dashboard/billing', label: 'Billing', roles: ['admin', 'accountant', 'receptionist', 'doctor'] },
  { href: '/dashboard/staff', label: 'Staff', roles: ['admin'] },
  { href: '/dashboard/opd-queue', label: 'OPD Queue', roles: ['admin', 'doctor', 'nurse', 'receptionist'] },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const items = NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  return (
    <aside
      style={{
        width: 220,
        minHeight: '100vh',
        background: 'var(--color-primary)',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px 0',
      }}
    >
      <div style={{ padding: '0 20px 24px', fontWeight: 700, fontSize: 17 }}>
        Clinic ERP
      </div>

      <nav style={{ flex: 1 }}>
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'block',
                padding: '10px 20px',
                fontSize: 14,
                textDecoration: 'none',
                color: active ? '#fff' : 'rgba(255,255,255,0.75)',
                background: active ? 'rgba(255,255,255,0.1)' : 'transparent',
                borderLeft: active
                  ? '3px solid var(--color-accent)'
                  : '3px solid transparent',
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div
        style={{
          padding: '16px 20px',
          borderTop: '1px solid rgba(255,255,255,0.15)',
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 500 }}>{user?.fullName}</div>
        <div
          style={{
            fontSize: 12,
            color: 'rgba(255,255,255,0.6)',
            marginBottom: 12,
          }}
        >
          {user?.role}
        </div>
        <button
          onClick={logout}
          className="btn btn-outline"
          style={{
            width: '100%',
            justifyContent: 'center',
            color: '#fff',
            borderColor: 'rgba(255,255,255,0.3)',
          }}
        >
          Log out
        </button>
      </div>
    </aside>
  );
}