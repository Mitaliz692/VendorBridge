const express = require('express');
const router = express.Router();
const { getQuotations, getQuotation, compareQuotations, createQuotation, updateQuotation } = require('../controllers/quotationController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.route('/')
  .get(protect, getQuotations)
  .post(protect, authorize('admin', 'vendor', 'procurement_officer'), createQuotation);

router.get('/rfq/:rfqId/compare', protect, compareQuotations);

router.route('/:id')
  .get(protect, getQuotation)
  .put(protect, authorize('admin', 'vendor', 'procurement_officer'), updateQuotation);

module.exports = router;
