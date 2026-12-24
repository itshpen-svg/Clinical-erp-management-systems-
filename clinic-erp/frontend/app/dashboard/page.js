'use client';

import Link from 'next/link';
import { useAuth } from '../../lib/AuthContext';

const FEATURES = [
  {
    title: 'Patient Records',
    subtitle: 'EHR & Medical History',
    href: '/dashboard/patients',
    color: '#3B82F6',
    icon: '👤',
  },
  {
    title: 'Appointment Scheduling',
    subtitle: 'Online Booking & Reminders',
    href: '/dashboard/appointments',
    color: '#0EA5E9',
    icon: '📅',
  },
  {
  title: 'OPD Queue',
  subtitle: 'Diagnosis & Treatment Plan',
  href: '/dashboard/opd-queue',
  color: '#06B6D4',
  icon: '🩺',
},
  {
    title: 'Billing & Invoicing',
    subtitle: 'Insurance & Payments',
    href: '/dashboard/billing',
    color: '#10B981',
    icon: '💳',
  },
  {
    title: 'Inventory Management',
    subtitle: 'Stock & Supplies',
    href: '/dashboard/inventory',
    color: '#F59E0B',
    icon: '💊',
  },
  {
    title: 'Reports & Analytics',
    subtitle: 'Performance Insights',
    href: '/dashboard/reports',
    color: '#8B5CF6',
    icon: '📊',
  },
  {
    title: 'Staff Management',
    subtitle: 'Scheduling & HR',
    href: '/dashboard/staff',
    color: '#EC4899',
    icon: '👥',
  },
  {
  title: 'Data Security',
  subtitle: 'Privacy & Compliance',
  href: '/dashboard/security',
  color: '#6366F1',
  icon: '🔒',
},
];

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <h1
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: '#1e3a5f',
            margin: 0,
          }}
        >
          Clinic Management System
        </h1>
        <p
          style={{
            fontSize: 18,
            fontWeight: 600,
            color: '#f59e0b',
            margin: '8px 0 0',
          }}
        >
          Complete Guide for Your Clinic
        </p>
        <p style={{ color: 'var(--color-text-muted)', marginTop: 8, fontSize: 14 }}>
          Welcome{user?.fullName ? `, ${user.fullName}` : ''} · Choose a module to continue
        </p>
      </div>

      {/* Features grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}
      >
        {FEATURES.map((f) => (
          <Link
            key={f.title}
            href={f.href}
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div
              style={{
                background: '#fff',
                borderRadius: 16,
                padding: '22px 18px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 4px 14px rgba(30, 58, 95, 0.06)',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(30, 58, 95, 0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 14px rgba(30, 58, 95, 0.06)';
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  background: `${f.color}18`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                  marginBottom: 12,
                }}
              >
                {f.icon}
              </div>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: '#1e3a5f',
                  marginBottom: 4,
                }}
              >
                {f.title}
              </div>
              <div style={{ fontSize: 13, color: '#64748b' }}>{f.subtitle}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick note */}
      <p
        style={{
          textAlign: 'center',
          marginTop: 28,
          fontSize: 13,
          color: 'var(--color-text-muted)',
        }}
      >
        Telemedicine is not included · Focus on in-clinic OPD, records, billing & inventory
      </p>
    </div>
  );
}