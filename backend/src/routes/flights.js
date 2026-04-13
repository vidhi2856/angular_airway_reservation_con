const express = require("express");
const Flight = require("../models/Flight");
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get all flights (public)
router.get("/", async (req, res, next) => {
  try {
    const { from, to, origin, destination, date, passengers } = req.query;
    let query = {};
    
    // Handle both 'from/origin' and 'to/destination' parameters for compatibility
    const fromCity = from || origin;
    const toCity = to || destination;
    
    // Helper to escape regex special characters
    const escapeRegExp = (string) => {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    };

    // Use anchored regex to utilize indexes where possible
    if (fromCity) query.origin = new RegExp('^' + escapeRegExp(fromCity), 'i');
    if (toCity) query.destination = new RegExp('^' + escapeRegExp(toCity), 'i');
    
    // More flexible date filtering
    if (date) {
      const searchDate = new Date(date);
      // Show flights from the selected date onwards (not just exact date)
      query.departureTime = { $gte: searchDate };
    }
    
    const flights = await Flight.find(query).sort({ departureTime: 1 });
    res.json(flights);
  } catch (err) {
    next(err);
  }
});

// Get flight by ID
router.get("/:id", async (req, res, next) => {
  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) {
      return res.status(404).json({ message: "Flight not found" });
    }
    res.json(flight);
  } catch (err) {
    next(err);
  }
});

// Get reviews for a flight (public)
router.get('/:id/reviews', async (req, res, next) => {
  try {
    const flight = await Flight.findById(req.params.id).select('reviews averageRating reviewCount');
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }
    res.json({
      averageRating: flight.averageRating || 0,
      reviewCount: flight.reviewCount || 0,
      reviews: flight.reviews || []
    });
  } catch (err) {
    next(err);
  }
});

// Add a review to a flight (authenticated)
router.post('/:id/reviews', authenticateToken, async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const flight = await Flight.findById(req.params.id);
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }

    // Prevent duplicate reviews by same user (optional)
    const alreadyReviewed = (flight.reviews || []).some(r => r.user?.toString() === req.user._id.toString());
    if (alreadyReviewed) {
      return res.status(400).json({ message: 'You have already reviewed this flight' });
    }

    flight.reviews = flight.reviews || [];
    flight.reviews.push({ user: req.user._id, rating, comment });
    flight.recalculateRating();
    await flight.save();

    res.status(201).json({
      message: 'Review added',
      averageRating: flight.averageRating,
      reviewCount: flight.reviewCount,
      reviews: flight.reviews
    });
  } catch (err) {
    next(err);
  }
});

// Admin: Create new flight
router.post("/", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { flightNumber } = req.body;
    
    // Check for duplicates
    const existing = await Flight.findOne({ flightNumber });
    if (existing) {
      return res.status(400).json({ message: "Flight Number already exists" });
    }

    const flight = await Flight.create(req.body);
    res.status(201).json(flight);
  } catch (err) {
    next(err);
  }
});

// Admin: Update flight
router.put("/:id", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { flightNumber } = req.body;
    
    // Check if new flight number conflicts with existing flight
    if (flightNumber) {
      const existing = await Flight.findOne({ flightNumber, _id: { $ne: req.params.id } });
      if (existing) {
        return res.status(400).json({ message: "Flight Number already exists" });
      }
    }

    const flight = await Flight.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!flight) {
      return res.status(404).json({ message: "Flight not found" });
    }
    
    res.json(flight);
  } catch (err) {
    next(err);
  }
});

// Admin: Delete flight
router.delete("/:id", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const flight = await Flight.findByIdAndDelete(req.params.id);
    if (!flight) {
      return res.status(404).json({ message: "Flight not found" });
    }
    res.json({ message: "Flight deleted successfully" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
