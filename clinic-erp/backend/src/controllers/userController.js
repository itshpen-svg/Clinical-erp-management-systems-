const db = require('../config/db');

// GET /api/users?role=doctor
async function list(req, res, next) {
  try {
    const { role } = req.query;
    let result;
    if (role) {
      result = await db.query(
        'SELECT id, full_name, role FROM users WHERE role = $1 AND is_active = true ORDER BY full_name',
        [role]
      );
    } else {
      result = await db.query(
        'SELECT id, full_name, role FROM users WHERE is_active = true ORDER BY full_name'
      );
    }
    res.json({ users: result.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { list };