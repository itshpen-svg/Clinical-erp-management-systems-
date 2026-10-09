'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/AuthContext';

export default function MedicalRecordsPage() {
  const { user } = useAuth();
  const canCreate = user?.role === 'admin' || user?.role === 'doctor';
  const canDelete = user?.role === 'admin';

  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [error, setError] = useState('');

  const [diseases, setDiseases] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ diagnosis: '', prescription: '', notes: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/diseases').then((data) => setDiseases(data.diseases)).catch(() => {});
  }, []);

  async function searchPatients(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await api.get(`/patients${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      setPatients(data.patients);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadRecords(patient) {
    setSelectedPatient(patient);
    setShowForm(false);
    setLoadingRecords(true);
    setError('');
    try {
      const data = await api.get(`/medical-records/patient/${patient.id}`);
      setRecords(data.records);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingRecords(false);
    }
  }

  async function handleAddRecord(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/medical-records', {
        patientId: selectedPatient.id,
        diagnosis: form.diagnosis,
        prescription: form.prescription,
        notes: form.notes,
      });
      setForm({ diagnosis: '', prescription: '', notes: '' });
      setShowForm(false);
      loadRecords(selectedPatient);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRecord(record) {
    const confirmed = window.confirm(
      `Delete this record (${record.diagnosis}) from ${new Date(record.visit_date).toLocaleDateString()}? This cannot be undone.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await api.del(`/medical-records/${record.id}`);
      loadRecords(selectedPatient);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Medical Records</h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 20, fontSize: 14 }}>
        Search for a patient to view their visit history{canCreate ? ' or add a new record.' : '.'}
      </p>

      {error && <p className="error-text">{error}</p>}

      <form onSubmit={searchPatients} style={{ marginBottom: 20, display: 'flex', gap: 8 }}>
        <input
          placeholder="Search patient by name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '9px 11px', border: '1px solid var(--color-border)', borderRadius: 4, flex: 1, maxWidth: 320 }}
        />
        <button type="submit" className="btn btn-outline">Search</button>
      </form>

      {patients.length > 0 && !selectedPatient && (
        <div className="panel" style={{ marginBottom: 24 }}>
          <table>
            <thead>
              <tr><th>Name</th><th>Phone</th><th></th></tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id}>
                  <td>{p.first_name} {p.last_name}</td>
                  <td>{p.phone || '—'}</td>
                  <td>
                    <button className="btn btn-outline" onClick={() => loadRecords(p)}>
                      View records
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedPatient && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
                {selectedPatient.first_name} {selectedPatient.last_name}
              </h2>
              <button
                onClick={() => { setSelectedPatient(null); setRecords([]); }}
                style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', fontSize: 13, padding: 0, cursor: 'pointer', textDecoration: 'underline' }}
              >
                ← back to search
              </button>
            </div>
            {canCreate && (
              <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
                {showForm ? 'Cancel' : 'Add record'}
              </button>
            )}
          </div>

          {showForm && (
            <form onSubmit={handleAddRecord} className="panel" style={{ padding: 20, marginBottom: 24 }}>
              <div className="field">
                <label>Diagnosis</label>
                <input
                  required
                  list="diseases-list"
                  value={form.diagnosis}
                  onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                  placeholder="Start typing to search, or enter your own"
                />
                <datalist id="diseases-list">
                  {diseases.map((d) => (
                    <option key={d.id} value={d.name} />
                  ))}
                </datalist>
              </div>
              <div className="field">
                <label>Prescription</label>
                <textarea
                  rows={2}
                  value={form.prescription}
                  onChange={(e) => setForm({ ...form, prescription: e.target.value })}
                  placeholder="e.g. Cetirizine 10mg once daily for 7 days"
                />
              </div>
              <div className="field">
                <label>Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Any additional observations"
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save record'}
              </button>
            </form>
          )}

          <div className="panel">
            <table>
              <thead>
                <tr>
                  <th>Date</th><th>Doctor</th><th>Diagnosis</th><th>Prescription</th><th>Notes</th>
                  {canDelete && <th></th>}
                </tr>
              </thead>
              <tbody>
                {loadingRecords && (
                  <tr><td colSpan={canDelete ? 6 : 5} style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>
                )}
                {!loadingRecords && records.length === 0 && (
                  <tr><td colSpan={canDelete ? 6 : 5} style={{ color: 'var(--color-text-muted)' }}>No records yet for this patient.</td></tr>
                )}
                {records.map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.visit_date).toLocaleDateString()}</td>
                    <td>{r.doctor_name}</td>
                    <td>{r.diagnosis}</td>
                    <td>{r.prescription || '—'}</td>
                    <td>{r.notes || '—'}</td>
                    {canDelete && (
                      <td>
                        <button
                          onClick={() => handleDeleteRecord(r)}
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
      )}
    </div>
  );
}