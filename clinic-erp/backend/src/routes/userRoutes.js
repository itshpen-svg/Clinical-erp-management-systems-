const express = require('express');
const ctrl = require('../controllers/userController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// Anyone who can book/manage appointments needs to see the doctor list.
router.get('/', requireRole('admin', 'receptionist', 'doctor', 'nurse'), ctrl.list);
router.put('/:id/department', requireRole('admin'), ctrl.assignDepartment);
router.put('/:id/deactivate', requireRole('admin'), ctrl.deactivate);

module.exports = router;