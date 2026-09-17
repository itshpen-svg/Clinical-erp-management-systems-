'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';

const STATUS_LABEL = {
  booked: 'Booked',
  checked_in: 'Checked in',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-show',
};

const EMPTY_FORM = { patientId: '', doctorId: '', apptDate: '', apptTime: '', reason: '' };

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await api.get('/appointments');
      setAppointments(data.appointments);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (showForm && doctors.length === 0) {
      api.get('/users?role=doctor').then((data) => setDoctors(data.users)).catch((err) => setError(err.message));
    }
  }, [showForm]);

  async function searchPatients(e) {
    e.preventDefault();
    try {
      const data = await api.get(`/patients${patientSearch ? `?search=${encodeURIComponent(patientSearch)}` : ''}`);
      setPatients(data.patients);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleBook(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/appointments', form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      await api.put(`/appointments/${id}`, { status });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>Appointments</h1>
          <p style={{ color: 'var(--color-text-muted)', margin: '4px 0 0', fontSize: 14 }}>
            Booking, check-in, and status for upcoming visits.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : 'Book appointment'}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      {showForm && (
        <div className="panel" style={{ padding: 20, marginBottom: 24 }}>
          <div className="field">
            <label>Find patient</label>
            <form onSubmit={searchPatients} style={{ display: 'flex', gap: 8 }}>
              <input
                placeholder="Search by name or phone…"
                value={patientSearch}
                onChange={(e) => setPatientSearch(e.target.value)}
                style={{ padding: '9px 11px', border: '1px solid var(--color-border)', borderRadius: 4, flex: 1 }}
              />
              <button type="submit" className="btn btn-outline">Search</button>
            </form>
          </div>

          {patients.length > 0 && (
            <div className="field">
              <label>Select patient</label>
              <select value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
                <option value="">— choose a patient —</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.first_name} {p.last_name} {p.phone ? `(${p.phone})` : ''}</option>
                ))}
              </select>
            </div>
          )}

          <form onSubmit={handleBook}>
            <div className="field">
              <label>Doctor</label>
              <select required value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                <option value="">— choose a doctor —</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.full_name}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="field">
                <label>Date</label>
                <input required type="date" value={form.apptDate} onChange={(e) => setForm({ ...form, apptDate: e.target.value })} />
              </div>
              <div className="field">
                <label>Time</label>
                <input required type="time" value={form.apptTime} onChange={(e) => setForm({ ...form, apptTime: e.target.value })} />
              </div>
            </div>

            <div className="field">
              <label>Reason for visit</label>
              <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="e.g. Follow-up checkup" />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving || !form.patientId}>
              {saving ? 'Booking…' : 'Book appointment'}
            </button>
            {!form.patientId && (
              <span style={{ marginLeft: 12, fontSize: 13, color: 'var(--color-text-muted)' }}>
                Search and select a patient above first.
              </span>
            )}
          </form>
        </div>
      )}

      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Date</th>
              <th>Time</th>
              <th>Status</th>
              <th>Reason</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>}
            {!loading && appointments.length === 0 && (
              <tr><td colSpan={7} style={{ color: 'var(--color-text-muted)' }}>No appointments yet.</td></tr>
            )}
            {appointments.map((a) => (
              <tr key={a.id}>
                <td>{a.patient_first_name} {a.patient_last_name}</td>
                <td>{a.doctor_name}</td>
                <td>{new Date(a.appt_date).toLocaleDateString()}</td>
                <td>{a.appt_time}</td>
                <td>
                  <span className={`status-dot status-${a.status}`} />
                  {STATUS_LABEL[a.status] || a.status}
                </td>
                <td>{a.reason || '—'}</td>
                <td>
                  {a.status === 'booked' && (
                    <button className="btn btn-outline" onClick={() => updateStatus(a.id, 'checked_in')}>
                      Check in
                    </button>
                  )}
                  {a.status === 'checked_in' && (
                    <button className="btn btn-outline" onClick={() => updateStatus(a.id, 'completed')}>
                      Mark complete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}