const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Event = require('../models/Event');
const User = require('../models/User');
const ChatGroup = require('../models/ChatGroup');
const Notification = require('../models/Notification');
const QRCode = require('qrcode');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');

// Helper to check user eligibility for an event
const checkEligibility = (event, user) => {
  const reasons = [];
  let isEligible = true;

  if (!user || user.role === 'admin') {
    return { isEligible: true, reasons: ['Admin access granted'] };
  }

  // 1. Department Check
  const allowedDepts = event.eligibility?.allowedDepartments || [];
  const singleDept = event.eligibility?.department;
  
  if (allowedDepts.length > 0 && !allowedDepts.includes('All')) {
    if (!allowedDepts.includes(user.department)) {
      isEligible = false;
      reasons.push(`Restricted to departments: ${allowedDepts.join(', ')} (Your department: ${user.department || 'None'})`);
    }
  } else if (singleDept && singleDept !== 'All' && singleDept !== user.department) {
    isEligible = false;
    reasons.push(`Restricted to department: ${singleDept} (Your department: ${user.department || 'None'})`);
  }

  // 2. Year Check
  const minYear = event.eligibility?.minYear || 1;
  const legacyYear = event.eligibility?.year;
  if (user.year && user.year < minYear) {
    isEligible = false;
    reasons.push(`Minimum year required: ${minYear} (Your year: ${user.year})`);
  } else if (legacyYear && legacyYear !== 'All' && !legacyYear.includes(user.year?.toString())) {
    isEligible = false;
    reasons.push(`Eligible year: ${legacyYear} (Your year: ${user.year})`);
  }

  // 3. CGPA Check
  const minCGPA = event.eligibility?.minCGPA || 0;
  const userCGPA = user.cgpa !== undefined ? user.cgpa : 8.0;
  if (minCGPA > 0 && userCGPA < minCGPA) {
    isEligible = false;
    reasons.push(`Minimum CGPA required: ${minCGPA} (Your CGPA: ${userCGPA.toFixed(2)})`);
  }

  // 4. Club Membership Check
  if (event.eligibility?.clubMembershipRequired && event.organizedBy) {
    const isClubMember = user.joinedClubs?.some(c => c.toString() === event.organizedBy.toString());
    if (!isClubMember) {
      isEligible = false;
      reasons.push('Club membership is mandatory for this event');
    }
  }

  // 5. Max Slots Check
  if (event.maxSlots && event.registeredUsers && event.registeredUsers.length >= event.maxSlots) {
    const alreadyRegistered = event.registeredUsers.some(r => (r.user?._id || r.user)?.toString() === user._id.toString());
    if (!alreadyRegistered) {
      isEligible = false;
      reasons.push(`Registration full! All ${event.maxSlots} slots are booked.`);
    }
  }

  return { isEligible, reasons };
};

