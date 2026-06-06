const RFQ = require('../models/RFQ');
const ActivityLog = require('../models/ActivityLog');

// @route GET /api/rfqs
const getRFQs = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};
    if (req.user.role === 'vendor') {
      // Vendors only see RFQs assigned to their vendor profile
      const Vendor = require('../models/Vendor');
      const vendor = await Vendor.findOne({ userId: req.user._id });
      if (vendor) query.assignedVendors = vendor._id;
      else return res.json({ success: true, rfqs: [] });
    }
    if (status && status !== 'all') query.status = status;
    if (search) query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { rfqNumber: { $regex: search, $options: 'i' } },
    ];

    const rfqs = await RFQ.find(query)
      .populate('createdBy', 'firstName lastName')
      .populate('assignedVendors', 'companyName')
      .sort('-createdAt');
    res.json({ success: true, count: rfqs.length, rfqs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/rfqs/:id
const getRFQ = async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.id)
      .populate('createdBy', 'firstName lastName')
      .populate('assignedVendors', 'companyName email contactNumber');
    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found' });
    res.json({ success: true, rfq });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/rfqs
const createRFQ = async (req, res) => {
  try {
    const { title, category, deadline, description, lineItems, assignedVendors, status } = req.body;
    const attachments = req.files ? req.files.map(f => ({
      filename: f.originalname, path: `/uploads/${f.filename}`, mimetype: f.mimetype,
    })) : [];

    const rfq = await RFQ.create({
      title, category, deadline, description,
      lineItems: typeof lineItems === 'string' ? JSON.parse(lineItems) : lineItems,
      assignedVendors: typeof assignedVendors === 'string' ? JSON.parse(assignedVendors) : (assignedVendors || []),
      attachments,
      status: status || 'draft',
      createdBy: req.user._id,
    });

    await ActivityLog.create({
      type: 'rfq',
      message: `RFQ created: ${rfq.title} (${rfq.rfqNumber}) — status: ${rfq.status}`,
      performedBy: req.user._id,
      performedByName: `${req.user.firstName} ${req.user.lastName}`,
      entityId: rfq._id, entityType: 'RFQ',
    });

    res.status(201).json({ success: true, rfq });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/rfqs/:id
const updateRFQ = async (req, res) => {
  try {
    const rfq = await RFQ.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found' });
    res.json({ success: true, rfq });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/rfqs/:id/send
const sendRFQToVendors = async (req, res) => {
  try {
    const rfq = await RFQ.findByIdAndUpdate(req.params.id, { status: 'published' }, { new: true })
      .populate('assignedVendors', 'companyName email');
    if (!rfq) return res.status(404).json({ success: false, message: 'RFQ not found' });

    const { sendEmail } = require('../config/mailer');
    for (const vendor of rfq.assignedVendors) {
      if (vendor.email) {
        await sendEmail({
          to: vendor.email,
          subject: `New RFQ: ${rfq.title}`,
          html: `<div style="font-family:Inter,sans-serif;padding:24px;background:#0f1117;color:#fff;border-radius:12px;">
            <h2 style="color:#22c55e;">New Request for Quotation</h2>
            <p><strong>RFQ:</strong> ${rfq.title} (${rfq.rfqNumber})</p>
            <p><strong>Category:</strong> ${rfq.category}</p>
            <p><strong>Deadline:</strong> ${new Date(rfq.deadline).toLocaleDateString()}</p>
            <p>${rfq.description}</p>
            <p style="color:#888;">Please log in to VendorBridge to submit your quotation.</p>
          </div>`,
        }).catch(e => console.warn(`Email to ${vendor.email} failed:`, e.message));
      }
    }

    await ActivityLog.create({
      type: 'rfq',
      message: `RFQ published: ${rfq.title} sent to ${rfq.assignedVendors.length} vendor(s)`,
      performedBy: req.user._id, performedByName: `${req.user.firstName} ${req.user.lastName}`,
      entityId: rfq._id, entityType: 'RFQ',
    });

    res.json({ success: true, message: 'RFQ sent to vendors', rfq });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/rfqs/:id
const deleteRFQ = async (req, res) => {
  try {
    await RFQ.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'RFQ deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getRFQs, getRFQ, createRFQ, updateRFQ, sendRFQToVendors, deleteRFQ };
