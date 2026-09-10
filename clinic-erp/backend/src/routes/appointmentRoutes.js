const express = require('express');
const ctrl = require('../controllers/appointmentController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const canView = requireRole('admin', 'doctor', 'nurse', 'receptionist');
const canEdit = requireRole('admin', 'receptionist');

router.get('/', canView, ctrl.list);
router.get('/:id', canView, ctrl.getById);
router.post('/', canEdit, ctrl.create);
// Doctors/nurses can update status (e.g. mark completed) without full edit rights.
router.put('/:id', requireRole('admin', 'receptionist', 'doctor', 'nurse'), ctrl.update);
router.delete('/:id', requireRole('admin', 'receptionist'), ctrl.remove);

module.exports = router;
