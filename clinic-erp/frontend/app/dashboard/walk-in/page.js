'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/AuthContext';

const EMPTY_NEW_PATIENT = {
  firstName: '',
  lastName: '',
  phone: '',
  gender: 'male',
  dateOfBirth: '',
};

export default function WalkInPage() {
  const { user } = useAuth();

  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [newPatient, setNewPatient] = useState(EMPTY_NEW_PATIENT);

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState('normal');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function loadDoctors() {
      try {
        const data = await api.get('/users?role=doctor');
        setDoctors(data.users || data || []);
      } catch (err) {
        console.warn('Could not load doctors', err.message);
      }
    }
    loadDoctors();
  }, []);

  async function handleSearch(e) {
    e.preventDefault();
    if (!search.trim()) return;

    setLoading(true);
    setError('');
    setSuccess('');
    setSelectedPatient(null);
    setShowNewPatient(false);

    try {
      const data = await api.get(`/patients?search=${encodeURIComponent(search.trim())}`);
      setPatients(data.patients || data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreatePatient(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const data = await api.post('/patients', newPatient);
      const patient = data.patient || data;
      setSelectedPatient(patient);
      setShowNewPatient(false);
      setSuccess('New patient registered successfully');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckIn(e) {
    e.preventDefault();
    if (!selectedPatient) {
      setError('Please select or register a patient first');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await api.post('/appointments', {
        patientId: selectedPatient.id,
        doctorId: doctorId || null,
        reason: reason || 'Walk-in',
        status: 'checked_in',
        priority: priority,
      });

      setSuccess(
        `${selectedPatient.first_name || selectedPatient.firstName} ${
          selectedPatient.last_name || selectedPatient.lastName
        } has been checked in and added to the OPD Queue.`
      );

      setSelectedPatient(null);
      setPatients([]);
      setSearch('');
      setReason('');
      setDoctorId('');
      setPriority('normal');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Walk-in Check-in</h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 24, fontSize: 14 }}>
        Register patients who arrive without an appointment and send them to the OPD Queue.
      </p>

      {error && <p className="error-text">{error}</p>}
      {success && (
        <p style={{ color: 'var(--color-success)', fontSize: 14, marginBottom: 16 }}>{success}</p>
      )}

      <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>1. Find Patient</h2>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <input
            style={{ flex: 1 }}
            placeholder="Search by name or phone number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching…' : 'Search'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setShowNewPatient(true);
              setSelectedPatient(null);
              setPatients([]);
            }}
          >
            + New Patient
          </button>
        </form>

        {patients.length > 0 && (
          <div style={{ marginTop: 12 }}>
            {patients.map((p) => (
              <div
                key={p.id}
                onClick={() => {
                  setSelectedPatient(p);
                  setShowNewPatient(false);
                }}
                style={{
                  padding: '10px 12px',
                  border: '1px solid var(--color-border)',
                  borderRadius: 6,
                  marginBottom: 8,
                  cursor: 'pointer',
                  background: selectedPatient?.id === p.id ? 'var(--color-primary-light)' : 'transparent',
                }}
              >
                <strong>
                  {p.first_name || p.firstName} {p.last_name || p.lastName}
                </strong>
                <span style={{ color: 'var(--color-text-muted)', marginLeft: 12, fontSize: 13 }}>
                  {p.phone} · {p.gender}
                </span>
              </div>
            ))}
          </div>
        )}

        {showNewPatient && (
          <form onSubmit={handleCreatePatient} style={{ marginTop: 16, borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
            <h3 style={{ fontSize: 15, marginBottom: 12 }}>Register New Patient</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="field">
                <label>First Name</label>
                <input
                  required
                  value={newPatient.firstName}
                  onChange={(e) => setNewPatient({ ...newPatient, firstName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Last Name</label>
                <input
                  required
                  value={newPatient.lastName}
                  onChange={(e) => setNewPatient({ ...newPatient, lastName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Phone</label>
                <input
                  required
                  value={newPatient.phone}
                  onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Gender</label>
                <select
                  value={newPatient.gender}
                  onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value })}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="field">
                <label>Date of Birth</label>
                <input
                  type="date"
                  value={newPatient.dateOfBirth}
                  onChange={(e) => setNewPatient({ ...newPatient, dateOfBirth: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: 12 }}>
              {saving ? 'Saving…' : 'Register Patient'}
            </button>
          </form>
        )}
      </div>

      {selectedPatient && (
        <div className="panel" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
            2. Check-in{' '}
            <span style={{ fontWeight: 500, color: 'var(--color-primary)' }}>
              {selectedPatient.first_name || selectedPatient.firstName}{' '}
              {selectedPatient.last_name || selectedPatient.lastName}
            </span>
          </h2>

          <form onSubmit={handleCheckIn}>
            <div className="field">
              <label>Chief Complaint / Reason</label>
              <input
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Fever and cough for 2 days"
              />
            </div>

            <div className="field">
              <label>Assign Doctor (optional)</label>
              <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                <option value="">Any available doctor</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.first_name || d.firstName} {d.last_name || d.lastName}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: 8 }}>
              {saving ? 'Checking in…' : 'Check-in & Add to OPD Queue'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}