const db = require('../config/db');
const { logAction } = require('../middleware/audit');

// GET /api/patients?search=
async function list(req, res, next) {
  try {
    const { search } = req.query;
    let result;
    if (search) {
      result = await db.query(
        `SELECT * FROM patients
         WHERE first_name ILIKE $1 OR last_name ILIKE $1 OR phone ILIKE $1
         ORDER BY created_at DESC LIMIT 100`,
        [`%${search}%`]
      );
    } else {
      result = await db.query('SELECT * FROM patients ORDER BY created_at DESC LIMIT 100');
    }
    res.json({ patients: result.rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/patients/:id
async function getById(req, res, next) {
  try {
    const result = await db.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Patient not found.' });
    res.json({ patient: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// POST /api/patients
async function create(req, res, next) {
  try {
    const { firstName, lastName, dob, gender, phone, email, address, bloodGroup, emergencyContact } = req.body;
    if (!firstName || !lastName) {
      return res.status(400).json({ error: 'firstName and lastName are required.' });
    }

    const result = await db.query(
      `INSERT INTO patients
        (first_name, last_name, dob, gender, phone, email, address, blood_group, emergency_contact, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [firstName, lastName, dob || null, gender || null, phone, email, address, bloodGroup, emergencyContact, req.user.id]
    );

    await logAction(req.user.id, 'create', 'patients', result.rows[0].id);
    res.status(201).json({ patient: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/patients/:id
async function update(req, res, next) {
  try {
    const { firstName, lastName, dob, gender, phone, email, address, bloodGroup, emergencyContact } = req.body;
    const result = await db.query(
      `UPDATE patients SET
        first_name = COALESCE($1, first_name),
        last_name = COALESCE($2, last_name),
        dob = COALESCE($3, dob),
        gender = COALESCE($4, gender),
        phone = COALESCE($5, phone),
        email = COALESCE($6, email),
        address = COALESCE($7, address),
        blood_group = COALESCE($8, blood_group),
        emergency_contact = COALESCE($9, emergency_contact)
       WHERE id = $10
       RETURNING *`,
      [firstName, lastName, dob, gender, phone, email, address, bloodGroup, emergencyContact, req.params.id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Patient not found.' });

    await logAction(req.user.id, 'update', 'patients', req.params.id);
    res.json({ patient: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/patients/:id
async function remove(req, res, next) {
  try {
    const result = await db.query('DELETE FROM patients WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Patient not found.' });

    await logAction(req.user.id, 'delete', 'patients', req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove };
