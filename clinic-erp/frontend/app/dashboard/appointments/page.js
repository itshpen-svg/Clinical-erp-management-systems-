'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/AuthContext';

const STATUS_LABEL = {
  booked: 'Booked',
  checked_in: 'Checked in',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-show',
};

const EMPTY_FORM = { patientId: '', doctorId: '', apptDate: '', apptTime: '', reason: '' };

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function nowTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function AppointmentsPage() {
  const { user } = useAuth();
  const canDelete = user?.role === 'admin';

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [isWalkIn, setIsWalkIn] = useState(false);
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
    setError('');
    try {
      const data = await api.get(`/patients${patientSearch ? `?search=${encodeURIComponent(patientSearch)}` : ''}`);
      setPatients(data.patients);
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleWalkIn(checked) {
    setIsWalkIn(checked);
    if (checked) {
      setForm((f) => ({ ...f, apptDate: todayStr(), apptTime: nowTimeStr() }));
    }
  }

  async function handleBook(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      // Create the appointment first — normal appointments stay "booked".
      const created = await api.post('/appointments', form);

      // Walk-ins skip the waiting-room step and go straight into the OPD queue.
      if (isWalkIn) {
        await api.put(`/appointments/${created.appointment.id}`, { status: 'checked_in' });
      }

      setForm(EMPTY_FORM);
      setIsWalkIn(false);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id, status) {
    setError('');
    try {
      await api.put(`/appointments/${id}`, { status });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(appt) {
    const confirmed = window.confirm(
      `Delete this appointment for ${appt.patient_first_name} ${appt.patient_last_name} on ${new Date(appt.appt_date).toLocaleDateString()}? This cannot be undone.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await api.del(`/appointments/${appt.id}`);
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
          {/* Patient search */}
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

          {/* Walk-in checkbox */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: 14, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={isWalkIn}
              onChange={(e) => toggleWalkIn(e.target.checked)}
              style={{ width: 16, height: 16 }}
            />
            Walk-in — patient is here now, no advance booking needed. Sends them straight to the OPD queue.
          </label>

          <form onSubmit={handleBook}>
            {/* Doctor selection */}
            <div className="field">
              <label>Doctor</label>
              <select required value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                <option value="">— choose a doctor —</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.full_name}</option>
                ))}
              </select>
            </div>

            {/* Date/time — hidden for walk-ins since they're auto-filled to "now" */}
            {!isWalkIn && (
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
            )}

            {/* Reason */}
            <div className="field">
              <label>Reason for visit</label>
              <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="e.g. Follow-up checkup" />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving || !form.patientId}>
              {saving ? (isWalkIn ? 'Checking in…' : 'Booking…') : (isWalkIn ? 'Check in now' : 'Book appointment')}
            </button>
            {!form.patientId && (
              <span style={{ marginLeft: 12, fontSize: 13, color: 'var(--color-text-muted)' }}>
                Search and select a patient above first.
              </span>
            )}
          </form>
        </div>
      )}

      {/* Appointment list */}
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
              {canDelete && <th></th>}
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={canDelete ? 8 : 7} style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>}
            {!loading && appointments.length === 0 && (
              <tr><td colSpan={canDelete ? 8 : 7} style={{ color: 'var(--color-text-muted)' }}>No appointments yet.</td></tr>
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
                  {/* Check-in button for normal (booked) appointments */}
                  {a.status === 'booked' && (
                    <button className="btn btn-outline" onClick={() => updateStatus(a.id, 'checked_in')}>
                      Check in
                    </button>
                  )}
                  {/* Complete button */}
                  {a.status === 'checked_in' && (
                    <button className="btn btn-outline" onClick={() => updateStatus(a.id, 'completed')}>
                      Mark complete
                    </button>
                  )}
                </td>
                {/* Delete button, admin only */}
                {canDelete && (
                  <td>
                    <button
                      onClick={() => handleDelete(a)}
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