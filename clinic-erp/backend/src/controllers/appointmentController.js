const db = require('../config/db');
const { logAction } = require('../middleware/audit');

// GET /api/appointments?date=&doctorId=&status=
async function list(req, res, next) {
  try {
    const { date, doctorId, status } = req.query;
    const clauses = [];
    const params = [];

    if (date) { params.push(date); clauses.push(`a.appt_date = $${params.length}`); }
    if (doctorId) { params.push(doctorId); clauses.push(`a.doctor_id = $${params.length}`); }
    if (status) { params.push(status); clauses.push(`a.status = $${params.length}`); }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const result = await db.query(
      `SELECT a.*, p.first_name AS patient_first_name, p.last_name AS patient_last_name,
              u.full_name AS doctor_name
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN users u ON u.id = a.doctor_id
       ${where}
       ORDER BY a.appt_date, a.appt_time
       LIMIT 200`,
      params
    );
    res.json({ appointments: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const result = await db.query('SELECT * FROM appointments WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });
    res.json({ appointment: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// POST /api/appointments
async function create(req, res, next) {
  try {
    const { patientId, doctorId, apptDate, apptTime, reason, checkInNow } = req.body;
    if (!patientId || !doctorId || !apptDate || !apptTime) {
      return res.status(400).json({ error: 'patientId, doctorId, apptDate and apptTime are required.' });
    }

    // Walk-ins (a returning patient with no prior booking) skip straight to
    // "checked_in" so they show up in the OPD Queue immediately.
    const status = checkInNow ? 'checked_in' : 'booked';
    const checkedInAt = checkInNow ? new Date() : null;

    const result = await db.query(
      `INSERT INTO appointments (patient_id, doctor_id, appt_date, appt_time, reason, status, checked_in_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [patientId, doctorId, apptDate, apptTime, reason, status, checkedInAt]
    );

    await logAction(req.user.id, 'create', 'appointments', result.rows[0].id);
    res.status(201).json({ appointment: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/appointments/:id  (reschedule or update reason/status)
async function update(req, res, next) {
  try {
    const { apptDate, apptTime, status, reason } = req.body;
    const validStatuses = ['booked', 'checked_in', 'completed', 'cancelled', 'no_show'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${validStatuses.join(', ')}` });
    }

        const checkedInAt = status === 'checked_in' ? new Date() : null;

    const result = await db.query(
      `UPDATE appointments SET
        appt_date = COALESCE($1, appt_date),
        appt_time = COALESCE($2, appt_time),
        status = COALESCE($3, status),
        reason = COALESCE($4, reason),
        checked_in_at = COALESCE($6, checked_in_at)
       WHERE id = $5 RETURNING *`,
      [apptDate, apptTime, status, reason, req.params.id, checkedInAt]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });

    await logAction(req.user.id, 'update', 'appointments', req.params.id);
    res.json({ appointment: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const result = await db.query('DELETE FROM appointments WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });

    await logAction(req.user.id, 'delete', 'appointments', req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove };
