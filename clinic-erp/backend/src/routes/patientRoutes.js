const express = require('express');
const ctrl = require('../controllers/patientController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const canView = requireRole('admin', 'doctor', 'nurse', 'receptionist', 'accountant');
const canEdit = requireRole('admin', 'receptionist', 'nurse');

router.get('/', canView, ctrl.list);
router.get('/:id', canView, ctrl.getById);
router.post('/', canEdit, ctrl.create);
router.put('/:id', canEdit, ctrl.update);
router.delete('/:id', requireRole('admin'), ctrl.remove);

module.exports = router;
