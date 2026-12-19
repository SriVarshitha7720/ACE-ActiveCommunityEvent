const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  date: { type: Date, required: true },
  location: { type: String, required: true },
  category: { type: String, default: 'General' }, // 'Hackathon', 'Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar'
  maxSlots: { type: Number, default: 100 },
  eligibility: {
    department: { type: String, default: 'All' }, // Legacy backward compatibility
    allowedDepartments: [{ type: String }], // e.g. ['CSE', 'IT'] or ['All']
    minYear: { type: Number, default: 1 },
    year: { type: String, default: 'All' }, // Legacy backward compatibility
    minCGPA: { type: Number, default: 0 },
    clubMembershipRequired: { type: Boolean, default: false }
  },
  organizedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Club' },
  registeredUsers: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['Participant', 'Audience'], default: 'Participant' },
    paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    paymentId: { type: String },
    ticketCode: { type: String },
    registeredAt: { type: Date, default: Date.now },
    attended: { type: Boolean, default: false },
    attendedAt: { type: Date }
  }],
  isPaid: { type: Boolean, default: false },
  price: { type: Number, default: 0 },
  upiId: { type: String },
  imageUrl: { type: String },
  driveLink: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Event', eventSchema);
