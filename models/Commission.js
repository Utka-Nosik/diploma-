const mongoose = require('mongoose');

const CommissionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  artistId: { type: String, required: true },
  artistName: { type: String, required: true },
  clientId: { type: String, required: true },
  clientName: { type: String, required: true },
  price: { type: Number, required: true },
  currency: { type: String, default: 'KZT' },
  status: {
    type: String,
    enum: [
      'requested',
      'accepted',
      'payment_held',
      'in_progress',
      'delivered',
      'completed',
      'disputed',
      'cancelled'
    ],
    default: 'requested'
  },
  escrowValidator: {
    isHeld: { type: Boolean, default: false },
    heldAmount: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },
    heldAt: { type: String, default: null },
    releasedAt: { type: String, default: null },
    validationNote: { type: String, default: '' }
  },
  deadline: { type: String, default: 'Flexible' },
  createdAt: { type: String },
  delivery: {
    previewUrl: { type: String },
    submittedAt: { type: String },
    comment: { type: String }
  },
  timeline: [
    {
      status: { type: String },
      timestamp: { type: String },
      note: { type: String }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.models.Commission || mongoose.model('Commission', CommissionSchema);
