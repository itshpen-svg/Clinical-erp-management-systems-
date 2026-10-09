const db = require('../config/db');
const { logAction } = require('../middleware/audit');

// GET /api/users?role=doctor
async function list(req, res, next) {
  try {
    const { role } = req.query;
    let result;
    if (role) {
      result = await db.query(
        `SELECT u.id, u.full_name, u.role, u.department_id, d.name AS department_name
         FROM users u LEFT JOIN departments d ON d.id = u.department_id
         WHERE u.role = $1 AND u.is_active = true ORDER BY u.full_name`,
        [role]
      );
    } else {
      result = await db.query(
        `SELECT u.id, u.full_name, u.role, u.department_id, d.name AS department_name
         FROM users u LEFT JOIN departments d ON d.id = u.department_id
         WHERE u.is_active = true ORDER BY u.full_name`
      );
    }
    res.json({ users: result.rows });
  } catch (err) {
    next(err);
  }
}

// PUT /api/users/:id/department  (admin only)
async function assignDepartment(req, res, next) {
  try {
    const { departmentId } = req.body;
    const result = await db.query(
      'UPDATE users SET department_id = $1 WHERE id = $2 RETURNING id, full_name, role, department_id',
      [departmentId || null, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found.' });

    await logAction(req.user.id, 'update', 'users', req.params.id);
    res.json({ user: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/users/:id/deactivate  (admin only)
// Soft-delete: keeps the account for historical/audit purposes (appointments and
// medical records they created still reference them) but blocks login and hides
// them from staff lists going forward.
async function deactivate(req, res, next) {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: 'You cannot deactivate your own account.' });
    }

    const result = await db.query(
      'UPDATE users SET is_active = false WHERE id = $1 RETURNING id, full_name',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found.' });

    await logAction(req.user.id, 'deactivate', 'users', req.params.id);
    res.json({ message: `${result.rows[0].full_name} has been removed.` });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, assignDepartment, deactivate };