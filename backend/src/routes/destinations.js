const express = require('express');
const router = express.Router();
const Destination = require('../models/Destination');
const { authenticateToken } = require('../middleware/auth');

// Get all destinations (Public)
router.get('/', async (req, res) => {
  try {
    const destinations = await Destination.find().sort({ createdAt: -1 });
    res.json(destinations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add a new destination (Admin only)
router.post('/', authenticateToken, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied' });
  }

  const destination = new Destination({
    city: req.body.city,
    country: req.body.country,
    image: req.body.image,
    description: req.body.description,
    price: req.body.price
  });

  try {
    const newDestination = await destination.save();
    res.status(201).json(newDestination);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update a destination (Admin only)
router.put('/:id', authenticateToken, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied' });
  }

  try {
    const destination = await Destination.findById(req.params.id);
    if (!destination) {
      return res.status(404).json({ message: 'Destination not found' });
    }

    if (req.body.city) destination.city = req.body.city;
    if (req.body.country) destination.country = req.body.country;
    if (req.body.image) destination.image = req.body.image;
    if (req.body.description) destination.description = req.body.description;
    if (req.body.price) destination.price = req.body.price;

    const updatedDestination = await destination.save();
    res.json(updatedDestination);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete a destination (Admin only)
router.delete('/:id', authenticateToken, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied' });
  }

  try {
    const destination = await Destination.findById(req.params.id);
    if (!destination) {
      return res.status(404).json({ message: 'Destination not found' });
    }

    await destination.deleteOne();
    res.json({ message: 'Destination deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
