'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../../../../lib/api';

const EMPTY_FORM = { name: '', description: '' };

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [deptData, staffData] = await Promise.all([
        api.get('/departments'),
        api.get('/users'),
      ]);
      setDepartments(deptData.departments);
      setStaff(staffData.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await api.post('/departments', form);
      setForm(EMPTY_FORM);
      setShowForm(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(dept) {
    const confirmed = window.confirm(
      `Delete "${dept.name}"? Staff assigned to it will become unassigned. This cannot be undone.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await api.del(`/departments/${dept.id}`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAssign(userId, departmentId) {
    setError('');
    setSuccess('');
    try {
      await api.put(`/users/${userId}/department`, { departmentId: departmentId || null });
      setSuccess('Assignment updated.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <Link href="/dashboard/settings" style={{ fontSize: 13, color: 'var(--color-text-muted)', textDecoration: 'underline' }}>
        ← back to Settings
      </Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '12px 0 20px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>Departments & Staff Mapping</h1>
        <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
          {showForm ? 'Cancel' : 'Add department'}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}
      {success && (
        <p style={{ color: 'var(--color-success)', fontSize: 13, marginTop: -8, marginBottom: 12 }}>{success}</p>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="panel" style={{ padding: 20, marginBottom: 24 }}>
          <div className="field">
            <label>Department name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Pediatrics" />
          </div>
          <div className="field">
            <label>Description (optional)</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Adding…' : 'Add department'}
          </button>
        </form>
      )}

      <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Departments</h2>
      <div className="panel" style={{ marginBottom: 32 }}>
        <table>
          <thead>
            <tr><th>Name</th><th>Description</th><th>Staff</th><th></th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>}
            {!loading && departments.length === 0 && (
              <tr><td colSpan={4} style={{ color: 'var(--color-text-muted)' }}>No departments yet.</td></tr>
            )}
            {departments.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td>
                <td>{d.description || '—'}</td>
                <td>{d.staff_count}</td>
                <td>
                  <button
                    onClick={() => handleDelete(d)}
                    style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: 13 }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Staff department mapping</h2>
      <div className="panel">
        <table>
          <thead>
            <tr><th>Name</th><th>Role</th><th>Department</th></tr>
          </thead>
          <tbody>
            {!loading && staff.length === 0 && (
              <tr><td colSpan={3} style={{ color: 'var(--color-text-muted)' }}>No staff found.</td></tr>
            )}
            {staff.map((s) => (
              <tr key={s.id}>
                <td>{s.full_name}</td>
                <td style={{ textTransform: 'capitalize' }}>{s.role}</td>
                <td>
                  <select
                    value={s.department_id || ''}
                    onChange={(e) => handleAssign(s.id, e.target.value)}
                  >
                    <option value="">— unassigned —</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}