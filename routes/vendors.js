const express = require('express');
const router = express.Router();
const { getVendors, getVendor, createVendor, updateVendor, deleteVendor } = require('../controllers/vendorController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.route('/')
  .get(protect, getVendors)
  .post(protect, authorize('admin', 'procurement_officer'), createVendor);

router.route('/:id')
  .get(protect, getVendor)
  .put(protect, authorize('admin', 'procurement_officer'), updateVendor)
  .delete(protect, authorize('admin', 'procurement_officer'), deleteVendor);

module.exports = router;
