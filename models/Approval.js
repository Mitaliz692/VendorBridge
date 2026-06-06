const mongoose = require('mongoose');

const approvalStepSchema = new mongoose.Schema({
  approver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // kept for backward compat
  actedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },  // who actually acted
  approverName: { type: String, default: '' },
  approverRole: { type: String, enum: ['manager', 'admin', 'procurement_officer'] },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  remarks: { type: String, default: '' },
  actionAt: Date,
  assignedAt: { type: Date, default: Date.now },
});

const approvalSchema = new mongoose.Schema({
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', required: true },
  quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', required: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  approvalChain: [approvalStepSchema],
  currentStep: { type: Number, default: 0 },
  overallStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Approval', approvalSchema);
