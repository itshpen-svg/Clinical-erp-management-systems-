const express = require('express');
const ctrl = require('../controllers/invoiceController');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const canView = requireRole('admin', 'accountant', 'receptionist', 'doctor');
const canEdit = requireRole('admin', 'accountant', 'receptionist');

router.get('/', canView, ctrl.list);
router.get('/:id', canView, ctrl.getById);
router.post('/', canEdit, ctrl.create);
router.post('/:id/payments', canEdit, ctrl.addPayment);
router.put('/:id/void', requireRole('admin'), ctrl.voidInvoice);

module.exports = router;
