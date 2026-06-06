const mongoose = require('mongoose');

// ActivityLog is append-only: no update or delete operations allowed
const activityLogSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['rfq', 'approval', 'invoice', 'vendor', 'quotation', 'po', 'auth'],
    required: true,
  },
  message: { type: String, required: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  performedByName: String,
  entityId: mongoose.Schema.Types.ObjectId,
  entityType: String,
  metadata: mongoose.Schema.Types.Mixed,
  timestamp: { type: Date, default: Date.now, immutable: true },
}, {
  timestamps: false,
  // Prevent updates at schema level
});

// Prevent updates and deletes
activityLogSchema.pre('findOneAndUpdate', function () {
  throw new Error('ActivityLog is append-only — updates are not allowed.');
});
activityLogSchema.pre('updateOne', function () {
  throw new Error('ActivityLog is append-only — updates are not allowed.');
});
activityLogSchema.pre('deleteOne', function () {
  throw new Error('ActivityLog is append-only — deletes are not allowed.');
});
activityLogSchema.pre('findOneAndDelete', function () {
  throw new Error('ActivityLog is append-only — deletes are not allowed.');
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
