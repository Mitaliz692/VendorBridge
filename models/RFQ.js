const mongoose = require('mongoose');

const lineItemSchema = new mongoose.Schema({
  item: { type: String, required: true },
  qty: { type: Number, required: true },
  unit: { type: String, default: 'NOS' },
});

const rfqSchema = new mongoose.Schema({
  rfqNumber: { type: String, unique: true },
  title: { type: String, required: true, trim: true },
  category: { type: String, trim: true },
  deadline: { type: Date, required: true },
  description: { type: String, default: '' },
  lineItems: [lineItemSchema],
  assignedVendors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' }],
  attachments: [{ filename: String, path: String, mimetype: String }],
  status: { type: String, enum: ['draft', 'published', 'closed'], default: 'draft' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

rfqSchema.pre('save', async function () {
  if (!this.rfqNumber) {
    const count = await mongoose.model('RFQ').countDocuments();
    this.rfqNumber = `RFQ-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
  }
});

module.exports = mongoose.model('RFQ', rfqSchema);
