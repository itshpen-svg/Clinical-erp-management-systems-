const db = require('../config/db');
const { logAction } = require('../middleware/audit');

// GET /api/diseases
async function list(req, res, next) {
  try {
    const result = await db.query('SELECT id, code, name FROM diseases ORDER BY name');
    res.json({ diseases: result.rows });
  } catch (err) {
    next(err);
  }
}

// POST /api/diseases  (admin only - grow the list over time)
async function create(req, res, next) {
  try {
    const { name, code } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required.' });

    const result = await db.query(
      'INSERT INTO diseases (name, code) VALUES ($1, $2) RETURNING *',
      [name, code || null]
    );

    await logAction(req.user.id, 'create', 'diseases', result.rows[0].id);
    res.status(201).json({ disease: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'That diagnosis is already on the list.' });
    }
    next(err);
  }
}

module.exports = { list, create };