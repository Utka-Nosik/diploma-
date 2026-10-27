const express = require('express');
const router = express.Router();
const store = require('../data/store');

/**
 * GET /api/artworks
 * Query params: ?artistId=...&category=...&tag=...&search=...
 */
router.get('/', async (req, res, next) => {
  try {
    const { artistId, category, tag, search } = req.query;
    const list = await store.getArtworks({ artistId, category, tag, search });
    res.json(list);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/artworks/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const artwork = await store.getArtworkById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ error: "Artwork not found" });
    }
    res.json(artwork);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks
 * Upload new artwork to portfolio
 */
router.post('/', async (req, res, next) => {
  try {
    const { title, description, category, tags, imageUrl, price, artistId } = req.body;

    if (!title || !imageUrl) {
      return res.status(400).json({ error: "Title and imageUrl are required" });
    }

    const artist = await store.getUserById(artistId || 'u_mikudasu');
    const newArtwork = await store.createArtwork({
      artistId: artist ? artist.id : 'u_mikudasu',
      artistName: artist ? artist.username : 'Mikudasu',
      title,
      description: description || "",
      category: category || "Illustration",
      tags: Array.isArray(tags) ? tags : (tags ? tags.split(',').map(t => t.trim().toLowerCase()) : []),
      imageUrl,
      price: Number(price) || 0,
      currency: "KZT"
    });

    res.status(201).json(newArtwork);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks/:id/like
 */
router.post('/:id/like', async (req, res, next) => {
  try {
    const updated = await store.likeArtwork(req.params.id);
    if (!updated) {
      return res.status(404).json({ error: "Artwork not found" });
    }
    res.json({ id: updated.id, likesCount: updated.likesCount });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
