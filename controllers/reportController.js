const PurchaseOrder = require('../models/PurchaseOrder');
const Vendor = require('../models/Vendor');
const RFQ = require('../models/RFQ');
const Quotation = require('../models/Quotation');
const Approval = require('../models/Approval');

// @route GET /api/reports/summary
const getReportSummary = async (req, res) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const y = parseInt(year) || now.getFullYear();
    const m = month ? parseInt(month) - 1 : now.getMonth();

    const startDate = new Date(y, m, 1);
    const endDate = new Date(y, m + 1, 0, 23, 59, 59);

    // KPI cards
    const totalSpendAgg = await PurchaseOrder.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $group: { _id: null, total: { $sum: '$grandTotal' } } },
    ]);

    const activeVendors = await Vendor.countDocuments({ status: 'active' });
    const totalPOs = await PurchaseOrder.countDocuments({ createdAt: { $gte: startDate, $lte: endDate } });
    const paidPOs = await PurchaseOrder.countDocuments({ paymentStatus: 'paid', createdAt: { $gte: startDate, $lte: endDate } });
    const overduePOs = await PurchaseOrder.countDocuments({
      paymentStatus: 'pending',
      dueDate: { $lt: now },
    });

    // Spend by category (via RFQ category)
    const spendByCategory = await PurchaseOrder.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $lookup: { from: 'rfqs', localField: 'rfqId', foreignField: '_id', as: 'rfq' } },
      { $unwind: { path: '$rfq', preserveNullAndEmptyArrays: true } },  // ← fixed typo
      { $group: { _id: { $ifNull: ['$rfq.category', 'Uncategorized'] }, total: { $sum: '$grandTotal' } } },
      { $sort: { total: -1 } },
      { $limit: 6 },
    ]);

    // Top vendors by spend
    const topVendors = await PurchaseOrder.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      { $group: { _id: '$vendorId', totalSpend: { $sum: '$grandTotal' }, poCount: { $sum: 1 } } },
      { $sort: { totalSpend: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'vendors', localField: '_id', foreignField: '_id', as: 'vendor' } },
      { $unwind: { path: '$vendor', preserveNullAndEmptyArrays: true } },
      { $project: { companyName: { $ifNull: ['$vendor.companyName', 'Unknown'] }, totalSpend: 1, poCount: 1 } },
    ]);

    // Monthly trend (last 6 months)
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const ms = new Date(d.getFullYear(), d.getMonth(), 1);
      const me = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const result = await PurchaseOrder.aggregate([
        { $match: { createdAt: { $gte: ms, $lte: me } } },
        { $group: { _id: null, total: { $sum: '$grandTotal' } } },
      ]);
      monthlyTrend.push({
        month: d.toLocaleString('default', { month: 'short' }),
        year: d.getFullYear(),
        total: result[0]?.total || 0,
      });
    }

    // All-time totals (regardless of date filter) for KPI context
    const allTimePOs = await PurchaseOrder.countDocuments();

    res.json({
      success: true,
      data: {
        totalSpend: totalSpendAgg[0]?.total || 0,
        activeVendors,
        totalPOs,
        allTimePOs,
        paidPOs,
        overduePOs,
        fulfillmentRate: totalPOs > 0 ? Math.round((paidPOs / totalPOs) * 100) : 0,
        spendByCategory,
        topVendors,
        monthlyTrend,
      },
    });
  } catch (err) {
    console.error('Report summary error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/reports/export
const exportReport = async (req, res) => {
  try {
    const pos = await PurchaseOrder.find()
      .populate('vendorId', 'companyName')
      .populate('rfqId', 'title category')
      .sort('-createdAt');

    const rows = ['PO Number,Vendor,RFQ Title,Category,Grand Total,Status,Date'];
    pos.forEach(po => {
      rows.push([
        po.poNumber,
        po.vendorId?.companyName || '',
        po.rfqId?.title || '',
        po.rfqId?.category || '',
        po.grandTotal,
        po.paymentStatus,
        new Date(po.createdAt).toLocaleDateString(),
      ].join(','));
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="vendorbridge_report.csv"');
    res.send(rows.join('\n'));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/reports/dashboard
const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const activeRFQs = await RFQ.countDocuments({ status: 'published' });
    const completedRFQs = await RFQ.countDocuments({ status: 'closed' });
    const pendingApprovals = await Approval.countDocuments({ overallStatus: 'pending' });
    const posThisMonth = await PurchaseOrder.countDocuments({ createdAt: { $gte: startOfMonth } });
    const overdueInvoices = await PurchaseOrder.countDocuments({ paymentStatus: 'pending', dueDate: { $lt: now } });
    const totalPOs = await PurchaseOrder.countDocuments();

    // Total spend all time
    const totalSpendAgg = await PurchaseOrder.aggregate([
      { $group: { _id: null, total: { $sum: '$grandTotal' } } },
    ]);
    const totalSpend = totalSpendAgg[0]?.total || 0;

    const recentPOs = await PurchaseOrder.find()
      .populate('vendorId', 'companyName email')
      .populate('rfqId', 'title rfqNumber category')
      .sort('-createdAt')
      .limit(5);

    // Spending trend last 6 months
    const trend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const ms = new Date(d.getFullYear(), d.getMonth(), 1);
      const me = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const r = await PurchaseOrder.aggregate([
        { $match: { createdAt: { $gte: ms, $lte: me } } },
        { $group: { _id: null, total: { $sum: '$grandTotal' } } },
      ]);
      trend.push({ month: d.toLocaleString('default', { month: 'short' }), total: r[0]?.total || 0 });
    }

    res.json({
      success: true,
      data: {
        activeRFQs, completedRFQs, pendingApprovals,
        posThisMonth, totalPOs, overdueInvoices,
        totalSpend, recentPOs, spendingTrend: trend,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/reports/vendor-dashboard
const getVendorDashboard = async (req, res) => {
  try {
    const Vendor = require('../models/Vendor');
    const Quotation = require('../models/Quotation');

    // Get vendor profile from user
    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.json({ success: true, data: {} });

    // Quotation outcomes for this vendor
    const awarded   = await Quotation.countDocuments({ vendorId: vendor._id, status: 'approved' });
    const notSelected = await Quotation.countDocuments({ vendorId: vendor._id, status: 'not_selected' });
    const activeBids  = await Quotation.countDocuments({ vendorId: vendor._id, status: 'submitted' });
    const drafts      = await Quotation.countDocuments({ vendorId: vendor._id, status: 'draft' });

    // Total earned from awarded POs
    const earnedAgg = await PurchaseOrder.aggregate([
      { $match: { vendorId: vendor._id } },
      { $group: { _id: null, total: { $sum: '$grandTotal' } } },
    ]);
    const totalEarned = earnedAgg[0]?.total || 0;
    const totalPOs    = await PurchaseOrder.countDocuments({ vendorId: vendor._id });

    // Recent awarded quotations (with RFQ info)
    const recentAwarded = await Quotation.find({ vendorId: vendor._id, status: 'approved' })
      .populate('rfqId', 'title rfqNumber category')
      .sort('-updatedAt')
      .limit(5);

    // Recent not-selected (so vendor sees why)
    const recentLost = await Quotation.find({ vendorId: vendor._id, status: 'not_selected' })
      .populate('rfqId', 'title rfqNumber')
      .sort('-updatedAt')
      .limit(5);

    res.json({
      success: true,
      data: {
        awarded, notSelected, activeBids, drafts,
        totalEarned, totalPOs,
        recentAwarded, recentLost,
        vendorName: vendor.companyName,
        vendorRating: vendor.rating || 0,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getReportSummary, exportReport, getDashboardStats, getVendorDashboard };
