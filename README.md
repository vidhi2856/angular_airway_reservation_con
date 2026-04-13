# Airway Reservation System

A full-stack airline reservation system built with an Angular frontend and a Node.js/Express backend using MongoDB.

## Features

- **User Authentication**: Login/Register with role-based access (User/Admin)
- **Flight Search**: Search flights by origin, destination, and date
- **Flight Booking**: Book flights with seat selection
- **User Dashboard**: View profile and booking history
- **Admin Dashboard**: Manage users, flights, and bookings
- **Responsive Design**: Modern UI with mobile support

## Tech Stack

- **Frontend**: Angular
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT tokens

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn package manager

## Installation & Setup

### 1. Clone the repository
```bash
git clone <repository-url>
cd airway-reservation
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
cd ..
```

### 3. Install Angular Frontend Dependencies
```bash
cd airway-reservation-angular
npm install
cd ..
```

### 4. Create MongoDB Data Directory
```bash
mkdir data
mkdir data\db
```

### 5. Environment Setup
Ensure the backend `.env` file exists with:
```
MONGODB_URI=mongodb://localhost:27017/airway-reservation
JWT_SECRET=mysecretkey123
PORT=5000
```

## Running the Application

### Option 1: Run All Services Together (Windows)
```bash
start-dev.bat
```
This will start:
- Backend server (port 5000)
- Angular frontend server (port 4200)

### Option 2: Run Services Separately

**Start Backend:**
```bash
cd backend
npm install
node index.js
```

**Start Angular Frontend:**
```bash
cd airway-reservation-angular
npm install
ng serve
```

## Access the Application

- **Frontend**: http://localhost:4200
- **Backend API**: http://localhost:5000
- **MongoDB**: mongodb://localhost:27017

## Default Admin Account

- **Email**: admin@airway.com
- **Password**: admin123

## API Endpoints

### Authentication
- `POST /api/users/login` - User login
- `POST /api/users` - User registration

### Flights
- `GET /api/flights` - Get all flights (with optional search params)
- `POST /api/flights` - Create flight (Admin only)
- `PUT /api/flights/:id` - Update flight (Admin only)
- `DELETE /api/flights/:id` - Delete flight (Admin only)

### Bookings
- `GET /api/bookings/my-bookings` - Get user's bookings
- `POST /api/bookings` - Create booking
- `DELETE /api/bookings/:id` - Cancel booking

### Users (Admin)
- `GET /api/users` - Get all users
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is installed and running
   - Check if data directory exists: `data/db`
   - Verify MongoDB URI in `.env` file

2. **Port Already in Use**
   - Kill processes using ports 3000, 5000, or 27017
   - Use different ports in configuration

3. **Dependencies Issues**
   - Delete `node_modules` and run `npm install` again
   - Ensure Node.js version is compatible

4. **Backend API Not Responding**
   - Check if backend server is running on port 5000
   - Verify proxy configuration in frontend `package.json`

5. **Flight Search Not Working**
   - Ensure backend is connected to MongoDB
   - Check browser console for API errors
   - Verify sample data is loaded

### Reset Database
To reset the database with fresh sample data:
1. Stop all services
2. Delete `data/db` folder
3. Recreate: `mkdir data\db`
4. Restart services: `npm run dev`

## Project Structure

```
airway-reservation/
├── public/                 # Static files
├── src/                   # Frontend source
│   ├── components/        # Reusable components
│   ├── pages/            # Page components
│   ├── context/          # React context
│   └── assets/           # Images and static assets
├── backend/              # Backend source
│   ├── src/
│   │   ├── config/       # Database configuration
│   │   ├── middleware/   # Express middleware
│   │   ├── models/       # MongoDB models
│   │   └── routes/       # API routes
│   └── index.js          # Server entry point
├── data/                 # MongoDB data directory
└── package.json          # Project dependencies
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
