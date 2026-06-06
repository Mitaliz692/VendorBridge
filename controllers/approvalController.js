const Approval = require('../models/Approval');
const Quotation = require('../models/Quotation');
const RFQ = require('../models/RFQ');
const PurchaseOrder = require('../models/PurchaseOrder');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const { sendEmail } = require('../config/mailer');

// @route GET /api/approvals
const getApprovals = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'manager') {
      // Managers see all pending approvals — role-based slot means any manager can act
      query = {
        $or: [
          { 'approvalChain.approverRole': 'manager', overallStatus: 'pending' },
          { 'approvalChain.actedBy': req.user._id },  // ones they already acted on
        ],
      };
    }
    // admin and procurement_officer see everything

    const approvals = await Approval.find(query)
      .populate('rfqId', 'title rfqNumber')
      .populate('quotationId', 'grandTotal taxPercent subtotal')
      .populate('vendorId', 'companyName rating')
      .populate('approvalChain.actedBy', 'firstName lastName')
      .populate('createdBy', 'firstName lastName')
      .sort('-createdAt');

    res.json({ success: true, count: approvals.length, approvals });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/approvals/:id
const getApproval = async (req, res) => {
  try {
    const approval = await Approval.findById(req.params.id)
      .populate('rfqId', 'title rfqNumber deadline description')
      .populate('quotationId')
      .populate('vendorId', 'companyName rating address gstNumber')
      .populate('approvalChain.actedBy', 'firstName lastName role');
    if (!approval) return res.status(404).json({ success: false, message: 'Approval not found' });
    res.json({ success: true, approval });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/approvals — initiate approval workflow
const createApproval = async (req, res) => {
  try {
    const { rfqId, quotationId, vendorId } = req.body;

    // Prevent duplicate approval for same quotation
    const existing = await Approval.findOne({ quotationId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Approval workflow already initiated for this quotation' });
    }

    // ONE slot per role — not per user.
    // Chain: [Manager Approval, Admin Approval]
    // Any user of that role can act on the slot.
    const approvalChain = [
      {
        approverRole: 'manager',
        approverName: 'Any Manager',   // filled in when someone acts
        status: 'pending',
      },
      {
        approverRole: 'admin',
        approverName: 'Any Admin',     // filled in when someone acts
        status: 'pending',
      },
    ];

    const approval = await Approval.create({
      rfqId, quotationId, vendorId,
      approvalChain,
      createdBy: req.user._id,
    });

    // Mark quotation as selected & RFQ as closed
    await Quotation.findByIdAndUpdate(quotationId, { status: 'selected' });
    await RFQ.findByIdAndUpdate(rfqId, { status: 'closed' });

    const rfq = await RFQ.findById(rfqId);
    await ActivityLog.create({
      type: 'approval',
      message: `Approval workflow initiated for ${rfq?.title} — awaiting Manager → Admin review`,
      performedBy: req.user._id,
      performedByName: `${req.user.firstName} ${req.user.lastName}`,
      entityId: approval._id,
      entityType: 'Approval',
    });

    res.status(201).json({ success: true, approval });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route PUT /api/approvals/:id/action
const approvalAction = async (req, res) => {
  try {
    const { action, remarks } = req.body; // action: 'approve' | 'reject'
    const approval = await Approval.findById(req.params.id)
      .populate('rfqId', 'title')
      .populate('quotationId')
      .populate('vendorId', 'companyName');

    if (!approval) return res.status(404).json({ success: false, message: 'Approval not found' });
    if (approval.overallStatus !== 'pending')
      return res.status(400).json({ success: false, message: 'Approval already completed' });

    const userRole = req.user.role;

    // Find the pending slot that matches this user's role
    const stepIdx = approval.approvalChain.findIndex(
      s => s.approverRole === userRole && s.status === 'pending'
    );

    if (stepIdx === -1) {
      // Check if they already acted
      const alreadyActed = approval.approvalChain.find(
        s => s.approverRole === userRole && s.status !== 'pending'
      );
      if (alreadyActed) {
        return res.status(403).json({
          success: false,
          message: `A ${userRole} has already acted on this approval`,
        });
      }
      return res.status(403).json({
        success: false,
        message: `No pending slot for role: ${userRole}`,
      });
    }

    // Check sequential order — manager must approve before admin
    if (userRole === 'admin') {
      const managerStep = approval.approvalChain.find(s => s.approverRole === 'manager');
      if (managerStep && managerStep.status === 'pending') {
        return res.status(403).json({
          success: false,
          message: 'Manager must approve first before Admin can act',
        });
      }
    }

    // Record who acted and what they decided
    approval.approvalChain[stepIdx].status = action === 'approve' ? 'approved' : 'rejected';
    approval.approvalChain[stepIdx].approverName = `${req.user.firstName} ${req.user.lastName}`;
    approval.approvalChain[stepIdx].actedBy = req.user._id;
    approval.approvalChain[stepIdx].remarks = remarks || '';
    approval.approvalChain[stepIdx].actionAt = new Date();

    if (action === 'reject') {
      approval.overallStatus = 'rejected';
      await Quotation.findByIdAndUpdate(approval.quotationId, { status: 'rejected' });
    } else {
      // Check if ALL slots are approved
      const allApproved = approval.approvalChain.every(s => s.status === 'approved');
      if (allApproved) {
        approval.overallStatus = 'approved';

        // Mark quotation as fully approved
        await Quotation.findByIdAndUpdate(approval.quotationId._id || approval.quotationId, { status: 'approved' });

        // Auto-generate Purchase Order
        const q = await Quotation.findById(approval.quotationId._id || approval.quotationId).populate('vendorId');
        const cgst = (q.subtotal || 0) * 0.09;
        const sgst = (q.subtotal || 0) * 0.09;
        const po = await PurchaseOrder.create({
          rfqId: approval.rfqId,
          quotationId: approval.quotationId,
          approvalId: approval._id,
          vendorId: approval.vendorId,
          lineItems: q.lineItems.map(li => ({
            item: li.item,
            qty: li.qty,
            unitPrice: li.unitPrice,
            total: li.qty * li.unitPrice,
          })),
          subtotal: q.subtotal,
          cgst,
          sgst,
          grandTotal: (q.subtotal || 0) + cgst + sgst,
          createdBy: req.user._id,
        });

        await ActivityLog.create({
          type: 'po',
          message: `Purchase Order ${po.poNumber} auto-generated after full approval`,
          performedBy: req.user._id,
          performedByName: `${req.user.firstName} ${req.user.lastName}`,
          entityId: po._id,
          entityType: 'PurchaseOrder',
        });

        // Mark ALL OTHER quotations for the same RFQ as 'not_selected'
        // so losing vendors see a clear "not selected" status on their dashboard
        const winningQuotationId = approval.quotationId._id || approval.quotationId;
        await Quotation.updateMany(
          { rfqId: q.rfqId, _id: { $ne: winningQuotationId } },
          { status: 'not_selected' }
        );

        // ── Email notifications to all parties ──────────────────────────
        try {
          const rfq = await RFQ.findById(approval.rfqId).populate('createdBy', 'email firstName lastName');
          const vendorDoc = await Vendor.findById(approval.vendorId);

          const poDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
          const grandTotalFormatted = `₹${((q.subtotal || 0) + cgst + sgst).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

          const itemsHtml = q.lineItems.map((li, i) =>
            `<tr style="background:${i % 2 === 0 ? '#f9fafb' : '#fff'}">
              <td style="padding:8px 12px;border:1px solid #e5e7eb">${li.item}</td>
              <td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:center">${li.qty}</td>
              <td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right">₹${(li.unitPrice || 0).toLocaleString('en-IN')}</td>
              <td style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right">₹${((li.qty || 0) * (li.unitPrice || 0)).toLocaleString('en-IN')}</td>
            </tr>`
          ).join('');

          const poEmailHtml = (recipientName, recipientType) => `
            <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
              <div style="background:linear-gradient(135deg,#0a0c14,#111422);padding:32px;text-align:center">
                <div style="width:48px;height:48px;background:#22c55e;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px">
                  <span style="color:#000;font-weight:800;font-size:18px">VB</span>
                </div>
                <h1 style="color:#fff;margin:0;font-size:22px">Purchase Order Generated</h1>
                <p style="color:#94a3b8;margin:8px 0 0">VendorBridge Procurement System</p>
              </div>
              <div style="padding:32px">
                <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:16px;margin-bottom:24px">
                  <p style="margin:0;color:#166534;font-weight:700;font-size:16px">✅ RFQ Procurement Completed!</p>
                  <p style="margin:4px 0 0;color:#166534;font-size:14px">Purchase Order <strong>${po.poNumber}</strong> has been successfully generated.</p>
                </div>
                <p style="color:#374151;font-size:15px">Dear <strong>${recipientName}</strong>,</p>
                <p style="color:#6b7280;font-size:14px;line-height:1.6">
                  ${recipientType === 'vendor'
                    ? `You have been awarded the purchase order for <strong>${rfq?.title || 'the RFQ'}</strong>. Please review the order details below and confirm delivery timelines.`
                    : `The procurement process for <strong>${rfq?.title || 'the RFQ'}</strong> has been completed. A purchase order has been raised with <strong>${vendorDoc?.companyName || 'the selected vendor'}</strong>.`
                  }
                </p>
                <table style="width:100%;border-collapse:collapse;margin:20px 0">
                  <tr style="background:#f3f4f6">
                    <th style="padding:10px 12px;border:1px solid #e5e7eb;text-align:left;font-size:12px">PO Number</th>
                    <th style="padding:10px 12px;border:1px solid #e5e7eb;text-align:left;font-size:12px">Date</th>
                    <th style="padding:10px 12px;border:1px solid #e5e7eb;text-align:left;font-size:12px">Vendor</th>
                    <th style="padding:10px 12px;border:1px solid #e5e7eb;text-align:left;font-size:12px">Grand Total</th>
                  </tr>
                  <tr>
                    <td style="padding:10px 12px;border:1px solid #e5e7eb;font-weight:700;color:#22c55e">${po.poNumber}</td>
                    <td style="padding:10px 12px;border:1px solid #e5e7eb">${poDate}</td>
                    <td style="padding:10px 12px;border:1px solid #e5e7eb">${vendorDoc?.companyName || '—'}</td>
                    <td style="padding:10px 12px;border:1px solid #e5e7eb;font-weight:700">${grandTotalFormatted}</td>
                  </tr>
                </table>
                <h3 style="color:#374151;font-size:14px;margin:20px 0 8px">Line Items:</h3>
                <table style="width:100%;border-collapse:collapse">
                  <tr style="background:#f3f4f6">
                    <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:left;font-size:12px">Item</th>
                    <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:center;font-size:12px">Qty</th>
                    <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right;font-size:12px">Unit Price</th>
                    <th style="padding:8px 12px;border:1px solid #e5e7eb;text-align:right;font-size:12px">Total</th>
                  </tr>
                  ${itemsHtml}
                  <tr style="background:#f0fdf4">
                    <td colspan="3" style="padding:10px 12px;border:1px solid #e5e7eb;text-align:right;font-weight:700">Grand Total (incl. GST):</td>
                    <td style="padding:10px 12px;border:1px solid #e5e7eb;font-weight:800;color:#22c55e">${grandTotalFormatted}</td>
                  </tr>
                </table>
                <p style="color:#9ca3af;font-size:12px;margin-top:24px;text-align:center">This is an automated email from VendorBridge Procurement System.</p>
              </div>
            </div>`;

          // Email to Vendor
          if (vendorDoc?.email) {
            await sendEmail({
              to: vendorDoc.email,
              subject: `🎉 Purchase Order ${po.poNumber} Awarded — ${rfq?.title || 'RFQ'}`,
              html: poEmailHtml(vendorDoc.companyName, 'vendor'),
            });
          }

          // Email to Procurement Officer who created the RFQ
          if (rfq?.createdBy?.email) {
            await sendEmail({
              to: rfq.createdBy.email,
              subject: `✅ PO Generated — ${rfq.title} is now Complete`,
              html: poEmailHtml(`${rfq.createdBy.firstName} ${rfq.createdBy.lastName}`, 'procurement'),
            });
          }

          // Email to LOSING vendors — all other vendors who submitted for this RFQ
          const losingQuotations = await Quotation.find({
            rfqId: q.rfqId,
            _id: { $ne: winningQuotationId },
            status: 'not_selected',
          }).populate('vendorId', 'email companyName');

          for (const lq of losingQuotations) {
            if (lq.vendorId?.email) {
              await sendEmail({
                to: lq.vendorId.email,
                subject: `Update on RFQ: ${rfq?.title || 'Quotation Result'}`,
                html: `
                  <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
                    <div style="background:linear-gradient(135deg,#0a0c14,#111422);padding:32px;text-align:center">
                      <div style="width:48px;height:48px;background:#22c55e;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px">
                        <span style="color:#000;font-weight:800;font-size:18px">VB</span>
                      </div>
                      <h1 style="color:#fff;margin:0;font-size:22px">Quotation Result</h1>
                      <p style="color:#94a3b8;margin:8px 0 0">VendorBridge Procurement System</p>
                    </div>
                    <div style="padding:32px">
                      <div style="background:#fef3f2;border:1px solid #fca5a5;border-radius:8px;padding:16px;margin-bottom:24px">
                        <p style="margin:0;color:#991b1b;font-weight:700;font-size:16px">Thank you for participating</p>
                        <p style="margin:4px 0 0;color:#991b1b;font-size:14px">Another vendor was selected for this RFQ.</p>
                      </div>
                      <p style="color:#374151;font-size:15px">Dear <strong>${lq.vendorId.companyName}</strong>,</p>
                      <p style="color:#6b7280;font-size:14px;line-height:1.6">
                        Thank you for submitting your quotation for <strong>${rfq?.title || 'this RFQ'}</strong>.
                        After careful evaluation, we have selected another vendor for this procurement.
                        We appreciate your participation and encourage you to participate in future RFQs.
                      </p>
                      <p style="color:#9ca3af;font-size:12px;margin-top:24px;text-align:center">This is an automated email from VendorBridge Procurement System.</p>
                    </div>
                  </div>`,
              });
            }
          }

        } catch (emailErr) {
          // Non-fatal — log but don't fail the approval
          console.error('PO email notification error:', emailErr.message);
        }
      } else {
        // Move to next step
        const nextIdx = approval.approvalChain.findIndex(s => s.status === 'pending');
        approval.currentStep = nextIdx >= 0 ? nextIdx : stepIdx + 1;
      }
    }

    await approval.save();

    await ActivityLog.create({
      type: 'approval',
      message: `Approval ${action}d by ${req.user.firstName} ${req.user.lastName} (${userRole}) for ${approval.rfqId?.title}${remarks ? ' — ' + remarks : ''}`,
      performedBy: req.user._id,
      performedByName: `${req.user.firstName} ${req.user.lastName}`,
      entityId: approval._id,
      entityType: 'Approval',
    });

    res.json({ success: true, approval });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getApprovals, getApproval, createApproval, approvalAction };
