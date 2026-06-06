const mongoose = require('mongoose');

const quotationLineItemSchema = new mongoose.Schema({
  item: { type: String, required: true },
  qty: { type: Number, required: true },
  unitPrice: { type: Number, required: true },
  total: { type: Number },
  deliveryDays: { type: Number, default: 7 },
});

const quotationSchema = new mongoose.Schema({
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', required: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lineItems: [quotationLineItemSchema],
  taxPercent: { type: Number, default: 18 },
  subtotal: { type: Number, default: 0 },
  taxAmount: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  paymentTerms: { type: String, default: '30 days net' },
  status: { type: String, enum: ['draft', 'submitted', 'selected', 'approved', 'not_selected', 'rejected'], default: 'draft' },
}, { timestamps: true });

module.exports = mongoose.model('Quotation', quotationSchema);
