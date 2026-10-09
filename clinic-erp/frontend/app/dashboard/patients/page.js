'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/AuthContext';

const EMPTY_FORM = { firstName: '', lastName: '', dob: '', gender: '', phone: '', email: '' };

export default function PatientsPage() {
  const { user } = useAuth();
  const canDelete = user?.role === 'admin';

  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadPatients(query = '') {
    setLoading(true);
    try {
      const data = await api.get(`/patients${query ? `?search=${encodeURIComponent(query)}` : ''}`);
      setPatients(data.patients);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadPatients(); }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadPatients(search);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/patients', form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      loadPatients(search);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(patient) {
    const confirmed = window.confirm(
      `Delete ${patient.first_name} ${patient.last_name}? This also removes their appointments, records, and invoices. This cannot be undone.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await api.del(`/patients/${patient.id}`);
      loadPatients(search);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>Patients</h1>
          <p style={{ color: 'var(--color-text-muted)', margin: '4px 0 0', fontSize: 14 }}>
            {patients.length} shown
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : 'Register patient'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="panel" style={{ padding: 20, marginBottom: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="field">
              <label>First name</label>
              <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            </div>
            <div className="field">
              <label>Last name</label>
              <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
            <div className="field">
              <label>Date of birth</label>
              <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
            </div>
            <div className="field">
              <label>Gender</label>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="">—</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="btn btn-primary">Save patient</button>
        </form>
      )}

      <form onSubmit={handleSearchSubmit} style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
        <input
          placeholder="Search by name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '9px 11px', border: '1px solid var(--color-border)', borderRadius: 4, flex: 1, maxWidth: 320 }}
        />
        <button type="submit" className="btn btn-outline">Search</button>
      </form>

      {error && !showForm && <p className="error-text">{error}</p>}

      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Gender</th>
              <th>DOB</th>
              <th>Phone</th>
              <th>Registered</th>
              {canDelete && <th></th>}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={canDelete ? 6 : 5} style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>
            )}
            {!loading && patients.length === 0 && (
              <tr><td colSpan={canDelete ? 6 : 5} style={{ color: 'var(--color-text-muted)' }}>No patients found.</td></tr>
            )}
            {patients.map((p) => (
              <tr key={p.id}>
                <td>{p.first_name} {p.last_name}</td>
                <td>{p.gender || '—'}</td>
                <td>{p.dob ? new Date(p.dob).toLocaleDateString() : '—'}</td>
                <td>{p.phone || '—'}</td>
                <td>{new Date(p.created_at).toLocaleDateString()}</td>
                {canDelete && (
                  <td>
                    <button
                      onClick={() => handleDelete(p)}
                      style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: 13 }}
                    >
                      Delete
                    </button>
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