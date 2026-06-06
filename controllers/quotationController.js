const Quotation = require('../models/Quotation');
const RFQ = require('../models/RFQ');
const Vendor = require('../models/Vendor');
const ActivityLog = require('../models/ActivityLog');

const calcTotals = (lineItems, taxPercent) => {
  const subtotal = lineItems.reduce((sum, item) => {
    const total = item.qty * item.unitPrice;
    item.total = total;
    return sum + total;
  }, 0);
  const taxAmount = (subtotal * taxPercent) / 100;
  const grandTotal = subtotal + taxAmount;
  return { subtotal, taxAmount, grandTotal };
};

// @route GET /api/quotations
const getQuotations = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'vendor') {
      const vendor = await Vendor.findOne({ userId: req.user._id });
      if (vendor) query.vendorId = vendor._id;
      else return res.json({ success: true, quotations: [] });
    }
    const { rfqId, status } = req.query;
    if (rfqId) query.rfqId = rfqId;
    if (status) query.status = status;
    const quotations = await Quotation.find(query)
      .populate('rfqId', 'title rfqNumber deadline')
      .populate('vendorId', 'companyName rating')
      .populate('submittedBy', 'firstName lastName')
      .sort('-createdAt');
    res.json({ success: true, count: quotations.length, quotations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/quotations/:id
const getQuotation = async (req, res) => {
  try {
    const q = await Quotation.findById(req.params.id)
      .populate('rfqId')
      .populate('vendorId', 'companyName gstNumber email contactNumber address rating');
    if (!q) return res.status(404).json({ success: false, message: 'Quotation not found' });
    res.json({ success: true, quotation: q });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/quotations/rfq/:rfqId/compare
const compareQuotations = async (req, res) => {
  try {
    const quotations = await Quotation.find({ rfqId: req.params.rfqId, status: 'submitted' })
      .populate('vendorId', 'companyName rating')
      .sort('grandTotal');
    res.json({ success: true, quotations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/quotations
const createQuotation = async (req, res) => {
  try {
    const { rfqId, vendorId, lineItems, taxPercent, notes, paymentTerms, status } = req.body;
    const { subtotal, taxAmount, grandTotal } = calcTotals(lineItems, taxPercent || 18);
    const quotation = await Quotation.create({
      rfqId, vendorId, lineItems, taxPercent: taxPercent || 18,
      subtotal, taxAmount, grandTotal, notes, paymentTerms,
      status: status || 'draft',
      submittedBy: req.user._id,
    });

    if (status === 'submitted') {
      const vendor = await Vendor.findById(vendorId);
      await ActivityLog.create({
        type: 'quotation',
        message: `Quotation submitted by ${vendor?.companyName || 'Vendor'} for RFQ`,
        performedBy: req.user._id, performedByName: `${req.user.firstName} ${req.user.lastName}`,
        entityId: quotation._id, entityType: 'Quotation',
      });
    }

    res.status(201).json({ success: true, quotation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/quotations/:id
const updateQuotation = async (req, res) => {
  try {
    const { lineItems, taxPercent, status } = req.body;
    let updates = { ...req.body };
    if (lineItems) {
      const { subtotal, taxAmount, grandTotal } = calcTotals(lineItems, taxPercent || 18);
      updates = { ...updates, lineItems, subtotal, taxAmount, grandTotal };
    }
    const quotation = await Quotation.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!quotation) return res.status(404).json({ success: false, message: 'Quotation not found' });
    res.json({ success: true, quotation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getQuotations, getQuotation, compareQuotations, createQuotation, updateQuotation };
