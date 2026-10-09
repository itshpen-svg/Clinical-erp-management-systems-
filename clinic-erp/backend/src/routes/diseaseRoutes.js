const express = require('express');
const ctrl = require('../controllers/diseaseController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', requireRole('admin', 'doctor', 'nurse'), ctrl.list);
router.post('/', requireRole('admin'), ctrl.create);

module.exports = router;