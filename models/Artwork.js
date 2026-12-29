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
  price: { type: Number, default: 0 },
  currency: { type: String, default: 'KZT' },
  likesCount: { type: Number, default: 0 },
  likedBy: [{ type: String }],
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
