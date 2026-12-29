const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

function isSafeUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (/^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) && trimmed.length <= 2_000_000) {
    return true;
  }
  return false;
}

function redactUserForViewer(user, viewer) {
  if (!user) return null;
  const isOwnerOrMod = viewer && (viewer.id === user.id || viewer.role === 'moderator');
  if (isOwnerOrMod) return user;
  const { email: _hiddenEmail, balanceKzt: _hiddenBalance, ...publicUser } = user;
  return publicUser;
}

/**
 * POST /api/users/me/topup
 * Adds test KZT balance (default +100,000 KZT) for usability testing without real payments.
 */
router.post('/me/topup', authenticateToken, async (req, res, next) => {
  try {
    const rawAmount = req.body && req.body.amount !== undefined ? Number(req.body.amount) : 100000;
    const amount = Number.isFinite(rawAmount) ? Math.round(rawAmount) : 100000;
    if (amount < 1000 || amount > 1000000) {
      return res.status(400).json({ error: 'Сумма тестового пополнения должна быть от 1 000 до 1 000 000 ₸' });
    }
    const updated = await store.adjustUserBalance(req.user.id, amount);
    res.json({
      message: `Тестовый баланс пополнен на ${amount.toLocaleString()} ₸`,
      balanceKzt: updated.balanceKzt,
      user: updated
    });
  } catch (err) {
    next(err);
  }
});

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
    const ownedArtworks = await store.getOwnedArtworks(user.id);
    const commissions = await store.getCommissions({ userId: user.id });

    const sanitizeArt = (art) => {
      const unlocked = Boolean(
        req.user && (
          req.user.role === 'moderator' ||
          req.user.id === art.artistId ||
          (art.blockchain && art.blockchain.isSold && art.blockchain.ownerId === req.user.id)
        )
      );
      const { likedBy: _l, originalImageUrl, ...rest } = art;
      return {
        ...rest,
        hasOriginalUnlocked: unlocked,
        originalImageUrl: unlocked ? (originalImageUrl || rest.imageUrl) : null
      };
    };

    res.json({
      ...redactUserForViewer(user, req.user),
      artworks: artworks.map(sanitizeArt),
      ownedArtworks: ownedArtworks.map(sanitizeArt),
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
