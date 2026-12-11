const mongoose = require('mongoose');

const clubSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Technical', 'Cultural', 'Sports', 'Photography', 'Innovation', 'General'], 
    default: 'Technical' 
  },
  activities: [{ type: String }],
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  availableSlots: [{
    time: { type: String },
    capacity: { type: Number },
    bookedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  }],
  imageUrl: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Club', clubSchema);
