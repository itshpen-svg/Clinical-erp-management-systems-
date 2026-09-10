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

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Appointments</h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 20, fontSize: 14 }}>
        Booking, check-in, and status for upcoming visits.
      </p>

      {error && <p className="error-text">{error}</p>}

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
