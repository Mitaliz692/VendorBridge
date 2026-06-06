const express = require('express');
const router = express.Router();
const { getReportSummary, exportReport, getDashboardStats, getVendorDashboard } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.get('/summary', protect, getReportSummary);
router.get('/export', protect, exportReport);
router.get('/dashboard', protect, getDashboardStats);
router.get('/vendor-dashboard', protect, authorize('vendor'), getVendorDashboard);

module.exports = router;
