'use client';

import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/AuthContext';

const DISEASES = [
  'J06.9 - Acute upper respiratory infection',
  'J03.9 - Acute tonsillitis',
  'J02.9 - Acute pharyngitis',
  'J11.1 - Influenza',
  'J18.9 - Pneumonia',
  'J20.9 - Acute bronchitis',
  'J45.9 - Asthma',
  'I10 - Essential hypertension',
  'E11.9 - Type 2 diabetes mellitus',
  'K29.7 - Gastritis',
  'A09 - Gastroenteritis',
  'N39.0 - Urinary tract infection',
  'B54 - Malaria',
  'A01.0 - Typhoid fever',
  'G43.9 - Migraine',
  'G44.2 - Tension headache',
  'M54.5 - Low back pain',
  'J30.4 - Allergic rhinitis',
  'L30.9 - Dermatitis',
  'D64.9 - Anemia',
  'H10.9 - Conjunctivitis',
  'H66.9 - Otitis media',
  'Other (specify in notes)',
];

const EMPTY_FORM = {
  chiefComplaint: '',
  hpi: '',
  pastMedicalHistory: '',
  pastSurgicalHistory: '',
  familyHistory: '',
  socialHistory: '',
  allergies: '',
  examination: '',
  diagnoses: [],
  diagnosisNotes: '',
  prescription: '',
  plan: '',
};

