const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema({
  companyName: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  gstNumber: { type: String, trim: true, default: '' },
  contactNumber: { type: String, trim: true },
  email: { type: String, lowercase: true, trim: true },
  address: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['active', 'pending', 'blocked'], default: 'pending' },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  notes: { type: String, default: '' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // linked vendor user account
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Vendor', vendorSchema);
