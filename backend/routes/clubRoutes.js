const express = require('express');
const router = express.Router();
const Club = require('../models/Club');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const Notification = require('../models/Notification');
const ClubLeaveRequest = require('../models/ClubLeaveRequest');

// Get all clubs (with optional category filter)
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    let query = {};
    if (category && category !== 'All') {
      query.category = category;
    }

    let clubs = await Club.find(query);
    
    // If no clubs exist in the database, seed some default ones for demo purposes
    if (clubs.length === 0 && (!category || category === 'All')) {
      const mockClubs = [
        {
          name: 'ACE Coding Club',
          description: 'Master Data Structures, Web/App development, and participate in national hackathons and competitive programming.',
          category: 'Technical',
          activities: ['Weekly LeetCode Challenges', 'Full-Stack Hackathons', 'Open Source Sprints'],
          members: [],
          availableSlots: [
            { time: 'Monday 4:00 PM', capacity: 30, bookedBy: [] },
            { time: 'Wednesday 4:00 PM', capacity: 30, bookedBy: [] }
          ],
          imageUrl: 'https://images.unsplash.com/photo-1515879212627-48761241328a?w=500'
        },
        {
          name: 'Robotics & AI Club',
          description: 'Hands-on hardware prototyping, drone technology, embedded systems, and machine learning models.',
          category: 'Innovation',
          activities: ['Drone Building', 'Autonomous Robot Wars', 'AI Paper Discussions'],
          members: [],
          availableSlots: [
            { time: 'Tuesday 4:30 PM', capacity: 25, bookedBy: [] },
            { time: 'Friday 4:30 PM', capacity: 25, bookedBy: [] }
          ],
          imageUrl: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=500'
        },
        {
          name: 'Music, Drama & Fine Arts Club',
          description: 'Explore your creative side with live band jam sessions, classical vocals, theatrical acting, and art exhibitions.',
          category: 'Cultural',
          activities: ['Acoustic Jam Sessions', 'Stage Plays', 'Canvas Painting Workshops'],
          members: [],
          availableSlots: [
            { time: 'Tuesday 5:00 PM', capacity: 20, bookedBy: [] },
            { time: 'Thursday 5:00 PM', capacity: 20, bookedBy: [] }
          ],
          imageUrl: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=500'
        },
        {
          name: 'Sports & Athletics Society',
          description: 'Stay fit with football, cricket tournaments, basketball drills, badminton leagues, and morning fitness.',
          category: 'Sports',
          activities: ['Intra-college Football League', 'Athletics Meet', 'Weekend Badminton Drills'],
          members: [],
          availableSlots: [
            { time: 'Friday 6:00 AM', capacity: 40, bookedBy: [] },
            { time: 'Saturday 7:00 AM', capacity: 40, bookedBy: [] }
          ],
          imageUrl: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=500'
        },
        {
          name: 'Lens & Media Photography Club',
          description: 'Learn DSLR photography, visual storytelling, drone videography, and cover official college fests.',
          category: 'Photography',
          activities: ['Photowalks', 'Photoshop & Lightroom Bootcamps', 'Event Media Coverage'],
          members: [],
          availableSlots: [
            { time: 'Saturday 4:00 PM', capacity: 20, bookedBy: [] }
          ],
          imageUrl: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500'
        }
      ];
      
      await Club.insertMany(mockClubs);
      clubs = await Club.find(query);
    }
    
    res.json(clubs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a club (Admin only)
router.post('/', protect, admin, async (req, res) => {
  const { name, description, category, activities, imageUrl, availableSlots } = req.body;
  try {
    const club = await Club.create({
      name,
      description,
      category: category || 'Technical',
      activities: activities || ['General Club Activities'],
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=500',
      availableSlots: availableSlots || [
        { time: 'Monday 4:00 PM', capacity: 20, bookedBy: [] },
        { time: 'Wednesday 4:00 PM', capacity: 20, bookedBy: [] }
      ]
    });

    // Create Notification
    await Notification.create({
      title: 'New Club Registered!',
      message: `A new club "${club.name}" is now available.`,
      type: 'club',
      relatedId: club._id
    });

    // Send Push Notifications
    const users = await User.find({ expoPushToken: { $exists: true } });
    const messages = users.map(u => ({
      to: u.expoPushToken,
      sound: 'default',
      title: 'New Club Registered!',
      body: `A new club "${club.name}" is now available.`,
      data: { clubId: club._id },
    }));

    if (messages.length > 0) {
      try {
        await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(messages),
        });
      } catch (e) {
        console.error('Error sending push notifications:', e);
      }
    }

    res.status(201).json(club);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a club (Admin only)
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });
    
    await club.deleteOne();
    res.json({ message: 'Club deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a club (Admin only)
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const club = await Club.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!club) return res.status(404).json({ message: 'Club not found' });
    
    // Create Notification
    await Notification.create({
      title: 'Club Details Updated!',
      message: `The details for club "${club.name}" have been updated.`,
      type: 'club',
      relatedId: club._id
    });

    res.json(club);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single club
router.get('/:id', async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });
    res.json(club);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Join a club & book slot
router.post('/:id/join', protect, async (req, res) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });

    let userJoined = false;
    if (!club.members.includes(req.user._id)) {
      club.members.push(req.user._id);
      userJoined = true;
      
      // Add club to user's joined clubs
      const user = await User.findById(req.user._id);
      user.joinedClubs.push(club._id);
      await user.save();
    }
    
    // Assign slot if provided in req.body
    if(req.body.slotIndex !== undefined && club.availableSlots[req.body.slotIndex]) {
      // Check if user already booked a slot in this club
      const alreadyBooked = club.availableSlots.some(s => s.bookedBy.includes(req.user._id));
      if (alreadyBooked) {
        return res.status(400).json({ message: 'You have already booked a slot in this club.' });
      }
      
      club.availableSlots[req.body.slotIndex].bookedBy.push(req.user._id);
    }
    
    await club.save();

    res.json({ message: userJoined ? 'Successfully joined the club' : 'Slot booked successfully', club });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Submit Club Leave Request
router.post('/:id/leave-request', protect, async (req, res) => {
  const { reason } = req.body;
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ message: 'Club not found' });

    // Check if user is a member
    if (!club.members.includes(req.user._id)) {
      return res.status(400).json({ message: 'You are not a member of this club.' });
    }

    // Check if a pending request already exists
    const existingRequest = await ClubLeaveRequest.findOne({ userId: req.user._id, clubId: club._id, status: 'pending' });
    if (existingRequest) {
      return res.status(400).json({ message: 'You already have a pending leave request for this club.' });
    }

    const request = await ClubLeaveRequest.create({
      userId: req.user._id,
      clubId: club._id,
      reason,
      status: 'pending'
    });

    res.status(201).json({ message: 'Leave request submitted successfully', request });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
