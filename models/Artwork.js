const mongoose = require('mongoose');

const ArtworkSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  artistId: { type: String, required: true },
  artistName: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  category: { type: String, default: 'Illustration' },
  tags: [{ type: String }],
  imageUrl: { type: String, required: true },
  originalImageUrl: { type: String, default: null },
  price: { type: Number, default: 0 },
  currency: { type: String, default: 'KZT' },
  likesCount: { type: Number, default: 0 },
  likedBy: [{ type: String }],
  styleFingerprint: {
    brightness: { type: Number },
    contrast: { type: Number },
    saturation: { type: Number },
    warmth: { type: Number },
    edgeDensity: { type: Number },
    aspectRatio: { type: Number },
    hueBins: [{ type: Number }]
  },
  aiVerification: {
    engine: { type: String },
    checkedAt: { type: String },
    aiAuthenticityScore: { type: Number },
    isAiSuspected: { type: Boolean, default: false },
    verdict: { type: String, default: 'authentic_human' },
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
  },
  blockchain: {
    priceEth: { type: String, default: null },
    isSold: { type: Boolean, default: false },
    paymentMethod: { type: String, default: null },
    ownerId: { type: String, default: null },
    ownerUsername: { type: String, default: null },
    ownerWallet: { type: String, default: null },
    txHash: { type: String, default: null },
    chainId: { type: Number, default: null },
    contractAddress: { type: String, default: null },
    purchasedAt: { type: String, default: null }
  },
  createdAt: { type: String }
}, { timestamps: true });

module.exports = mongoose.models.Artwork || mongoose.model('Artwork', ArtworkSchema);
