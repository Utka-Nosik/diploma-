const mongoose = require('mongoose');

const ChatSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  commissionId: { type: String },
  participants: [{ type: String }],
  messages: [
    {
      id: { type: String },
      senderId: { type: String },
      senderName: { type: String },
      text: { type: String },
      timestamp: { type: String }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.models.Chat || mongoose.model('Chat', ChatSchema);
