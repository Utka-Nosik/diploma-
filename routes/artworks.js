const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

function isSafeImageUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/assets/');
}

function formatArtwork(art, viewer) {
  const likedBy = Array.isArray(art.likedBy) ? art.likedBy : [];
  const { likedBy: _hidden, ...rest } = art;
  return {
    ...rest,
    liked: Boolean(viewer && likedBy.includes(viewer.id))
  };
}

/**
 * GET /api/artworks
 * Query params: ?artistId=...&category=...&tag=...&search=...
 */
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { artistId, category, tag, search } = req.query;
    const list = await store.getArtworks({ artistId, category, tag, search });
    res.json(list.map(a => formatArtwork(a, req.user)));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/artworks/:id
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const artwork = await store.getArtworkById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }
    res.json(formatArtwork(artwork, req.user));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks
 * Upload new artwork to authenticated user's portfolio
 */
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { title, description, category, tags, imageUrl, price } = req.body || {};
    const cleanTitle = typeof title === 'string' ? title.trim() : '';

    if (!cleanTitle || cleanTitle.length > 140) {
      return res.status(400).json({ error: 'Укажите название работы (до 140 символов)' });
    }

    if (!isSafeImageUrl(imageUrl)) {
      return res.status(400).json({ error: 'Укажите корректную ссылку на изображение (http:// или https://)' });
    }

    const numericPrice = price !== undefined && price !== '' ? Number(price) : 0;
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > 50000000) {
      return res.status(400).json({ error: 'Цена должна быть неотрицательным числом' });
    }

    const parsedTags = Array.isArray(tags)
      ? tags.map(t => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 10)
      : (typeof tags === 'string'
        ? tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean).slice(0, 10)
        : []);

    const newArtwork = await store.createArtwork({
      artistId: req.user.id,
      artistName: req.user.username,
      title: cleanTitle,
      description: typeof description === 'string' ? description.trim().slice(0, 1000) : '',
      category: typeof category === 'string' && category.trim() ? category.trim().slice(0, 60) : 'Digital Illustration',
      tags: parsedTags,
      imageUrl: imageUrl.trim(),
      price: Math.round(numericPrice),
      currency: 'KZT'
    });

    res.status(201).json(formatArtwork(newArtwork, req.user));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/artworks/:id
 * Delete artwork (owner or moderator only)
 */
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const artwork = await store.getArtworkById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }

    if (artwork.artistId !== req.user.id && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Вы можете удалять только свои работы' });
    }

    await store.deleteArtwork(artwork.id);
    res.json({ message: 'Работа удалена', id: artwork.id });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks/:id/like
 * Toggle like for the authenticated user
 */
router.post('/:id/like', authenticateToken, async (req, res, next) => {
  try {
    const result = await store.toggleLikeArtwork(req.params.id, req.user.id);
    if (!result) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
