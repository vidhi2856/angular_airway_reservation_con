const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/airway-reservation';

const connectToDatabase = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB successfully');
    
    // Initialize with sample data if database is empty
    await initializeSampleData();
  } catch (error) {
    console.error('MongoDB connection error:', error);
    console.log('Continuing without database - some features may not work');
  }
};

const initializeSampleData = async () => {
  try {
    const User = require('../models/User');
    const Flight = require('../models/Flight');
    
    // Check if admin user exists
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      await User.create({
        name: 'Admin User',
        email: 'admin@airway.com',
        passwordHash: 'admin123', // In production, use bcrypt
        role: 'admin'
      });
      console.log('Admin user created: admin@airway.com / admin123');
    }
    
    // Check if sample flights exist
    const flightCount = await Flight.countDocuments();
    if (flightCount === 0) {
      const today = new Date();
      const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
      const dayAfter = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
      
      const sampleFlights = [
        {
          flightNumber: 'AW101',
          origin: 'New York',
          destination: 'Los Angeles',
          departureTime: new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 8, 0, 0),
          arrivalTime: new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 11, 30, 0),
          price: 299,
          seatsAvailable: 150
        },
        {
          flightNumber: 'AW102',
          origin: 'Los Angeles',
          destination: 'Chicago',
          departureTime: new Date(dayAfter.getFullYear(), dayAfter.getMonth(), dayAfter.getDate(), 14, 0, 0),
          arrivalTime: new Date(dayAfter.getFullYear(), dayAfter.getMonth(), dayAfter.getDate(), 19, 0, 0),
          price: 199,
          seatsAvailable: 120
        },
        {
          flightNumber: 'AW103',
          origin: 'Chicago',
          destination: 'Miami',
          departureTime: new Date(nextWeek.getFullYear(), nextWeek.getMonth(), nextWeek.getDate(), 10, 30, 0),
          arrivalTime: new Date(nextWeek.getFullYear(), nextWeek.getMonth(), nextWeek.getDate(), 14, 45, 0),
          price: 249,
          seatsAvailable: 180
        },
        {
          flightNumber: 'AW104',
          origin: 'Miami',
          destination: 'Seattle',
          departureTime: new Date(nextMonth.getFullYear(), nextMonth.getMonth(), nextMonth.getDate(), 16, 15, 0),
          arrivalTime: new Date(nextMonth.getFullYear(), nextMonth.getMonth(), nextMonth.getDate(), 19, 45, 0),
          price: 329,
          seatsAvailable: 140
        },
        {
          flightNumber: 'AW105',
          origin: 'Seattle',
          destination: 'Boston',
          departureTime: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 9, 20, 0),
          arrivalTime: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 17, 30, 0),
          price: 279,
          seatsAvailable: 160
        },
        {
          flightNumber: 'AW106',
          origin: 'New York',
          destination: 'Miami',
          departureTime: new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 12, 0, 0),
          arrivalTime: new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate(), 15, 30, 0),
          price: 189,
          seatsAvailable: 200
        },
        {
          flightNumber: 'AW107',
          origin: 'Boston',
          destination: 'Los Angeles',
          departureTime: new Date(dayAfter.getFullYear(), dayAfter.getMonth(), dayAfter.getDate(), 7, 45, 0),
          arrivalTime: new Date(dayAfter.getFullYear(), dayAfter.getMonth(), dayAfter.getDate(), 11, 15, 0),
          price: 349,
          seatsAvailable: 130
        }
      ];
      
      await Flight.insertMany(sampleFlights);
      console.log('7 sample flights created with current dates');
    }
  } catch (error) {
    console.error('Error initializing sample data:', error);
  }
};

module.exports = { connectToDatabase };
