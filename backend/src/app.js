const express = require("express");
const cors = require("cors");

const { notFoundHandler, errorHandler } = require("./middleware/errorHandlers");

const userRoutes = require("./routes/users");
const flightRoutes = require("./routes/flights");
const bookingRoutes = require("./routes/bookings");
const contactRoutes = require("./routes/contacts");
const paymentRoutes = require("./routes/payments");
const destinationRoutes = require("./routes/destinations");

const app = express();

app.use(cors({
  origin: 'http://localhost:4200',
  credentials: true
}));
app.use(express.json());

// Add logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`, req.query);
  next();
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/users", userRoutes);
app.use("/api/flights", flightRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/destinations", destinationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
