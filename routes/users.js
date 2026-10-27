const express = require('express');
const router = express.Router();
const store = require('../data/store');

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
 * Update user profile
 */
router.put('/:id', async (req, res, next) => {
  try {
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
