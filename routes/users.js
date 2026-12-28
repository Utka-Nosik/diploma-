const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

function isSafeUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/assets/');
}

function redactUserForViewer(user, viewer) {
  if (!user) return null;
  const isOwnerOrMod = viewer && (viewer.id === user.id || viewer.role === 'moderator');
  if (isOwnerOrMod) return user;
  const { email: _hiddenEmail, ...publicUser } = user;
  return publicUser;
}

/**
 * GET /api/users
 * Query params: ?role=artist|client|moderator &search=query
 */
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const users = await store.getUsers({ role, search });
    res.json(users.map(u => redactUserForViewer(u, req.user)));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/users/:id
 * Returns user profile along with their artworks and commission summary
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const user = await store.getUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const artworks = await store.getArtworks({ artistId: user.id });
    const commissions = await store.getCommissions({ userId: user.id });

    res.json({
      ...redactUserForViewer(user, req.user),
      artworks,
      recentCommissionsCount: commissions.length
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/users/:id
 * Update user profile (requires authentication and ownership or moderator role)
 */
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const target = await store.getUserById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    if (req.user.id !== target.id && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Нет прав на редактирование чужого профиля' });
    }

    const body = req.body || {};
    const updates = {};

    if (body.bio !== undefined) {
      if (typeof body.bio !== 'string' || body.bio.trim().length > 500) {
        return res.status(400).json({ error: 'Описание профиля должно быть строкой до 500 символов' });
      }
      updates.bio = body.bio.trim();
    }

    if (body.location !== undefined) {
      if (typeof body.location !== 'string' || body.location.trim().length > 120) {
        return res.status(400).json({ error: 'Город/локация должны быть строкой до 120 символов' });
      }
      updates.location = body.location.trim();
    }

    if (body.avatar !== undefined) {
      if (!isSafeUrl(body.avatar)) {
        return res.status(400).json({ error: 'Аватар должен быть корректной ссылкой http(s):// или /assets/...' });
      }
      updates.avatar = body.avatar.trim();
    }

    if (body.commissionStatus !== undefined) {
      const allowedStatus = ['open', 'busy', 'closed', null];
      if (!allowedStatus.includes(body.commissionStatus)) {
        return res.status(400).json({ error: 'Недопустимый статус заказов (open, busy, closed)' });
      }
      updates.commissionStatus = body.commissionStatus;
    }

    if (body.pricing !== undefined) {
      if (typeof body.pricing !== 'object' || body.pricing === null) {
        return res.status(400).json({ error: 'Некорректный формат прайс-листа' });
      }
      const nextPricing = { ...(target.pricing || {}), currency: 'KZT' };
      for (const tier of ['sketch', 'halfBody', 'fullIllustration']) {
        if (body.pricing[tier] !== undefined) {
          const val = Number(body.pricing[tier]);
          if (!Number.isFinite(val) || val < 0 || val > 50000000) {
            return res.status(400).json({ error: `Некорректная цена для тарифа ${tier}` });
          }
          nextPricing[tier] = Math.round(val);
        }
      }
      updates.pricing = nextPricing;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Не переданы поля для обновления' });
    }

    const updated = await store.updateUser(target.id, updates);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
