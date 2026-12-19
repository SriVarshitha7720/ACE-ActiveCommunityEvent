const express = require('express');
const router = express.Router();
const ChatGroup = require('../models/ChatGroup');
const Event = require('../models/Event');
const Club = require('../models/Club');
const Message = require('../models/Message');
const { protect } = require('../middleware/authMiddleware');

// Get all chat groups available for the logged-in user
router.get('/my-groups', protect, async (req, res) => {
  try {
    const user = req.user;
    const groups = [];

    // 1. Department Chat Room
    if (user.department) {
      const deptRoomName = `${user.department.replace(/\s+/g, '_')}_Department`;
      const lastMsg = await Message.findOne({ room: deptRoomName }).sort({ createdAt: -1 });
      groups.push({
        id: `dept_${deptRoomName}`,
        name: `${user.department} Department Hub`,
        type: 'department',
        roomName: deptRoomName,
        badge: 'Dept Community',
        lastMessage: lastMsg ? `${lastMsg.senderName}: ${lastMsg.text}` : 'No messages yet. Say hello!'
      });
    }

    // 2. Joined Clubs Chat Rooms
    const userClubs = await Club.find({ members: user._id });
    for (const club of userClubs) {
      const clubRoomName = `Club_${club._id}`;
      const lastMsg = await Message.findOne({ room: clubRoomName }).sort({ createdAt: -1 });
      groups.push({
        id: `club_${club._id}`,
        name: `${club.name} Group`,
        type: 'club',
        roomName: clubRoomName,
        badge: club.category || 'Club',
        lastMessage: lastMsg ? `${lastMsg.senderName}: ${lastMsg.text}` : 'Official club channel'
      });
    }

    // 3. Registered Events Chat Rooms
    const userEvents = await Event.find({ 'registeredUsers.user': user._id, date: { $gte: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) } });
    for (const evt of userEvents) {
      const eventRoomName = `Event_${evt._id}`;
      const lastMsg = await Message.findOne({ room: eventRoomName }).sort({ createdAt: -1 });
      groups.push({
        id: `event_${evt._id}`,
        name: `${evt.title} Discussion`,
        type: 'event',
        roomName: eventRoomName,
        badge: evt.category || 'Event',
        lastMessage: lastMsg ? `${lastMsg.senderName}: ${lastMsg.text}` : 'Participant discussions'
      });
    }

    // 4. Global Campus Square
    const globalLast = await Message.findOne({ room: 'Global_Campus' }).sort({ createdAt: -1 });
    groups.unshift({
      id: 'global_campus',
      name: 'College Campus Square',
      type: 'general',
      roomName: 'Global_Campus',
      badge: 'All Students',
      lastMessage: globalLast ? `${globalLast.senderName}: ${globalLast.text}` : 'Open campus conversation'
    });

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get room messages via REST (useful as fallback if socket is reconnecting)
router.get('/messages/:room', protect, async (req, res) => {
  try {
    const messages = await Message.find({ room: req.params.room }).sort({ createdAt: 1 }).limit(100);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
