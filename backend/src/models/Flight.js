const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const flightSchema = new mongoose.Schema(
  {
    flightNumber: { type: String, required: true, unique: true },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    departureTime: { type: Date, required: true },
    arrivalTime: { type: Date, required: true },
    price: { type: Number, required: true },
    seatsAvailable: { type: Number, required: true },
    reviews: [reviewSchema],
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

// Indexes for performance
flightSchema.index({ departureTime: 1 });
flightSchema.index({ origin: 1 });
flightSchema.index({ destination: 1 });
// Compound index for common searches
flightSchema.index({ origin: 1, destination: 1, departureTime: 1 });

// Helper to recalc average rating
flightSchema.methods.recalculateRating = function () {
  if (!this.reviews || this.reviews.length === 0) {
    this.averageRating = 0;
    this.reviewCount = 0;
    return;
  }
  const sum = this.reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
  this.reviewCount = this.reviews.length;
  this.averageRating = Math.round((sum / this.reviewCount) * 10) / 10; // 1 decimal place
};

module.exports = mongoose.model("Flight", flightSchema);
