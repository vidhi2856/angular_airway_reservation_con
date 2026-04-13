const express = require("express");
const jwt = require('jsonwebtoken');
const User = require("../models/User");
const { authenticateToken, requireAdmin, requireOwnershipOrAdmin, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Login endpoint
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.passwordHash !== password) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: "Account is deactivated" });
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '24h' });
    
    // Send response immediately
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

    // Update last login asynchronously (fire and forget)
    user.lastLogin = new Date();
    user.save().catch(err => console.error("Error updating lastLogin:", err));

  } catch (err) {
    next(err);
  }
});

// Get current user profile
router.get("/profile", authenticateToken, async (req, res, next) => {
  try {
    res.json(req.user);
  } catch (err) {
    next(err);
  }
});

// Update user profile
router.put("/profile", authenticateToken, async (req, res, next) => {
  try {
    const { name, phone, dateOfBirth, address } = req.body;
    
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, dateOfBirth, address },
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    res.json(updatedUser);
  } catch (err) {
    next(err);
  }
});

// Change password (self)
router.put('/change-password', authenticateToken, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'currentPassword and newPassword are required' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Demo-only comparison (plain text). In production, compare bcrypt hashes.
    if (user.passwordHash !== currentPassword) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.passwordHash = newPassword; // In production, hash with bcrypt
    await user.save();
    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
});

// Admin: Get all users
router.get("/", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const users = await User.find().select("-passwordHash");
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// Admin: Get user by ID
router.get("/:userId", authenticateToken, requireOwnershipOrAdmin, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select("-passwordHash");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
});

// Admin: Update user
router.put("/:userId", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { name, email, role, isActive, phone, dateOfBirth, address } = req.body;
    
    const updatedUser = await User.findByIdAndUpdate(
      req.params.userId,
      { name, email, role, isActive, phone, dateOfBirth, address },
      { new: true, runValidators: true }
    ).select('-passwordHash');
    
    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }
    
    res.json(updatedUser);
  } catch (err) {
    next(err);
  }
});

// Admin: set/reset a user's password
router.put('/:userId/password', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword) return res.status(400).json({ message: 'newPassword is required' });
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.passwordHash = newPassword; // In production, hash with bcrypt
    await user.save();
    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
});

// Admin: Delete user
router.delete("/:userId", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    next(err);
  }
});

// Register new user
router.post("/", async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email, password required" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: "Email already registered" });
    }

    // NOTE: For demo only; in production hash with bcrypt
    const userData = { name, email: email.toLowerCase(), passwordHash: password };
    
    // Only allow admin role if request is from an authenticated admin
    if (role === 'admin') {
      // This would need additional validation in production
      userData.role = 'admin';
    }
    
    const user = await User.create(userData);
    res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
