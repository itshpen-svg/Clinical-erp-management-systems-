'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';

const STATUS_LABEL = {
  unpaid: 'Unpaid',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  void: 'Void',
};

export default function BillingPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/invoices')
      .then((data) => setInvoices(data.invoices))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const totalOutstanding = invoices
    .filter((i) => i.status !== 'paid' && i.status !== 'void')
    .reduce((sum, i) => sum + Number(i.total_amount), 0);

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Billing</h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 20, fontSize: 14 }}>
        Outstanding balance across all unpaid invoices: <strong>ETB {totalOutstanding.toFixed(2)}</strong>
      </p>

      {error && <p className="error-text">{error}</p>}

      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Total</th>
              <th>Status</th>
              <th>Issued</th>
              <th>Due</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>}
            {!loading && invoices.length === 0 && (
              <tr><td colSpan={5} style={{ color: 'var(--color-text-muted)' }}>No invoices yet.</td></tr>
            )}
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td>{inv.patient_first_name} {inv.patient_last_name}</td>
                <td>ETB {Number(inv.total_amount).toFixed(2)}</td>
                <td>
                  <span className={`status-dot status-${inv.status}`} />
                  {STATUS_LABEL[inv.status] || inv.status}
                </td>
                <td>{new Date(inv.issued_date).toLocaleDateString()}</td>
                <td>{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
