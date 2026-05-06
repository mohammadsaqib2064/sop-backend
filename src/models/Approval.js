const mongoose = require('mongoose');

const approvalSchema = new mongoose.Schema({
  sopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SOP',
    required: [true, 'SOP ID is required']
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Approver ID is required']
  },
  role: {
    type: String,
    enum: ['gm', 'boss1', 'boss2'],
    required: [true, 'Role is required']
  },
  status: {
    type: String,
    enum: ['approved', 'rejected'],
    required: [true, 'Status is required']
  },
  comment: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Ensure one approval per person per SOP
approvalSchema.index({ sopId: 1, role: 1 }, { unique: true });

module.exports = mongoose.model('Approval', approvalSchema);
