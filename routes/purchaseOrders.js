const express = require('express');
const router = express.Router();
const { getPurchaseOrders, getPurchaseOrder, markAsPaid, emailInvoice } = require('../controllers/poController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.get('/', protect, getPurchaseOrders);
router.get('/:id', protect, getPurchaseOrder);
router.put('/:id/pay', protect, authorize('admin', 'procurement_officer'), markAsPaid);
router.post('/:id/email', protect, authorize('admin', 'procurement_officer'), emailInvoice);

module.exports = router;