export default function OpdQueuePage() {
  const { user } = useAuth();

  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [activeAppt, setActiveAppt] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [diseaseSearch, setDiseaseSearch] = useState('');

  async function loadQueue() {
    setLoading(true);
    setError('');
    try {
      const query =
        user?.role === 'doctor'
          ? `?status=checked_in&doctorId=${user.id}`
          : '?status=checked_in';

      const data = await api.get(`/appointments${query}`);
      const list = data.appointments || data || [];

      const sorted = [...list].sort((a, b) => {
        if (a.priority === 'urgent' && b.priority !== 'urgent') return -1;
        if (b.priority === 'urgent' && a.priority !== 'urgent') return 1;
        return (
          new Date(a.checked_in_at || a.appt_time || a.created_at) -
          new Date(b.checked_in_at || b.appt_time || b.created_at)
        );
      });

      setQueue(sorted);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue();
    const interval = setInterval(loadQueue, 30000);
    return () => clearInterval(interval);
  }, [user]);

  function openVisit(appt) {
    setActiveAppt(appt);
    setForm({
      ...EMPTY_FORM,
      chiefComplaint: appt.reason || '',
    });
    setDiseaseSearch('');
    setSuccess('');
    setError('');
  }

  function toggleDiagnosis(disease) {
    setForm((prev) => {
      const exists = prev.diagnoses.includes(disease);
      return {
        ...prev,
        diagnoses: exists
          ? prev.diagnoses.filter((d) => d !== disease)
          : [...prev.diagnoses, disease],
      };
    });
  }

  async function handleCompleteVisit(e) {
    e.preventDefault();
    if (!activeAppt) return;

    if (form.diagnoses.length === 0) {
      setError('Please select at least one diagnosis');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const fullNotes = `
CHIEF COMPLAINT:
${form.chiefComplaint || '-'}

HISTORY OF PRESENT ILLNESS:
${form.hpi || '-'}

PAST MEDICAL HISTORY:
${form.pastMedicalHistory || '-'}

PAST SURGICAL HISTORY:
${form.pastSurgicalHistory || '-'}

FAMILY HISTORY:
${form.familyHistory || '-'}

SOCIAL HISTORY:
${form.socialHistory || '-'}

ALLERGIES:
${form.allergies || 'None known'}

EXAMINATION:
${form.examination || '-'}

DIAGNOSIS:
${form.diagnoses.join('\n')}
${form.diagnosisNotes ? '\nNotes: ' + form.diagnosisNotes : ''}

TREATMENT / PLAN:
${form.plan || '-'}
      `.trim();

      await api.post('/medical-records', {
        patientId: activeAppt.patient_id,
        appointmentId: activeAppt.id,
        diagnosis: form.diagnoses.join('; '),
        prescription: form.prescription,
        notes: fullNotes,
      });

      await api.put(`/appointments/${activeAppt.id}`, {
        status: 'completed',
      });

      setSuccess(
        `Visit completed for ${activeAppt.patient_first_name} ${activeAppt.patient_last_name}`
      );
      setActiveAppt(null);
      loadQueue();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const filteredDiseases = DISEASES.filter((d) =>
    d.toLowerCase().includes(diseaseSearch.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>OPD Queue</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 14, margin: '4px 0 0' }}>
            Patients waiting to be seen
          </p>
        </div>
        <button className="btn" onClick={loadQueue} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}
      {success && (
        <p style={{ color: 'var(--color-success)', marginBottom: 16 }}>{success}</p>
      )}

      {/* ===================== FULL CONSULTATION FORM ===================== */}
      {activeAppt ? (
        <div className="panel" style={{ padding: 24, marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>
                {activeAppt.patient_first_name} {activeAppt.patient_last_name}
              </h2>
              <p style={{ color: 'var(--color-text-muted)', fontSize: 13, marginTop: 4 }}>
                Doctor: {activeAppt.doctor_name || 'Not assigned'}
                {activeAppt.priority === 'urgent' && (
                  <span style={{ color: '#c00', fontWeight: 600, marginLeft: 8 }}>• URGENT</span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveAppt(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleCompleteVisit}>
            {/* 1. HISTORY TAKING */}
            <h3 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 12px', borderBottom: '1px solid var(--color-border)', paddingBottom: 6 }}>
              1. History Taking
            </h3>

            <div className="field">
              <label>Chief Complaint *</label>
              <input
                required
                value={form.chiefComplaint}
                onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })}
                placeholder="Main reason the patient came today"
              />
            </div>

            <div className="field">
              <label>History of Present Illness (HPI)</label>
              <textarea
                rows={3}
                value={form.hpi}
                onChange={(e) => setForm({ ...form, hpi: e.target.value })}
                placeholder="Onset, duration, severity, associated symptoms..."
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="field">
                <label>Past Medical History</label>
                <textarea
                  rows={2}
                  value={form.pastMedicalHistory}
                  onChange={(e) => setForm({ ...form, pastMedicalHistory: e.target.value })}
                  placeholder="Hypertension, diabetes, asthma..."
                />
              </div>
              <div className="field">
                <label>Past Surgical History</label>
                <textarea
                  rows={2}
                  value={form.pastSurgicalHistory}
                  onChange={(e) => setForm({ ...form, pastSurgicalHistory: e.target.value })}
                  placeholder="Previous operations"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="field">
                <label>Family History</label>
                <textarea
                  rows={2}
                  value={form.familyHistory}
                  onChange={(e) => setForm({ ...form, familyHistory: e.target.value })}
                  placeholder="Relevant family diseases"
                />
              </div>
              <div className="field">
                <label>Social History</label>
                <textarea
                  rows={2}
                  value={form.socialHistory}
                  onChange={(e) => setForm({ ...form, socialHistory: e.target.value })}
                  placeholder="Smoking, alcohol, occupation..."
                />
              </div>
            </div>

            <div className="field">
              <label>Allergies</label>
              <input
                value={form.allergies}
                onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                placeholder="Drug allergies, food allergies... (or None known)"
              />
            </div>

            {/* 2. PHYSICAL EXAMINATION */}
            <h3 style={{ fontSize: 16, fontWeight: 600, margin: '24px 0 12px', borderBottom: '1px solid var(--color-border)', paddingBottom: 6 }}>
              2. Physical Examination
            </h3>

            <div className="field">
              <label>Examination Findings</label>
              <textarea
                rows={3}
                value={form.examination}
                onChange={(e) => setForm({ ...form, examination: e.target.value })}
                placeholder="Vital signs, general appearance, systemic findings..."
              />
            </div>

            {/* 3. DIAGNOSIS */}
            <h3 style={{ fontSize: 16, fontWeight: 600, margin: '24px 0 12px', borderBottom: '1px solid var(--color-border)', paddingBottom: 6 }}>
              3. Diagnosis (select one or more)
            </h3>

            <div className="field">
              <label>Search Disease</label>
              <input
                type="text"
                placeholder="Type to search disease..."
                value={diseaseSearch}
                onChange={(e) => setDiseaseSearch(e.target.value)}
                style={{ marginBottom: 8 }}
              />

              <div
                style={{
                  maxHeight: 180,
                  overflowY: 'auto',
                  border: '1px solid var(--color-border)',
                  borderRadius: 6,
                  padding: 8,
                }}
              >
                {filteredDiseases.map((disease) => (
                  <label
                    key={disease}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 4px',
                      cursor: 'pointer',
                      fontSize: 14,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.diagnoses.includes(disease)}
                      onChange={() => toggleDiagnosis(disease)}
                    />
                    {disease}
                  </label>
                ))}
              </div>

              {form.diagnoses.length > 0 && (
                <div style={{ marginTop: 10, fontSize: 13 }}>
                  <strong>Selected:</strong>
                  <ul style={{ margin: '4px 0 0 16px' }}>
                    {form.diagnoses.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="field">
              <label>Additional Diagnosis Notes</label>
              <textarea
                rows={2}
                value={form.diagnosisNotes}
                onChange={(e) => setForm({ ...form, diagnosisNotes: e.target.value })}
                placeholder="Any extra comments about the diagnosis"
              />
            </div>

            {/* 4. TREATMENT / PLAN */}
            <h3 style={{ fontSize: 16, fontWeight: 600, margin: '24px 0 12px', borderBottom: '1px solid var(--color-border)', paddingBottom: 6 }}>
              4. Treatment / Plan
            </h3>

            <div className="field">
              <label>Prescription</label>
              <textarea
                rows={3}
                value={form.prescription}
                onChange={(e) => setForm({ ...form, prescription: e.target.value })}
                placeholder="Medicine name, dose, frequency, duration..."
              />
            </div>

            <div className="field">
              <label>Plan / Advice</label>
              <textarea
                rows={3}
                value={form.plan}
                onChange={(e) => setForm({ ...form, plan: e.target.value })}
                placeholder="Investigations, follow-up, lifestyle advice, referral..."
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
              style={{ marginTop: 16 }}
            >
              {saving ? 'Saving…' : 'Save Medical Record & Complete Visit'}
            </button>
          </form>
        </div>
      ) : (
        /* QUEUE TABLE */
        <div className="panel">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Reason</th>
                <th>Priority</th>
                <th>Waiting since</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--color-text-muted)' }}>
                    Loading queue…
                  </td>
                </tr>
              )}

              {!loading && queue.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ color: 'var(--color-text-muted)' }}>
                    No patients waiting right now.
                  </td>
                </tr>
              )}

              {queue.map((a, index) => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 600, color: 'var(--color-text-muted)' }}>
                    {index + 1}
                  </td>
                  <td>
                    {a.patient_first_name} {a.patient_last_name}
                  </td>
                  <td>{a.doctor_name || 'Any doctor'}</td>
                  <td>{a.reason || '—'}</td>
                  <td>
                    {a.priority === 'urgent' ? (
                      <span style={{ color: '#c00', fontWeight: 600 }}>Urgent</span>
                    ) : (
                      'Normal'
                    )}
                  </td>
                  <td style={{ fontSize: 13 }}>
                    {a.checked_in_at
                      ? new Date(a.checked_in_at).toLocaleTimeString()
                      : a.appt_time || '—'}
                  </td>
                  <td>
                    <button className="btn btn-primary" onClick={() => openVisit(a)}>
                      See Patient
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}