const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const User = require('../models/User');

// Get all notifications (with optional type filtering)
router.get('/', protect, async (req, res) => {
  try {
    const { type } = req.query;
    let query = {
      $or: [
        { targetUsers: { $size: 0 } },
        { targetUsers: req.user._id }
      ]
    };

    if (type && type !== 'all') {
      query.type = type;
    }

    let notifications = await Notification.find(query).sort({ createdAt: -1 });

    // Seed default sample notifications if database is empty
    if (notifications.length === 0 && (!type || type === 'all')) {
      const mockNotifications = [
        {
          title: 'Semester End Examination Timetable Released',
          message: 'The official semester examination timetable has been published. Hall tickets will be available for download starting next Monday.',
          type: 'exam',
          priority: 'high'
        },
        {
          title: 'Google & Microsoft Campus Placement Drive',
          message: 'Registration is now open for 3rd and 4th year CSE/IT students with minimum CGPA 7.5. Submit your updated resumes by Friday.',
          type: 'placement',
          priority: 'high'
        },
        {
          title: 'Hackathon 2026 Registration Open',
          message: 'Register your teams for the 24-hour Inter-Department Hackathon. Limited slots remaining!',
          type: 'event',
          priority: 'normal'
        },
        {
          title: 'Robotics & Coding Club Weekly Workshop',
          message: 'Join us this Wednesday at 4:00 PM for hands-on ROS and Arduino development in CS Lab 3.',
          type: 'club',
          priority: 'normal'
        },
        {
          title: 'Campus Network Maintenance Notice',
          message: 'Campus Wi-Fi and server maintenance will take place this Sunday from 2:00 AM to 6:00 AM.',
          type: 'alert',
          priority: 'normal'
        }
      ];
      await Notification.insertMany(mockNotifications);
      notifications = await Notification.find(query).sort({ createdAt: -1 });
    }

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Broadcast notification (Admin only)
router.post('/', protect, admin, async (req, res) => {
  const { title, message, type, priority, department, targetUsers } = req.body;
  try {
    let finalTargets = targetUsers || [];

    // If specific department is chosen, find students of that department
    if (department && department !== 'All' && (!targetUsers || targetUsers.length === 0)) {
      const deptUsers = await User.find({ department }).select('_id expoPushToken');
      finalTargets = deptUsers.map(u => u._id);
    }

    const notification = await Notification.create({
      title,
      message,
      type: type || 'general',
      priority: priority || 'normal',
      targetUsers: finalTargets
    });

    // Send Push Notifications if Expo push tokens exist
    let pushQuery = { expoPushToken: { $exists: true, $ne: '' } };
    if (finalTargets.length > 0) {
      pushQuery._id = { $in: finalTargets };
    }
    const recipients = await User.find(pushQuery).select('expoPushToken');
    const pushMessages = recipients.map(u => ({
      to: u.expoPushToken,
      sound: 'default',
      title: title,
      body: message,
      data: { notificationId: notification._id, type: notification.type }
    }));

    if (pushMessages.length > 0) {
      try {
        await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pushMessages)
        });
      } catch (pushErr) {
        console.warn('Push notification delivery skipped or failed:', pushErr.message);
      }
    }

    res.status(201).json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
