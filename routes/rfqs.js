const express = require('express');
const router = express.Router();
const { getRFQs, getRFQ, createRFQ, updateRFQ, sendRFQToVendors, deleteRFQ } = require('../controllers/rfqController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const upload = require('../middleware/multer');

router.route('/')
  .get(protect, getRFQs)
  .post(protect, authorize('admin', 'procurement_officer'), upload.array('attachments', 5), createRFQ);

router.route('/:id')
  .get(protect, getRFQ)
  .put(protect, authorize('admin', 'procurement_officer'), updateRFQ)
  .delete(protect, authorize('admin', 'procurement_officer'), deleteRFQ);

router.post('/:id/send', protect, authorize('admin', 'procurement_officer'), sendRFQToVendors);

module.exports = router;
