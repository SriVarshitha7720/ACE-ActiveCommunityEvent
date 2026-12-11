const mongoose = require('mongoose');

const resourceRequestSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requestType: { 
    type: String, 
    enum: ['seminar_hall', 'projector', 'lab_access', 'technical_support', 'complaint', 'faculty_comm', 'other'],
    required: true 
  },
  title: { type: String, required: true },
  description: { type: String, required: true },
  department: { type: String },
  dateNeeded: { type: Date },
  urgency: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  adminComment: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('ResourceRequest', resourceRequestSchema);
