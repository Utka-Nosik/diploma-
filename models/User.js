const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  role: { type: String, enum: ['artist', 'client', 'moderator'], default: 'artist' },
  avatar: { type: String },
  bio: { type: String, default: '' },
  location: { type: String, default: 'Kazakhstan' },
  commissionStatus: { type: String, enum: ['open', 'closed', 'busy', null], default: 'open' },
  walletAddress: { type: String, default: null },
  balanceKzt: { type: Number, default: 200000 },
  joined: { type: String },
  stats: {
    completedCommissions: { type: Number, default: 0 },
    rating: { type: Number, default: 5.0 },
    reviewsCount: { type: Number, default: 0 },
    activeOrders: { type: Number, default: 0 },
    orderedCommissions: { type: Number, default: 0 },
    fundedAmount: { type: Number, default: 0 }
  },
  pricing: {
    sketch: { type: Number },
    halfBody: { type: Number },
    fullIllustration: { type: Number },
    currency: { type: String, default: 'KZT' }
  }
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model('User', UserSchema);
