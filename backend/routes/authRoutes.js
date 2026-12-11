const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { protect } = require('../middleware/authMiddleware');
const Event = require('../models/Event');
const { validateRegister, validateLogin } = require('../middleware/validationMiddleware');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_jwt_secret', { expiresIn: '30d' });
};

// Register
router.post('/register', validateRegister, async (req, res) => {
  const { name, email, password, role, department, year, rollNumber, phoneNumber, cgpa } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'User already exists with this email' });

    if (rollNumber) {
      const rollExists = await User.findOne({ rollNumber });
      if (rollExists) return res.status(400).json({ message: 'Roll number already registered' });
    }

    const user = await User.create({ 
      name, 
      email, 
      password, 
      role: role || 'user', 
      department: department || 'General', 
      year: year ? parseInt(year) : 1, 
      rollNumber,
      phoneNumber: phoneNumber || '',
      cgpa: cgpa ? parseFloat(cgpa) : 8.0
    });
    
    // Auto Department Group Allocation
    if (user.department) {
      const ChatGroup = require('../models/ChatGroup');
      let deptGroup = await ChatGroup.findOne({ name: user.department, type: 'department' });
      if (!deptGroup) {
        deptGroup = await ChatGroup.create({ name: user.department, type: 'department', members: [] });
      }
      if (!deptGroup.members.includes(user._id)) {
        deptGroup.members.push(user._id);
        await deptGroup.save();
      }
    }

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      year: user.year,
      rollNumber: user.rollNumber,
      phoneNumber: user.phoneNumber,
      cgpa: user.cgpa,
      token: generateToken(user._id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login
router.post('/login', validateLogin, async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        year: user.year,
        rollNumber: user.rollNumber,
        phoneNumber: user.phoneNumber,
        cgpa: user.cgpa,
        token: generateToken(user._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Forgot Password - Generates reset token/code
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'No user registered with this email address' });
    }

    // Generate a 6-digit verification code or token
    const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 30 * 60 * 1000; // 30 minutes
    await user.save();

    // In production, send email via Nodemailer/SendGrid. For now, return resetToken for instant test/demo verification.
    console.log(`[PASSWORD RESET] Token for ${email}: ${resetToken}`);
    res.json({
      message: 'Password reset code generated successfully. Check your email or use the verification code.',
      resetCode: resetToken // Provided for smooth demonstration/testing
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reset Password
router.post('/reset-password', async (req, res) => {
  const { email, resetCode, newPassword } = req.body;
  try {
    const user = await User.findOne({
      email,
      resetPasswordToken: resetCode,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset code' });
    }

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password has been successfully reset! You can now log in with your new password.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get User Profile
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('joinedClubs').select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Find events registered by this user
    const registeredEvents = await Event.find({ 'registeredUsers.user': req.user._id });

    res.json({
      user,
      registeredEvents
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update User Profile
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.name = req.body.name || user.name;
    user.department = req.body.department || user.department;
    user.year = req.body.year !== undefined ? parseInt(req.body.year) : user.year;
    user.phoneNumber = req.body.phoneNumber || user.phoneNumber;
    user.cgpa = req.body.cgpa !== undefined ? parseFloat(req.body.cgpa) : user.cgpa;
    
    if (req.body.email) {
      const emailExists = await User.findOne({ email: req.body.email });
      if (emailExists && emailExists._id.toString() !== user._id.toString()) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      user.email = req.body.email;
    }

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      department: updatedUser.department,
      year: updatedUser.year,
      rollNumber: updatedUser.rollNumber,
      phoneNumber: updatedUser.phoneNumber,
      cgpa: updatedUser.cgpa,
      role: updatedUser.role
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Save Push Token
router.post('/push-token', protect, async (req, res) => {
  const { token } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    user.expoPushToken = token;
    await user.save();
    
    res.json({ message: 'Push token saved successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
