const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const Event = require('../models/Event');
const Club = require('../models/Club');
const Notification = require('../models/Notification');
const User = require('../models/User');
const ResourceRequest = require('../models/ResourceRequest');
const EmailChangeRequest = require('../models/EmailChangeRequest');
const ClubLeaveRequest = require('../models/ClubLeaveRequest');
const EventLeaveRequest = require('../models/EventLeaveRequest');

// Get Admin Analytics Dashboard Summary
router.get('/analytics', protect, admin, async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'user' });
    const totalEvents = await Event.countDocuments();
    const totalClubs = await Club.countDocuments();

    const allEvents = await Event.find().select('registeredUsers');
    let totalRegistrations = 0;
    let totalAttended = 0;

    allEvents.forEach(evt => {
      totalRegistrations += evt.registeredUsers?.length || 0;
      totalAttended += evt.registeredUsers?.filter(r => r.attended)?.length || 0;
    });

    const pendingResource = await ResourceRequest.countDocuments({ status: 'pending' });
    const pendingEmail = await EmailChangeRequest.countDocuments({ status: 'pending' });
    const pendingClub = await ClubLeaveRequest.countDocuments({ status: 'pending' });
    const pendingEvent = await EventLeaveRequest.countDocuments({ status: 'pending' });

    res.json({
      totalStudents,
      totalEvents,
      totalClubs,
      totalRegistrations,
      totalAttended,
      pendingRequests: pendingResource + pendingEmail + pendingClub + pendingEvent,
      breakdown: {
        resource: pendingResource,
        email: pendingEmail,
        club: pendingClub,
        event: pendingEvent
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create an event with full eligibility parameters (Admin only)
router.post('/events', protect, admin, async (req, res) => {
  const { 
    title, 
    description, 
    date, 
    location, 
    category,
    maxSlots,
    eligibility, 
    imageUrl, 
    isPaid, 
    price, 
    upiId,
    driveLink 
  } = req.body;

  try {
    let allowedDepts = ['All'];
    if (eligibility?.allowedDepartments && Array.isArray(eligibility.allowedDepartments)) {
      allowedDepts = eligibility.allowedDepartments;
    } else if (eligibility?.department) {
      allowedDepts = eligibility.department.split(',').map(s => s.trim());
    }

    const event = await Event.create({
      title,
      description,
      date: new Date(date),
      location,
      category: category || 'General',
      maxSlots: maxSlots ? parseInt(maxSlots) : 100,
      eligibility: {
        department: allowedDepts.includes('All') ? 'All' : allowedDepts[0],
        allowedDepartments: allowedDepts,
        minYear: eligibility?.minYear ? parseInt(eligibility.minYear) : 1,
        minCGPA: eligibility?.minCGPA ? parseFloat(eligibility.minCGPA) : 0,
        clubMembershipRequired: !!eligibility?.clubMembershipRequired
      },
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=500',
      isPaid: isPaid || false,
      price: price ? parseFloat(price) : 0,
      upiId: upiId || 'college@upi',
      driveLink
    });

    // Create Campus Notification
    await Notification.create({
      title: `New Event: ${event.title}`,
      message: `${event.title} is scheduled for ${new Date(event.date).toLocaleDateString()} at ${event.location}. Slots: ${event.maxSlots}. Check eligibility and register!`,
      type: 'event',
      relatedId: event._id
    });

    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update an event (Admin only)
router.put('/events/:id', protect, admin, async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    await Notification.create({
      title: 'Event Updated!',
      message: `The event "${event.title}" schedule or details have been updated by admin.`,
      type: 'event',
      relatedId: event._id
    });

    res.json(event);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete an event (Admin only)
router.delete('/events/:id', protect, admin, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    await event.deleteOne();
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Approve payment (Admin only)
router.post('/events/:id/approve-payment', protect, admin, async (req, res) => {
  const { userId } = req.body;
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const registration = event.registeredUsers.find(r => r.user && r.user.toString() === userId);
    if (!registration) return res.status(404).json({ message: 'Registration not found' });

    registration.paymentStatus = 'paid';
    await event.save();

    await Notification.create({
      title: 'Payment Approved!',
      message: `Your payment for event "${event.title}" has been verified. Your ticket pass is now active!`,
      type: 'event',
      targetUsers: [userId],
      relatedId: event._id
    });

    res.json({ message: 'Payment approved successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
