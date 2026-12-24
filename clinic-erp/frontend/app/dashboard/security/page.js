'use client';

import { useAuth } from '../../../lib/AuthContext';

export default function SecurityPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <div style={{ maxWidth: 900 }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>
        Data Security
      </h1>
      <p
        style={{
          color: 'var(--color-text-muted)',
          marginBottom: 24,
          fontSize: 14,
        }}
      >
        Privacy, access control, encryption in transit, backup & archiving for
        the clinic system
      </p>

      <div style={{ display: 'grid', gap: 16 }}>
        {/* 1. Strict access controls */}
        <div className="panel" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px' }}>
            1. Strict access controls
          </h2>
          <p
            style={{
              fontSize: 14,
              color: 'var(--color-text-muted)',
              marginBottom: 12,
            }}
          >
            Only authorized roles can open each module.
          </p>
          <ul style={{ fontSize: 14, margin: 0, paddingLeft: 18 }}>
            <li>
              <strong>Admin</strong> – full access, staff, security, backups
            </li>
            <li>
              <strong>Doctor</strong> – OPD queue, medical records, patients
            </li>
            <li>
              <strong>Receptionist</strong> – patients, appointments, check-in
            </li>
            <li>
              <strong>Nurse</strong> – patients, OPD support, records
            </li>
            <li>
              <strong>Accountant</strong> – billing
            </li>
          </ul>
          <p style={{ fontSize: 13, marginTop: 12 }}>
            Logged in as:{' '}
            <strong>{user?.fullName || user?.email || '—'}</strong> (
            {user?.role || '—'})
          </p>
        </div>

        {/* 2. Secure lock */}
        <div className="panel" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px' }}>
            2. Secure lock
          </h2>
          <ul style={{ fontSize: 14, margin: 0, paddingLeft: 18 }}>
            <li>Password login with secure session tokens (JWT)</li>
            <li>Change the default admin password after first login</li>
            <li>Log out when leaving the computer</li>
            <li>Do not share staff usernames or passwords</li>
            <li>Lock the clinic PC when unattended</li>
          </ul>
        </div>

        {/* 3. Encryption */}
        <div className="panel" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px' }}>
            3. Encryption & transport security
          </h2>
          <ul style={{ fontSize: 14, margin: 0, paddingLeft: 18 }}>
            <li>Passwords are stored as secure hashes (never plain text)</li>
            <li>API access uses token-based authentication</li>
            <li>
              In production, use <strong>HTTPS (SSL/TLS)</strong> so data is
              encrypted on the network
            </li>
            <li>
              Optional: encrypt sensitive database fields at rest with a server
              key
            </li>
            <li>
              Messenger-style end-to-end encryption is not used, because doctors,
              nurses and admin must open the same clinical record
            </li>
          </ul>
        </div>

        {/* 4. Backup & archiving */}
        <div className="panel" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px' }}>
            4. Backup & archiving
          </h2>
          <p
            style={{
              fontSize: 14,
              color: 'var(--color-text-muted)',
              marginBottom: 12,
            }}
          >
            Protect patient data against power cuts, disk failure, or accidental
            deletion.
          </p>
          <ul style={{ fontSize: 14, margin: 0, paddingLeft: 18 }}>
            <li>Take a database backup every day</li>
            <li>Keep weekly and monthly archive copies</li>
            <li>Store at least one copy offline or on another drive</li>
            <li>Test restore at least once a month</li>
          </ul>

          {isAdmin && (
            <div
              style={{
                marginTop: 16,
                padding: 12,
                background: '#f8fafc',
                borderRadius: 8,
                fontSize: 13,
              }}
            >
              <strong>Admin backup command:</strong>
              <pre style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>
                {`docker compose exec db pg_dump -U clinic_user clinic_erp > backup_$(date +%Y%m%d).sql`}
              </pre>
            </div>
          )}
        </div>

        {/* 5. Privacy */}
        <div className="panel" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px' }}>
            5. Privacy & compliance
          </h2>
          <ul style={{ fontSize: 14, margin: 0, paddingLeft: 18 }}>
            <li>Open patient records only for care or official duty</li>
            <li>Do not export or share data without authorization</li>
            <li>Remove staff access when they leave the clinic</li>
            <li>Keep backups and printed records in a safe place</li>
          </ul>
        </div>
      </div>
    </div>
  );
}