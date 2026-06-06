const PurchaseOrder = require('../models/PurchaseOrder');
const ActivityLog = require('../models/ActivityLog');
const { sendEmail } = require('../config/mailer');

// @route GET /api/purchase-orders
const getPurchaseOrders = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'vendor') {
      const Vendor = require('../models/Vendor');
      const vendor = await Vendor.findOne({ userId: req.user._id });
      if (vendor) query.vendorId = vendor._id;
    }
    const { status, search } = req.query;
    if (status && status !== 'all') query.paymentStatus = status;
    if (search) query.$or = [
      { poNumber: { $regex: search, $options: 'i' } },
    ];
    const pos = await PurchaseOrder.find(query)
      .populate('vendorId', 'companyName')
      .populate('rfqId', 'title rfqNumber')
      .sort('-createdAt');
    res.json({ success: true, count: pos.length, purchaseOrders: pos });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/purchase-orders/:id
const getPurchaseOrder = async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id)
      .populate('vendorId', 'companyName address gstNumber email contactNumber')
      .populate('rfqId', 'title rfqNumber')
      .populate('quotationId', 'taxPercent notes paymentTerms')
      .populate('createdBy', 'firstName lastName');
    if (!po) return res.status(404).json({ success: false, message: 'Purchase Order not found' });
    res.json({ success: true, purchaseOrder: po });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/purchase-orders/:id/pay
const markAsPaid = async (req, res) => {
  try {
    const po = await PurchaseOrder.findByIdAndUpdate(req.params.id, { paymentStatus: 'paid' }, { new: true });
    if (!po) return res.status(404).json({ success: false, message: 'PO not found' });
    await ActivityLog.create({
      type: 'invoice', message: `Invoice for ${po.poNumber} marked as paid`,
      performedBy: req.user._id, performedByName: `${req.user.firstName} ${req.user.lastName}`,
      entityId: po._id, entityType: 'PurchaseOrder',
    });
    res.json({ success: true, purchaseOrder: po });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/purchase-orders/:id/email
const emailInvoice = async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id)
      .populate('vendorId', 'companyName email address gstNumber')
      .populate('rfqId', 'title');

    if (!po) return res.status(404).json({ success: false, message: 'PO not found' });

    const { toEmail } = req.body;
    const recipient = toEmail || po.vendorId?.email;
    if (!recipient) return res.status(400).json({ success: false, message: 'No recipient email' });

    const itemRows = po.lineItems.map(li =>
      `<tr><td style="padding:8px;border:1px solid #333">${li.item}</td><td style="padding:8px;border:1px solid #333;text-align:center">${li.qty}</td><td style="padding:8px;border:1px solid #333;text-align:right">₹${li.unitPrice?.toLocaleString()}</td><td style="padding:8px;border:1px solid #333;text-align:right">₹${li.total?.toLocaleString()}</td></tr>`
    ).join('');

    const html = `
    <div style="font-family:Inter,sans-serif;max-width:700px;margin:auto;background:#0f1117;color:#fff;padding:32px;border-radius:12px;">
      <h2 style="color:#22c55e;">VendorBridge — Purchase Order & Invoice</h2>
      <p><strong>PO Number:</strong> ${po.poNumber}</p>
      <p><strong>Vendor:</strong> ${po.vendorId?.companyName}</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <thead><tr style="background:#1a1d27">
          <th style="padding:8px;border:1px solid #333;text-align:left">Item</th>
          <th style="padding:8px;border:1px solid #333">Qty</th>
          <th style="padding:8px;border:1px solid #333">Unit Price</th>
          <th style="padding:8px;border:1px solid #333">Total</th>
        </tr></thead>
        <tbody>${itemRows}</tbody>
      </table>
      <p><strong>Subtotal:</strong> ₹${po.subtotal?.toLocaleString()}</p>
      <p><strong>CGST (9%):</strong> ₹${po.cgst?.toLocaleString()}</p>
      <p><strong>SGST (9%):</strong> ₹${po.sgst?.toLocaleString()}</p>
      <p style="font-size:18px"><strong>Grand Total:</strong> ₹${po.grandTotal?.toLocaleString()}</p>
      <p style="color:#888;font-size:12px">Due Date: ${po.dueDate ? new Date(po.dueDate).toLocaleDateString() : 'N/A'}</p>
    </div>`;

    await sendEmail({ to: recipient, subject: `Invoice — ${po.poNumber} | VendorBridge`, html });
    await PurchaseOrder.findByIdAndUpdate(req.params.id, { emailSentAt: new Date() });

    await ActivityLog.create({
      type: 'invoice', message: `Invoice email sent for ${po.poNumber} to ${recipient}`,
      performedBy: req.user._id, performedByName: `${req.user.firstName} ${req.user.lastName}`,
      entityId: po._id, entityType: 'PurchaseOrder',
    });

    res.json({ success: true, message: `Invoice emailed to ${recipient}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getPurchaseOrders, getPurchaseOrder, markAsPaid, emailInvoice };
