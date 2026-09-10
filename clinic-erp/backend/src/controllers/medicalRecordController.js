const db = require('../config/db');
const { logAction } = require('../middleware/audit');

// GET /api/medical-records/patient/:patientId
async function listForPatient(req, res, next) {
  try {
    const result = await db.query(
      `SELECT mr.*, u.full_name AS doctor_name
       FROM medical_records mr
       JOIN users u ON u.id = mr.doctor_id
       WHERE mr.patient_id = $1
       ORDER BY mr.visit_date DESC`,
      [req.params.patientId]
    );
    res.json({ records: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/medical-records
async function create(req, res, next) {
  try {
    const { patientId, appointmentId, diagnosis, prescription, notes, visitDate } = req.body;
    if (!patientId || !diagnosis) {
      return res.status(400).json({ error: 'patientId and diagnosis are required.' });
    }

    const result = await db.query(
      `INSERT INTO medical_records
        (patient_id, doctor_id, appointment_id, visit_date, diagnosis, prescription, notes)
       VALUES ($1,$2,$3, COALESCE($4, CURRENT_DATE), $5,$6,$7)
       RETURNING *`,
      [patientId, req.user.id, appointmentId || null, visitDate || null, diagnosis, prescription, notes]
    );

    await logAction(req.user.id, 'create', 'medical_records', result.rows[0].id);
    res.status(201).json({ record: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { listForPatient, create };
