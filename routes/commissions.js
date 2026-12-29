const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken } = require('../middleware/auth');

const ALLOWED_STATUSES = [
  'requested',
  'accepted',
  'payment_held',
  'in_progress',
  'delivered',
  'completed',
  'disputed',
  'cancelled'
];

/**
 * Directed Escrow State Machine:
 * transitionMap[fromStatus][toStatus] = allowed participant roles ('artist' | 'client' | 'moderator')
 */
const TRANSITION_RULES = {
  requested: {
    accepted: ['artist', 'moderator'],
    cancelled: ['client', 'artist', 'moderator']
  },
  accepted: {
    payment_held: ['client', 'moderator'],
    cancelled: ['client', 'artist', 'moderator']
  },
  payment_held: {
    in_progress: ['artist', 'moderator'],
    disputed: ['client', 'artist', 'moderator'],
    cancelled: ['moderator']
  },
  in_progress: {
    delivered: ['artist', 'moderator'],
    disputed: ['client', 'artist', 'moderator']
  },
  delivered: {
    completed: ['client', 'moderator'],
    in_progress: ['client', 'moderator'],
    disputed: ['client', 'artist', 'moderator']
  },
  disputed: {
    completed: ['moderator'],
    cancelled: ['moderator'],
    in_progress: ['moderator']
  },
  completed: {},
  cancelled: {}
};

const STATUS_LABELS = {
  accepted: 'Художник принял заказ. Следующий шаг: заказчик замораживает оплату в ArtEX Escrow.',
  payment_held: '🛡️ Оплата заморожена в ArtEX Escrow! Средства защищены, художник может приступать к работе.',
  in_progress: '🎨 Заказ переведён в статус «В работе».',
  delivered: '📤 Художник сдал работу на проверку заказчику.',
  completed: '🎉 Заказчик подтвердил приёмку! Средства переведены художнику. Сделка успешно завершена.',
  disputed: '⚠️ Открыт спор. Средства заморожены до проверки переписки и файлов модератором ArtEX.',
  cancelled: '❌ Сделка отменена.'
};

function getParticipantRoles(commission, user) {
  const roles = [];
  if (user.id === commission.artistId) roles.push('artist');
  if (user.id === commission.clientId) roles.push('client');
  if (user.role === 'moderator') roles.push('moderator');
  return roles;
}

function getAllowedNextStatuses(commission, user) {
  const fromRules = TRANSITION_RULES[commission.status] || {};
  const userRoles = getParticipantRoles(commission, user);
  return Object.entries(fromRules)
    .filter(([, allowedRoles]) => userRoles.some(r => allowedRoles.includes(r)))
    .map(([nextStatus]) => nextStatus);
}

function isSafeUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (/^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) && trimmed.length <= 3_500_000) {
    return true;
  }
  return false;
}

