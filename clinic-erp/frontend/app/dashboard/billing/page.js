'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/AuthContext';

const STATUS_LABEL = {
  unpaid: 'Unpaid',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  void: 'Void',
};

const EMPTY_ITEM = { description: '', quantity: 1, unitPrice: '' };

export default function BillingPage() {
  const { user } = useAuth();
  const canVoid = user?.role === 'admin';

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);

  const [payingInvoiceId, setPayingInvoiceId] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [payingSaving, setPayingSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await api.get('/invoices');
      setInvoices(data.invoices);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const totalOutstanding = invoices
    .filter((i) => i.status !== 'paid' && i.status !== 'void')
    .reduce((sum, i) => sum + Number(i.total_amount), 0);

  async function searchPatients(e) {
    e.preventDefault();
    try {
      const data = await api.get(`/patients${patientSearch ? `?search=${encodeURIComponent(patientSearch)}` : ''}`);
      setPatients(data.patients);
    } catch (err) {
      setError(err.message);
    }
  }

  function updateItem(index, field, value) {
    const next = [...items];
    next[index] = { ...next[index], [field]: value };
    setItems(next);
  }

  function addItem() {
    setItems([...items, { ...EMPTY_ITEM }]);
  }

  function removeItem(index) {
    setItems(items.filter((_, i) => i !== index));
  }

  const invoiceTotal = items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );

  async function handleCreateInvoice(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/invoices', {
        patientId: selectedPatientId,
        items: items.map((it) => ({
          description: it.description,
          quantity: Number(it.quantity),
          unitPrice: Number(it.unitPrice),
        })),
        dueDate: dueDate || undefined,
      });
      setShowForm(false);
      setSelectedPatientId('');
      setPatients([]);
      setPatientSearch('');
      setItems([{ ...EMPTY_ITEM }]);
      setDueDate('');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRecordPayment(invoiceId) {
    setError('');
    setPayingSaving(true);
    try {
      await api.post(`/invoices/${invoiceId}/payments`, {
        amount: Number(paymentAmount),
        method: paymentMethod,
      });
      setPayingInvoiceId(null);
      setPaymentAmount('');
      setPaymentMethod('cash');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setPayingSaving(false);
    }
  }

  async function handleVoid(invoice) {
    const confirmed = window.confirm(
      `Void this invoice for ${invoice.patient_first_name} ${invoice.patient_last_name} (ETB ${Number(invoice.total_amount).toFixed(2)})? The record stays for your audit trail, but it will no longer count toward outstanding balance.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await api.put(`/invoices/${invoice.id}/void`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>Billing</h1>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : 'Create invoice'}
        </button>
      </div>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 20, fontSize: 14 }}>
        Outstanding balance across all unpaid invoices: <strong>ETB {totalOutstanding.toFixed(2)}</strong>
      </p>

      {error && <p className="error-text">{error}</p>}

      {showForm && (
        <form onSubmit={handleCreateInvoice} className="panel" style={{ padding: 20, marginBottom: 24 }}>
          <div className="field">
            <label>Find patient</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                placeholder="Search by name or phone…"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                style={{ padding: '9px 11px', border: '1px solid var(--color-border)', borderRadius: 4, flex: 1 }}
              />
              <button type="button" className="btn btn-outline" onClick={searchPatients}>Search</button>
            </div>
          </div>

          {patients.length > 0 && (
            <div className="field">
              <label>Select patient</label>
              <select required value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)}>
                <option value="">— choose a patient —</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.first_name} {p.last_name} {p.phone ? `(${p.phone})` : ''}</option>
                ))}
              </select>
            </div>
          )}

          <label style={{ fontSize: 13, color: 'var(--color-text-muted)', display: 'block', marginBottom: 8 }}>
            Line items
          </label>
          {items.map((item, index) => (
            <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 8, marginBottom: 8, alignItems: 'center' }}>
              <input
                required
                placeholder="Description (e.g. Consultation fee)"
                value={item.description}
                onChange={(e) => updateItem(index, 'description', e.target.value)}
                style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 4 }}
              />
              <input
                required
                type="number"
                min="1"
                placeholder="Qty"
                value={item.quantity}
                onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 4 }}
              />
              <input
                required
                type="number"
                min="0"
                step="0.01"
                placeholder="Unit price (ETB)"
                value={item.unitPrice}
                onChange={(e) => updateItem(index, 'unitPrice', e.target.value)}
                style={{ padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 4 }}
              />
              {items.length > 1 && (
                <button type="button" onClick={() => removeItem(index)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }}>
                  ✕
                </button>
              )}
            </div>
          ))}
          <button type="button" className="btn btn-outline" onClick={addItem} style={{ marginBottom: 16 }}>
            + Add line item
          </button>

          <div className="field" style={{ maxWidth: 240 }}>
            <label>Due date (optional)</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>

          <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 16 }}>
            Total: ETB {invoiceTotal.toFixed(2)}
          </p>

          <button type="submit" className="btn btn-primary" disabled={saving || !selectedPatientId}>
            {saving ? 'Creating…' : 'Create invoice'}
          </button>
          {!selectedPatientId && (
            <span style={{ marginLeft: 12, fontSize: 13, color: 'var(--color-text-muted)' }}>
              Search and select a patient above first.
            </span>
          )}
        </form>
      )}

      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Total</th>
              <th>Status</th>
              <th>Issued</th>
              <th>Due</th>
              <th></th>
              {canVoid && <th></th>}
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={canVoid ? 7 : 6} style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>}
            {!loading && invoices.length === 0 && (
              <tr><td colSpan={canVoid ? 7 : 6} style={{ color: 'var(--color-text-muted)' }}>No invoices yet.</td></tr>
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
                <td>
                  {(inv.status === 'unpaid' || inv.status === 'partially_paid') && (
                    payingInvoiceId === inv.id ? (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Amount"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          style={{ width: 90, padding: '6px 8px', border: '1px solid var(--color-border)', borderRadius: 4 }}
                        />
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          style={{ padding: '6px 8px', border: '1px solid var(--color-border)', borderRadius: 4 }}
                        >
                          <option value="cash">Cash</option>
                          <option value="card">Card</option>
                          <option value="mobile_money">Mobile money</option>
                          <option value="insurance">Insurance</option>
                        </select>
                        <button
                          className="btn btn-primary"
                          disabled={payingSaving || !paymentAmount}
                          onClick={() => handleRecordPayment(inv.id)}
                        >
                          {payingSaving ? '…' : 'Save'}
                        </button>
                        <button className="btn btn-outline" onClick={() => setPayingInvoiceId(null)}>Cancel</button>
                      </div>
                    ) : (
                      <button className="btn btn-outline" onClick={() => setPayingInvoiceId(inv.id)}>
                        Record payment
                      </button>
                    )
                  )}
                </td>
                {canVoid && (
                  <td>
                    {inv.status !== 'void' && (
                      <button
                        onClick={() => handleVoid(inv)}
                        style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: 13 }}
                      >
                        Void
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}