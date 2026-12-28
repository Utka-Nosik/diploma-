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
  createdAt: { type: String }
}, { timestamps: true });

module.exports = mongoose.models.Artwork || mongoose.model('Artwork', ArtworkSchema);
