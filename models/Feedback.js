const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, default: null },
  username: { type: String, default: 'Guest' },
  category: { type: String, enum: ['bug', 'ux', 'idea'], default: 'ux' },
  page: { type: String, default: '/' },
  message: { type: String, required: true },
  createdAt: { type: String }
}, { timestamps: true });

module.exports = mongoose.models.Feedback || mongoose.model('Feedback', FeedbackSchema);
