const db = require('../config/db');
const { logAction } = require('../middleware/audit');

// GET /api/departments
async function list(req, res, next) {
  try {
    const result = await db.query(
      `SELECT d.*, COUNT(u.id) AS staff_count
       FROM departments d
       LEFT JOIN users u ON u.department_id = d.id AND u.is_active = true
       GROUP BY d.id
       ORDER BY d.name`
    );
    res.json({ departments: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/departments  (admin only)
async function create(req, res, next) {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required.' });

    const result = await db.query(
      'INSERT INTO departments (name, description) VALUES ($1, $2) RETURNING *',
      [name, description || null]
    );

    await logAction(req.user.id, 'create', 'departments', result.rows[0].id);
    res.status(201).json({ department: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A department with that name already exists.' });
    }
    next(err);
  }
}

// PUT /api/departments/:id  (admin only)
async function update(req, res, next) {
  try {
    const { name, description } = req.body;
    const result = await db.query(
      `UPDATE departments SET
        name = COALESCE($1, name),
        description = COALESCE($2, description)
       WHERE id = $3 RETURNING *`,
      [name, description, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Department not found.' });

    await logAction(req.user.id, 'update', 'departments', req.params.id);
    res.json({ department: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/departments/:id  (admin only)
async function remove(req, res, next) {
  try {
    const result = await db.query('DELETE FROM departments WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Department not found.' });

    await logAction(req.user.id, 'delete', 'departments', req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };