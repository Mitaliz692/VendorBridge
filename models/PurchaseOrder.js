const mongoose = require('mongoose');

const poLineItemSchema = new mongoose.Schema({
  item: String,
  qty: Number,
  unitPrice: Number,
  total: Number,
});

const purchaseOrderSchema = new mongoose.Schema({
  poNumber: { type: String, unique: true },
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ' },
  quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation' },
  approvalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Approval' },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  billTo: {
    orgName: { type: String, default: 'Your Organization' },
    address: { type: String, default: '123 Business Park, Ahmedabad' },
    gstin: { type: String, default: '25383438FB' },
  },
  lineItems: [poLineItemSchema],
  subtotal: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 },
  poDate: { type: Date, default: Date.now },
  invoiceDate: { type: Date, default: Date.now },
  dueDate: Date,
  paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
  emailSentAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

purchaseOrderSchema.pre('save', async function () {
  if (!this.poNumber) {
    const count = await mongoose.model('PurchaseOrder').countDocuments();
    this.poNumber = `PO-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
  }
  if (!this.dueDate) {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    this.dueDate = d;
  }
});

module.exports = mongoose.model('PurchaseOrder', purchaseOrderSchema);
