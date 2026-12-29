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
      'revision_requested',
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
    originalUrl: { type: String },
    submittedAt: { type: String },
    comment: { type: String },
    version: { type: Number, default: 1 },
    aiVerification: {
      engine: { type: String },
      checkedAt: { type: String },
      aiAuthenticityScore: { type: Number },
      isAiSuspected: { type: Boolean },
      portfolioStyleMatchScore: { type: Number },
      styleMatchesPortfolio: { type: Boolean },
      portfolioSampleCount: { type: Number },
      verdict: { type: String },
      summary: { type: String },
      signals: [{ type: String }]
    },
    protection: {
      certificateId: { type: String, default: null },
      originalSha256: { type: String, default: null },
      perceptualHash: { type: String, default: null },
      antiAiCloakApplied: { type: Boolean, default: false },
      issuedAt: { type: String, default: null },
      authorId: { type: String, default: null },
      authorName: { type: String, default: null },
      ownerId: { type: String, default: null },
      ownerName: { type: String, default: null },
      transferredAt: { type: String, default: null },
      platformSeal: { type: String, default: null },
      provenance: [
        {
          event: { type: String },
          actorName: { type: String },
          timestamp: { type: String },
          note: { type: String }
        }
      ]
    }
  },
  revisions: [
    {
      requestedBy: { type: String },
      comment: { type: String },
      timestamp: { type: String }
    }
  ],
  appeal: {
    isOpen: { type: Boolean, default: false },
    filedByRole: { type: String, default: null },
    filedById: { type: String, default: null },
    filedByName: { type: String, default: null },
    reason: { type: String, default: '' },
    proofNote: { type: String, default: '' },
    filedAt: { type: String, default: null },
    decision: { type: String, default: null },
    resolvedBy: { type: String, default: null },
    resolutionNote: { type: String, default: '' },
    resolvedAt: { type: String, default: null }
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
