const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken } = require('../middleware/auth');

/**
 * GET /api/users
 * Query params: ?role=artist|client &search=query
 */
router.get('/', async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const users = await store.getUsers({ role, search });
    res.json(users);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/users/:id
 * Returns user profile along with their artworks and commission summary
 */
router.get('/:id', async (req, res, next) => {
  try {
    const user = await store.getUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const artworks = await store.getArtworks({ artistId: user.id });
    const commissions = await store.getCommissions({ userId: user.id });

    res.json({
      ...user,
      artworks,
      recentCommissionsCount: commissions.length
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/users/:id
 * Update user profile (requires authentication and ownership)
 */
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    if (req.user.id !== req.params.id && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Нет прав на редактирование чужого профиля' });
    }

    const allowed = ['bio', 'location', 'avatar', 'commissionStatus', 'pricing'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const updated = await store.updateUser(req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