// Get all events (Filtered or annotated with eligibility)
router.get('/', protect, async (req, res) => {
  try {
    let query = {};
    const { type, category } = req.query;

    if (type === 'past') {
      query.date = { $lt: new Date() };
    } else if (type === 'upcoming') {
      query.date = { $gte: new Date() };
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    let events = await Event.find(query).populate('organizedBy').sort({ date: 1 });

    // Seed default mock events if database is empty
    if (events.length === 0 && !type && !category) {
      const mockEvents = [
        {
          title: 'Inter-Department Hackathon 2026',
          description: '24-hour coding challenge to solve real-world problems. Great prizes and mentorship from tech leaders!',
          date: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
          location: 'CS Advanced Computing Lab 3',
          category: 'Hackathon',
          maxSlots: 80,
          eligibility: {
            department: 'Computer Science',
            allowedDepartments: ['Computer Science', 'Information Technology', 'AI & DS'],
            minYear: 2,
            minCGPA: 7.0,
            clubMembershipRequired: false
          },
          imageUrl: 'https://images.unsplash.com/photo-1504384308090-c564bd248275?w=500',
          isPaid: false
        },
        {
          title: 'Annual Tech Symposium & Robotics Expo',
          description: 'A grand symposium showcasing robotics prototypes, guest lectures, and paper presentations.',
          date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
          location: 'Main Auditorium',
          category: 'Technical',
          maxSlots: 200,
          eligibility: {
            department: 'All',
            allowedDepartments: ['All'],
            minYear: 1,
            minCGPA: 0
          },
          imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=500',
          isPaid: true,
          price: 150,
          upiId: 'college@upi'
        },
        {
          title: 'Campus Cultural Fest 2026',
          description: 'Annual college cultural evening featuring musical performances, dance battles, and art galleries.',
          date: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
          location: 'Open Air Amphitheatre',
          category: 'Cultural',
          maxSlots: 500,
          eligibility: {
            department: 'All',
            allowedDepartments: ['All'],
            minYear: 1,
            minCGPA: 0
          },
          imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500',
          isPaid: false
        },
        {
          title: 'Freshers Induction Gala',
          description: 'Welcome gala and orientation for incoming first-year students.',
          date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000), // Past event
          location: 'Main Auditorium',
          category: 'Cultural',
          eligibility: { department: 'All', allowedDepartments: ['All'] },
          imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500',
          isPaid: false,
          driveLink: 'https://drive.google.com/drive/folders/freshers2026'
        }
      ];
      await Event.insertMany(mockEvents);
      events = await Event.find(query).populate('organizedBy').sort({ date: 1 });
    }

    // Attach student eligibility status to each event
    const user = await User.findById(req.user._id);
    const enrichedEvents = events.map(event => {
      const eventObj = event.toObject();
      const eligibilityInfo = checkEligibility(event, user);
      eventObj.userEligibility = eligibilityInfo;
      eventObj.totalSlots = event.maxSlots || 100;
      eventObj.bookedSlots = event.registeredUsers?.length || 0;
      eventObj.availableSlotsLeft = Math.max(0, (event.maxSlots || 100) - (event.registeredUsers?.length || 0));
      return eventObj;
    });

    res.json(enrichedEvents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single event
router.get('/:id', protect, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizedBy');
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    const user = await User.findById(req.user._id);
    const eventObj = event.toObject();

    // Check Eligibility
    eventObj.userEligibility = checkEligibility(event, user);
    eventObj.totalSlots = event.maxSlots || 100;
    eventObj.bookedSlots = event.registeredUsers?.length || 0;
    eventObj.availableSlotsLeft = Math.max(0, (event.maxSlots || 100) - (event.registeredUsers?.length || 0));

    if (event.isPaid) {
      const upiUri = `upi://pay?pa=${event.upiId || 'college@upi'}&pn=ACECollege&am=${event.price}&cu=INR&tn=Event_${event.title.replace(/\s+/g, '_')}`;
      eventObj.paymentQr = await QRCode.toDataURL(upiUri);
      eventObj.upiUri = upiUri;
    }
    
    // Add registration QR code if user is registered
    const registration = event.registeredUsers.find(r => r.user && r.user.toString() === req.user._id.toString());
    if (registration) {
      eventObj.userRegistration = registration;
      const qrData = JSON.stringify({ 
        ticketCode: registration.ticketCode,
        eventId: event._id,
        userId: req.user._id, 
        studentName: user.name,
        rollNumber: user.rollNumber,
        eventTitle: event.title,
        role: registration.role,
        attended: registration.attended
      });
      eventObj.registrationQr = await QRCode.toDataURL(qrData);
    }
    
    res.json(eventObj);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Register for an event
router.post('/:id/register', protect, async (req, res) => {
  const { role, paymentId } = req.body;
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const user = await User.findById(req.user._id);

    // Intelligent Eligibility System Verification
    const eligibilityCheck = checkEligibility(event, user);
    if (!eligibilityCheck.isEligible && user.role !== 'admin') {
      return res.status(403).json({ 
        message: 'Eligibility criteria not met: ' + eligibilityCheck.reasons.join('; '),
        reasons: eligibilityCheck.reasons 
      });
    }

    // Check if already registered
    let registration = event.registeredUsers.find(r => {
      const uId = r.user ? r.user.toString() : r.toString();
      return uId === req.user._id.toString();
    });
    
    let ticketCode = registration?.ticketCode;

    if (!registration) {
      // Generate unique ticket code: ACE-<EventIdPart>-<RandomToken>
      ticketCode = `ACE-${event._id.toString().slice(-4).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
      
      registration = { 
        user: req.user._id, 
        role: role || 'Participant',
        paymentId: paymentId || '',
        paymentStatus: event.isPaid ? (paymentId ? 'pending' : 'pending') : 'paid',
        ticketCode: ticketCode,
        registeredAt: new Date(),
        attended: false
      };
      event.registeredUsers.push(registration);
      await event.save();

      // Automatically add student to the Event Discussion Chat Group
      try {
        let eventChatGroup = await ChatGroup.findOne({ referenceId: event._id, type: 'event' });
        if (!eventChatGroup) {
          eventChatGroup = await ChatGroup.create({
            name: `${event.title} Discussion`,
            type: 'event',
            referenceId: event._id,
            members: [req.user._id]
          });
        } else if (!eventChatGroup.members.includes(req.user._id)) {
          eventChatGroup.members.push(req.user._id);
          await eventChatGroup.save();
        }
      } catch (chatErr) {
        console.error('Error adding user to event chat group:', chatErr);
      }
    } else if (paymentId && registration.paymentStatus !== 'paid') {
      registration.paymentId = paymentId;
      await event.save();
    }

    // Generate QR Code data (User ID + Event ID + Ticket Code + Name)
    const qrPayload = JSON.stringify({ 
      ticketCode: registration.ticketCode || ticketCode,
      eventId: event._id, 
      userId: req.user._id, 
      studentName: user.name,
      rollNumber: user.rollNumber,
      eventTitle: event.title,
      role: registration.role || role || 'Participant'
    });
    
    const qrCodeImage = await QRCode.toDataURL(qrPayload);

    res.json({ 
      message: 'Registered successfully', 
      ticketCode: registration.ticketCode || ticketCode,
      qrCode: qrCodeImage 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// QR Code Attendance Verification Endpoint (Admin or Volunteer)
router.post('/verify-attendance', protect, async (req, res) => {
  const { eventId, ticketCode, qrData } = req.body;
  try {
    let targetEventId = eventId;
    let targetTicketCode = ticketCode;

    // Parse scanned JSON string if provided
    if (qrData) {
      try {
        const parsed = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
        targetEventId = targetEventId || parsed.eventId;
        targetTicketCode = targetTicketCode || parsed.ticketCode;
      } catch (e) {
        // Continue if qrData is a direct code
        if (!targetTicketCode) targetTicketCode = qrData;
      }
    }

    if (!targetTicketCode) {
      return res.status(400).json({ message: 'Ticket code or QR scan data is required' });
    }

    let event;
    if (targetEventId) {
      event = await Event.findById(targetEventId).populate('registeredUsers.user', 'name rollNumber email department');
    } else {
      event = await Event.findOne({ 'registeredUsers.ticketCode': targetTicketCode }).populate('registeredUsers.user', 'name rollNumber email department');
    }

    if (!event) {
      return res.status(404).json({ message: 'Event or Ticket not found' });
    }

    const registration = event.registeredUsers.find(r => r.ticketCode === targetTicketCode);
    if (!registration) {
      return res.status(404).json({ message: 'Invalid Ticket! No matching registration found for this event.' });
    }

    // Prevent duplicate entries!
    if (registration.attended) {
      return res.status(409).json({ 
        message: 'DUPLICATE ENTRY ALERT: This ticket has ALREADY been scanned and admitted!',
        student: registration.user,
        role: registration.role,
        attendedAt: registration.attendedAt,
        alreadyAdmitted: true
      });
    }

    // Mark attendance
    registration.attended = true;
    registration.attendedAt = new Date();
    await event.save();

    res.json({
      success: true,
      message: `Admission Approved! Welcome ${registration.user?.name || 'Student'}.`,
      student: registration.user,
      role: registration.role,
      eventTitle: event.title,
      attendedAt: registration.attendedAt
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Event Attendees / Registrations (Admin View)
router.get('/:id/attendees', protect, admin, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('registeredUsers.user', 'name email rollNumber department year phoneNumber cgpa');
    if (!event) return res.status(404).json({ message: 'Event not found' });

    res.json({
      eventTitle: event.title,
      totalSlots: event.maxSlots || 100,
      totalRegistered: event.registeredUsers.length,
      totalAttended: event.registeredUsers.filter(r => r.attended).length,
      attendees: event.registeredUsers
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
