const express = require('express');
const router = express.Router();
const { getApprovals, getApproval, createApproval, approvalAction } = require('../controllers/approvalController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.route('/')
  .get(protect, getApprovals)
  .post(protect, authorize('admin', 'procurement_officer'), createApproval);

router.get('/:id', protect, getApproval);
router.put('/:id/action', protect, authorize('admin', 'manager'), approvalAction);

module.exports = router;
