const express = require('express');
const ctrl = require('../controllers/medicalRecordController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/patient/:patientId', requireRole('admin', 'doctor', 'nurse'), ctrl.listForPatient);
router.post('/', requireRole('admin', 'doctor'), ctrl.create);
router.delete('/:id', requireRole('admin'), ctrl.remove);

module.exports = router;