/**
 * GET /api/commissions
 * Authenticated users see their own commissions; moderators see all (optional ?userId=&status=)
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { userId, status } = req.query;
    const filterUserId = req.user.role === 'moderator' ? (userId || undefined) : req.user.id;
    const list = await store.getCommissions({ userId: filterUserId, status });
    res.json(list.map(c => ({
      ...c,
      allowedActions: getAllowedNextStatuses(c, req.user)
    })));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/commissions/:id
 */
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const commission = await store.getCommissionById(req.params.id);
    if (!commission) {
      return res.status(404).json({ error: 'Сделка не найдена' });
    }
    const roles = getParticipantRoles(commission, req.user);
    if (roles.length === 0) {
      return res.status(403).json({ error: 'Нет доступа к чужой сделке' });
    }
    res.json({
      ...commission,
      allowedActions: getAllowedNextStatuses(commission, req.user)
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/commissions
 * Create a new commission request as the authenticated client
 * Body: { title, description, artistId, price, deadline }
 */
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { title, description, artistId, price, deadline } = req.body || {};
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const numericPrice = Number(price);

    if (!cleanTitle || cleanTitle.length > 160) {
      return res.status(400).json({ error: 'Укажите название заказа (до 160 символов)' });
    }
    if (!artistId) {
      return res.status(400).json({ error: 'Выберите художника для заказа' });
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0 || numericPrice > 50000000) {
      return res.status(400).json({ error: 'Укажите корректный бюджет сделки больше 0 KZT' });
    }

    const artist = await store.getUserById(artistId);
    if (!artist) {
      return res.status(404).json({ error: 'Художник не найден' });
    }
    if (artist.id === req.user.id) {
      return res.status(400).json({ error: 'Нельзя оформить заказ у самого себя' });
    }

    const newComm = await store.createCommission({
      title: cleanTitle,
      description: typeof description === 'string' ? description.trim().slice(0, 1500) : '',
      artistId: artist.id,
      artistName: artist.username,
      clientId: req.user.id,
      clientName: req.user.username,
      price: Math.round(numericPrice),
      currency: 'KZT',
      deadline: typeof deadline === 'string' && deadline.trim() ? deadline.trim().slice(0, 60) : 'Договорной'
    });

    // Ensure commission-linked chat exists with both participants and post initial Validator audit log
    const chat = await store.ensureCommissionChat(newComm);
    await store.addMessage(chat.id, {
      senderId: 'system',
      senderName: 'ArtEX Validator',
      text: `🛡️ Создана новая сделка «${cleanTitle}» на сумму ${Math.round(numericPrice).toLocaleString()} KZT. Ожидаем подтверждения от художника @${artist.username}.`
    }, {
      commissionId: newComm.id,
      participants: [artist.id, req.user.id]
    });

    res.status(201).json({
      ...newComm,
      allowedActions: getAllowedNextStatuses(newComm, req.user)
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/commissions/:id/status
 * Directed Escrow State Machine with role-based participant enforcement
 */
router.patch('/:id/status', authenticateToken, async (req, res, next) => {
  try {
    const { status, note } = req.body || {};

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Некорректный статус. Допустимые значения: ${ALLOWED_STATUSES.join(', ')}`
      });
    }

    const commission = await store.getCommissionById(req.params.id);
    if (!commission) {
      return res.status(404).json({ error: 'Сделка не найдена' });
    }

    const userRoles = getParticipantRoles(commission, req.user);
    if (userRoles.length === 0) {
      return res.status(403).json({ error: 'Нет прав на изменение чужой сделки' });
    }

    const fromRules = TRANSITION_RULES[commission.status] || {};
    const requiredRoles = fromRules[status];

    if (!requiredRoles) {
      return res.status(400).json({
        error: `Переход из статуса «${commission.status}» в «${status}» запрещён правилами ArtEX Escrow`
      });
    }

    const hasRolePermission = userRoles.some(r => requiredRoles.includes(r));
    if (!hasRolePermission) {
      return res.status(403).json({
        error: `Недостаточно прав: переход «${commission.status} → ${status}» доступен только для роли: ${requiredRoles.join(', ')}`
      });
    }

    const prevStatus = commission.status;
    // Sync built-in KZT balance on escrow hold, release, or refund
    if (status === 'payment_held' && prevStatus !== 'payment_held') {
      const holdRes = await store.adjustUserBalance(commission.clientId, -commission.price);
      if (holdRes && holdRes.insufficient) {
        return res.status(400).json({
          error: `Недостаточно средств на балансе (${holdRes.balanceKzt.toLocaleString()} ₸ из ${commission.price.toLocaleString()} ₸). Пополните тестовый баланс в профиле.`
        });
      }
    } else if (status === 'completed' && prevStatus !== 'completed') {
      const payout = Math.round(commission.price * 0.95);
      await store.adjustUserBalance(commission.artistId, payout);
    } else if (status === 'cancelled' && ['payment_held', 'in_progress', 'delivered', 'disputed'].includes(prevStatus)) {
      await store.adjustUserBalance(commission.clientId, commission.price);
    }

    const updated = await store.updateCommissionStatus(commission.id, status, {
      note: typeof note === 'string' && note.trim() ? note.trim().slice(0, 300) : undefined
    });

    const chat = await store.ensureCommissionChat(updated);
    if (STATUS_LABELS[status]) {
      const actorNote = typeof note === 'string' && note.trim() ? ` (${note.trim().slice(0, 200)})` : '';
      await store.addMessage(chat.id, {
        senderId: 'system',
        senderName: 'ArtEX Validator',
        text: `${STATUS_LABELS[status]}${actorNote}`
      }, {
        commissionId: updated.id,
        participants: [updated.artistId, updated.clientId]
      });
    }

    res.json({
      ...updated,
      allowedActions: getAllowedNextStatuses(updated, req.user)
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/commissions/:id/deliver
 * Artist submits draft/final deliverable preview
 */
router.post('/:id/deliver', authenticateToken, async (req, res, next) => {
  try {
    const { previewUrl, comment } = req.body || {};

    if (!isSafeUrl(previewUrl)) {
      return res.status(400).json({ error: 'Укажите корректную ссылку на превью (http:// или https://)' });
    }

    const commission = await store.getCommissionById(req.params.id);
    if (!commission) {
      return res.status(404).json({ error: 'Сделка не найдена' });
    }

    if (req.user.id !== commission.artistId && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Сдавать результат работы может только исполнитель сделки' });
    }

    if (!['in_progress', 'delivered'].includes(commission.status)) {
      return res.status(400).json({
        error: `Сдать работу можно только в статусе «in_progress» (текущий статус: ${commission.status})`
      });
    }

    const cleanComment = typeof comment === 'string' ? comment.trim().slice(0, 1000) : '';
    const updated = await store.submitDelivery(commission.id, {
      previewUrl: previewUrl.trim(),
      comment: cleanComment
    });

    const chat = await store.ensureCommissionChat(updated);
    await store.addMessage(chat.id, {
      senderId: 'system',
      senderName: 'ArtEX Validator',
      text: `📤 Художник @${updated.artistName} сдал превью работы на проверку.${cleanComment ? ` Комментарий: «${cleanComment}»` : ''}`
    }, {
      commissionId: updated.id,
      participants: [updated.artistId, updated.clientId]
    });

    res.json({
      ...updated,
      allowedActions: getAllowedNextStatuses(updated, req.user)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
