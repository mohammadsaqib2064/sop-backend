const mongoose = require('mongoose');

const sopSchema = new mongoose.Schema({
  sopNumber: {
    type: String,
    unique: true
  },
  title: {
    type: String,
    required: [true, 'SOP title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true
  },
  departmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: [true, 'Department is required']
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'rejected'],
    default: 'pending'
  },
  steps: [{
    type: String,
    required: true,
    trim: true
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Pre-save hook to auto-generate SOP number
sopSchema.pre('save', async function(next) {
  if (this.isNew && !this.sopNumber) {
    try {
      // Get department info for prefix
      const Department = mongoose.model('Department');
      const department = await Department.findById(this.departmentId);
      
      if (!department) {
        return next(new Error('Department not found'));
      }
      
      // Create department prefix (first 3 letters of department name in uppercase)
      const prefix = department.name.substring(0, 3).toUpperCase();
      
      // Get the highest existing SOP number for this department
      const lastSOP = await this.constructor.findOne({ 
        departmentId: this.departmentId 
      }).sort({ sopNumber: -1 });
      
      let nextNumber = 1;
      
      if (lastSOP && lastSOP.sopNumber) {
        // Extract number from existing PREFIX-XXX format
        const lastNumber = parseInt(lastSOP.sopNumber.split('-')[1]);
        nextNumber = lastNumber + 1;
      }
      
      this.sopNumber = `${prefix}-${nextNumber.toString().padStart(3, '0')}`;
    } catch (error) {
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model('SOP', sopSchema);
