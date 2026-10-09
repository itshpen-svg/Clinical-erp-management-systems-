'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/AuthContext';

const EMPTY_FORM = { fullName: '', email: '', password: '', role: 'doctor' };

const ROLE_LABEL = {
  admin: 'Admin',
  doctor: 'Doctor',
  nurse: 'Nurse',
  receptionist: 'Receptionist',
  accountant: 'Accountant',
};

export default function StaffPage() {
  const { user } = useAuth();

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function loadStaff() {
    setLoading(true);
    try {
      const data = await api.get('/users');
      setStaff(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadStaff(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const data = await api.post('/auth/register', form);
      setSuccess(`${data.user.full_name} added as ${ROLE_LABEL[data.user.role]}.`);
      setForm(EMPTY_FORM);
      setShowForm(false);
      loadStaff();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(member) {
    const confirmed = window.confirm(
      `Remove ${member.full_name}? They'll no longer be able to log in, but their past appointments and records stay intact.`
    );
    if (!confirmed) return;

    setError('');
    setSuccess('');
    try {
      const data = await api.put(`/users/${member.id}/deactivate`);
      setSuccess(data.message);
      loadStaff();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>Staff</h1>
          <p style={{ color: 'var(--color-text-muted)', margin: '4px 0 0', fontSize: 14 }}>
            Manage staff accounts and roles.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : 'Add staff'}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}
      {success && (
        <p style={{ color: 'var(--color-success)', fontSize: 13, marginTop: -8, marginBottom: 12 }}>{success}</p>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="panel" style={{ padding: 20, marginBottom: 24 }}>
          <div className="field">
            <label>Full name</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div className="field">
            <label>Email</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="field">
            <label>Temporary password</label>
            <input
              required
              type="text"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="They should change this after first login"
            />
          </div>
          <div className="field">
            <label>Role</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="doctor">Doctor</option>
              <option value="nurse">Nurse</option>
              <option value="receptionist">Receptionist</option>
              <option value="accountant">Accountant</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Adding…' : 'Add staff member'}
          </button>
        </form>
      )}

      <div className="panel">
        <table>
          <thead>
            <tr><th>Name</th><th>Role</th><th></th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={3} style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>}
            {!loading && staff.length === 0 && (
              <tr><td colSpan={3} style={{ color: 'var(--color-text-muted)' }}>No staff found.</td></tr>
            )}
            {staff.map((s) => (
              <tr key={s.id}>
                <td>{s.full_name}</td>
                <td>{ROLE_LABEL[s.role] || s.role}</td>
                <td>
                  {s.id !== user?.id && (
                    <button
                      onClick={() => handleRemove(s)}
                      style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: 13 }}
                    >
                      Remove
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