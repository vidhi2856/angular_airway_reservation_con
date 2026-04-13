const express = require("express");
const Contact = require("../models/Contact");
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Submit contact form (public)
router.post("/", async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;
    
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const contactData = {
      name,
      email,
      subject,
      message,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent')
    };
    
    const contact = await Contact.create(contactData);
    res.status(201).json({ 
      message: "Thank you for your message! We'll get back to you soon.",
      id: contact._id 
    });
  } catch (err) {
    next(err);
  }
});

// Get all contact submissions (Admin only)
router.get("/", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json(contacts);
  } catch (err) {
    next(err);
  }
});

// Get user's own contact messages
router.get("/my-messages", authenticateToken, async (req, res, next) => {
  try {
    // Find all messages matching the logged-in user's email
    const contacts = await Contact.find({ email: req.user.email }).sort({ createdAt: -1 });
    res.json(contacts);
  } catch (err) {
    next(err);
  }
});

// Get contact by ID (Admin only)
router.get("/:id", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }
    
    // Mark as read when admin views it
    if (contact.status === 'new') {
      contact.status = 'read';
      await contact.save();
    }
    
    res.json(contact);
  } catch (err) {
    next(err);
  }
});

// Update contact status (Admin only)
router.put("/:id", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body;
    
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    
    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }
    
    res.json(contact);
  } catch (err) {
    next(err);
  }
});

// Admin reply to a contact message
router.post("/:id/reply", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { replyMessage } = req.body;
    
    if (!replyMessage) {
      return res.status(400).json({ message: "Reply message is required" });
    }

    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { 
        replyMessage, 
        repliedAt: Date.now(),
        status: 'responded' 
      },
      { new: true, runValidators: true }
    );
    
    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }
    
    res.json({ message: "Reply sent successfully", contact });
  } catch (err) {
    next(err);
  }
});

// Delete contact (Admin only)
router.delete("/:id", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) {
      return res.status(404).json({ message: "Contact not found" });
    }
    res.json({ message: "Contact deleted successfully" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
