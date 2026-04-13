const express = require("express");
const Booking = require("../models/Booking");
const Flight = require("../models/Flight");
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get all bookings (Admin only)
router.get("/", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const bookings = await Booking.find().populate("user", "name email").populate("flight");
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

// Get user's own bookings
router.get("/my-bookings", authenticateToken, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id }).populate("flight");
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

// Get booking by ID
router.get("/:id", authenticateToken, async (req, res, next) => {
  try {
    let query = { _id: req.params.id };
    
    // If not admin, only allow access to own bookings
    if (req.user.role !== 'admin') {
      query.user = req.user._id;
    }
    
    const booking = await Booking.findOne(query).populate("user", "name email").populate("flight");
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.json(booking);
  } catch (err) {
    next(err);
  }
});

// Create new booking
router.post("/", authenticateToken, async (req, res, next) => {
  try {
    const { flight, seats } = req.body;
    const user = req.user._id;
    
    if (!flight || !seats) {
      return res.status(400).json({ message: "flight and seats required" });
    }

    const flightDoc = await Flight.findById(flight);
    if (!flightDoc) return res.status(404).json({ message: "Flight not found" });
    if (flightDoc.seatsAvailable < seats) {
      return res.status(400).json({ message: "Not enough seats available" });
    }

    const totalPrice = flightDoc.price * seats;

    const booking = await Booking.create({ user, flight, seats, totalPrice });

    flightDoc.seatsAvailable -= seats;
    await flightDoc.save();

    const populatedBooking = await Booking.findById(booking._id).populate("flight");
    res.status(201).json(populatedBooking);
  } catch (err) {
    next(err);
  }
});

// Update booking (Admin only)
router.put("/:id", authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { seats, status } = req.body;
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // If changing seats, update flight availability
    if (seats && seats !== booking.seats) {
      const flight = await Flight.findById(booking.flight);
      const seatDifference = seats - booking.seats;
      
      if (seatDifference > 0 && flight.seatsAvailable < seatDifference) {
        return res.status(400).json({ message: "Not enough seats available" });
      }
      
      flight.seatsAvailable -= seatDifference;
      booking.totalPrice = flight.price * seats;
      await flight.save();
    }

    booking.seats = seats || booking.seats;
    booking.status = status || booking.status;
    await booking.save();

    const updatedBooking = await Booking.findById(booking._id).populate("user", "name email").populate("flight");
    res.json(updatedBooking);
  } catch (err) {
    next(err);
  }
});

// Cancel booking (User can cancel own, Admin can cancel any)
router.delete("/:id", authenticateToken, async (req, res, next) => {
  try {
    let query = { _id: req.params.id };
    
    // If not admin, only allow canceling own bookings
    if (req.user.role !== 'admin') {
      query.user = req.user._id;
    }
    
    const booking = await Booking.findOne(query);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Return seats to flight
    const flight = await Flight.findById(booking.flight);
    if (flight) {
      flight.seatsAvailable += booking.seats;
      await flight.save();
    }

    await Booking.findByIdAndDelete(booking._id);
    res.json({ message: "Booking permanently deleted" });
  } catch (err) {
    next(err);
  }
});

// Cancel booking (Soft delete/status change, User can cancel own, Admin can cancel any)
router.put("/:id/cancel", authenticateToken, async (req, res, next) => {
  try {
    let query = { _id: req.params.id };
    
    // If not admin, only allow canceling own bookings
    if (req.user.role !== 'admin') {
      query.user = req.user._id;
    }
    
    const booking = await Booking.findOne(query);
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.status === 'cancelled') {
        return res.status(400).json({ message: "Booking is already cancelled" });
    }

    // Return seats to flight
    const flight = await Flight.findById(booking.flight);
    if (flight) {
      flight.seatsAvailable += booking.seats;
      await flight.save();
    }

    booking.status = 'cancelled';
    booking.cancelReason = req.body.cancelReason || 'Cancelled by user';
    await booking.save();

    res.json({ message: "Booking cancelled successfully", booking });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
