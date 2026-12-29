const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken } = require('../middleware/auth');
const { verifyCommissionDelivery } = require('../services/aiVerification');
const {
  issueAuthorshipCertificate,
  transferCertificateOwnership,
  buildForensicBuyerTag
} = require('../services/artProtection');

const ALLOWED_STATUSES = [
  'requested',
  'accepted',
  'payment_held',
  'in_progress',
  'revision_requested',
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
  revision_requested: {
    delivered: ['artist', 'moderator'],
    disputed: ['client', 'artist', 'moderator']
  },
  delivered: {
    completed: ['client', 'moderator'],
    revision_requested: ['client', 'moderator'],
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
  accepted: 'Художник принял заказ. Следующий шаг: клиент переводит оплату на эскроу-счёт ArtEX.',
  payment_held: '🛡️ Оплата заморожена на эскроу-счёте ArtEX! Деньги в безопасности, художник может начинать работу.',
  in_progress: '🎨 Художник приступил к рисованию заказа.',
  revision_requested: '✏️ Клиент запросил правки. Художник дорабатывает заказ.',
  delivered: '📤 Художник загрузил работу на проверку.',
  completed: '🎉 Работа принята! Деньги переведены художнику, а чистый оригинал без водяного знака открыт клиенту.',
  disputed: '⚖️ Подана апелляция. Средства заморожены до ручной проверки разработчиками ArtEX.',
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

function canDownloadDeliveryOriginal(commission, user) {
  if (!commission || !commission.delivery || !user) return false;
  if (user.role === 'moderator') return true;
  if (user.id === commission.artistId) return true;
  if (user.id === commission.clientId && commission.status === 'completed') return true;
  return false;
}

function formatCommission(commission, user) {
  const clone = {
    ...commission,
    allowedActions: getAllowedNextStatuses(commission, user)
  };
  if (clone.delivery) {
    const unlocked = canDownloadDeliveryOriginal(clone, user);
    const { originalUrl, ...safeDelivery } = clone.delivery;
    clone.delivery = {
      ...safeDelivery,
      hasUnlockedOriginal: unlocked,
      originalUrl: unlocked ? (originalUrl || safeDelivery.previewUrl) : null
    };
  }
  return clone;
}

function isSafeUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (/^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) && trimmed.length <= 4_500_000) {
    return true;
  }
  return false;
}

/**
 * GET /api/commissions
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { userId, status } = req.query;
    const filterUserId = req.user.role === 'moderator' ? (userId || undefined) : req.user.id;
    const list = await store.getCommissions({ userId: filterUserId, status });
    res.json(list.map(c => formatCommission(c, req.user)));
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
    res.json(formatCommission(commission, req.user));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/commissions/:id/download
 * Unlocks clean unwatermarked original ONLY after client approves & completes the deal
 * (or for the artist / ArtEX developer moderator).
 */
router.get('/:id/download', authenticateToken, async (req, res, next) => {
  try {
    const commission = await store.getCommissionById(req.params.id);
    if (!commission) {
      return res.status(404).json({ error: 'Сделка не найдена' });
    }
    if (!commission.delivery || (!commission.delivery.originalUrl && !commission.delivery.previewUrl)) {
      return res.status(404).json({ error: 'Художник ещё не загрузил готовую работу' });
    }
    if (!canDownloadDeliveryOriginal(commission, req.user)) {
      return res.status(403).json({
        error: 'Чистый оригинал без водяного знака откроется сразу после одобрения работы и выплаты художнику.'
      });
    }
    const cert = commission.delivery.protection || null;
    const forensicWatermark = buildForensicBuyerTag({
      assetId: commission.id,
      certificateId: cert && cert.certificateId,
      buyerId: req.user.id,
      buyerUsername: req.user.username
    });
    res.json({
      commissionId: commission.id,
      title: commission.title,
      originalUrl: commission.delivery.originalUrl || commission.delivery.previewUrl,
      certificate: cert,
      forensicWatermark
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/commissions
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

    const chat = await store.ensureCommissionChat(newComm);
    await store.addMessage(chat.id, {
      senderId: 'system',
      senderName: 'ArtEX Validator',
      text: `🛡️ Создан заказ «${cleanTitle}» на сумму ${Math.round(numericPrice).toLocaleString()} ₸. Ожидаем подтверждения от художника @${artist.username}.`
    }, {
      commissionId: newComm.id,
      participants: [artist.id, req.user.id]
    });

    res.status(201).json(formatCommission(newComm, req.user));
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/commissions/:id/status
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
    } else if (status === 'cancelled' && ['payment_held', 'in_progress', 'revision_requested', 'delivered', 'disputed'].includes(prevStatus)) {
      await store.adjustUserBalance(commission.clientId, commission.price);
    }

    const updated = await store.updateCommissionStatus(commission.id, status, {
      note: typeof note === 'string' && note.trim() ? note.trim().slice(0, 300) : undefined
    });

    // Transfer delivery Digital Authorship Certificate to the client upon completion
    if (status === 'completed' && updated && updated.delivery && updated.delivery.protection) {
      const transferredCert = transferCertificateOwnership(updated.delivery.protection, {
        buyerId: updated.clientId,
        buyerName: updated.clientName,
        priceKzt: updated.price,
        reason: `Заказ «${updated.title}» принят клиентом @${updated.clientName}. Права на оригинал переданы.`
      });
      await store.updateCommissionDeliveryProtection(updated.id, transferredCert);
      updated.delivery.protection = transferredCert;
    }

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

    res.json(formatCommission(updated, req.user));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/commissions/:id/deliver
 * Artist submits watermarked preview + locked clean original.
 * Automatically runs ArtEX AI Guard (Anti-AI detector + Portfolio Style Matcher).
 */
router.post('/:id/deliver', authenticateToken, async (req, res, next) => {
  try {
    const {
      previewUrl,
      originalUrl,
      comment,
      rawMetadata,
      fileName,
      styleFingerprint,
      perceptualHash,
      antiAiCloakApplied
    } = req.body || {};

    if (!isSafeUrl(previewUrl)) {
      return res.status(400).json({ error: 'Загрузите файл работы или укажите корректную ссылку (http:// или https://)' });
    }

    const cleanOriginalUrl = originalUrl && isSafeUrl(originalUrl)
      ? originalUrl.trim()
      : previewUrl.trim();

    const commission = await store.getCommissionById(req.params.id);
    if (!commission) {
      return res.status(404).json({ error: 'Сделка не найдена' });
    }

    if (req.user.id !== commission.artistId && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Сдавать результат работы может только исполнитель сделки' });
    }

    if (!['in_progress', 'revision_requested', 'delivered'].includes(commission.status)) {
      return res.status(400).json({
        error: `Сдать работу можно только в статусе «В работе» или «Правки» (текущий статус: ${commission.status})`
      });
    }

    // Load artist's portfolio for AI Style Consistency comparison
    const artistPortfolio = await store.getArtworks({ artistId: commission.artistId });
    const aiCheck = await verifyCommissionDelivery({
      imageUrl: cleanOriginalUrl,
      rawMetadata,
      fileName,
      comment,
      commission,
      styleFingerprint,
      artistPortfolio
    });

    const { styleFingerprint: _fp, ...aiReport } = aiCheck;
    const cleanComment = typeof comment === 'string' ? comment.trim().slice(0, 1000) : '';

    const deliveryCert = issueAuthorshipCertificate({
      artworkId: commission.id,
      title: commission.title,
      authorId: commission.artistId,
      authorName: commission.artistName,
      originalImageUrl: cleanOriginalUrl,
      perceptualHash,
      antiAiCloakApplied: Boolean(antiAiCloakApplied)
    });

    const updated = await store.submitDelivery(commission.id, {
      previewUrl: previewUrl.trim(),
      originalUrl: cleanOriginalUrl,
      comment: cleanComment,
      aiVerification: aiReport,
      protection: deliveryCert
    });

    const chat = await store.ensureCommissionChat(updated);
    const aiVerdictText = aiReport.verdict === 'verified_authentic'
      ? `✅ Проверка авторства пройдена: оригинальная работа (${aiReport.aiAuthenticityScore}%), совпадение со стилем портфолио: ${aiReport.portfolioStyleMatchScore}%.`
      : aiReport.verdict === 'style_mismatch'
        ? `⚠️ Автопроверка: стиль отличается от портфолио (${aiReport.portfolioStyleMatchScore}%). Художник может подать апелляцию команде ArtEX, если выполнил работу строго по ТЗ.`
        : `⚠️ Автопроверка: файл не прошёл проверку подлинности (${aiReport.aiAuthenticityScore}%). Требуется замена файла или апелляция с этапами работы.`;

    await store.addMessage(chat.id, {
      senderId: 'system',
      senderName: 'ArtEX Validator',
      text: `📤 Художник @${updated.artistName} загрузил защищённую версию #${updated.delivery.version}.${cleanComment ? ` Комментарий: «${cleanComment}»` : ''}\n${aiVerdictText}`
    }, {
      commissionId: updated.id,
      participants: [updated.artistId, updated.clientId]
    });

    res.json(formatCommission(updated, req.user));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/commissions/:id/revision
 * Client specifies what needs to be adjusted/fixed before approval.
 */
router.post('/:id/revision', authenticateToken, async (req, res, next) => {
  try {
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    if (comment.length < 3 || comment.length > 1000) {
      return res.status(400).json({ error: 'Опишите конкретно, что нужно исправить (от 3 до 1000 символов)' });
    }

    const commission = await store.getCommissionById(req.params.id);
    if (!commission) {
      return res.status(404).json({ error: 'Сделка не найдена' });
    }
    if (req.user.id !== commission.clientId && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Запрашивать правки может только заказчик' });
    }
    if (commission.status !== 'delivered') {
      return res.status(400).json({ error: 'Правки можно запросить только после сдачи работы художником' });
    }

    const updated = await store.requestCommissionRevision(commission.id, {
      requestedBy: req.user.username,
      comment
    });

    const chat = await store.ensureCommissionChat(updated);
    await store.addMessage(chat.id, {
      senderId: 'system',
      senderName: 'ArtEX Validator',
      text: `✏️ Заказчик @${req.user.username} запросил правки: «${comment}». Художник может загрузить исправленную версию.`
    }, {
      commissionId: updated.id,
      participants: [updated.artistId, updated.clientId]
    });

    res.json(formatCommission(updated, req.user));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/commissions/:id/appeal
 * Both Client AND Artist can submit an appeal to ArtEX Developers / Moderators:
 * - Client appeals if they believe the artwork doesn't match the agreed brief (even when AI verified artist style).
 * - Artist appeals if AI flagged a style mismatch or AI suspicion, yet the artist completed the brief honestly.
 */
router.post('/:id/appeal', authenticateToken, async (req, res, next) => {
  try {
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    const proofNote = typeof req.body?.proofNote === 'string' ? req.body.proofNote.trim().slice(0, 1000) : '';

    if (reason.length < 5 || reason.length > 1200) {
      return res.status(400).json({ error: 'Опишите причину апелляции (от 5 до 1200 символов)' });
    }

    const commission = await store.getCommissionById(req.params.id);
    if (!commission) {
      return res.status(404).json({ error: 'Сделка не найдена' });
    }

    const isClient = req.user.id === commission.clientId;
    const isArtist = req.user.id === commission.artistId;
    if (!isClient && !isArtist) {
      return res.status(403).json({ error: 'Подать апелляцию может только заказчик или художник сделки' });
    }

    if (!['payment_held', 'in_progress', 'revision_requested', 'delivered'].includes(commission.status)) {
      return res.status(400).json({ error: 'Апелляцию можно подать только по активной оплаченной сделке' });
    }

    const filedByRole = isArtist ? 'artist' : 'client';
    const updated = await store.openCommissionAppeal(commission.id, {
      filedByRole,
      filedById: req.user.id,
      filedByName: req.user.username,
      reason,
      proofNote
    });

    const chat = await store.ensureCommissionChat(updated);
    const roleLabel = filedByRole === 'artist' ? 'Художник' : 'Заказчик';
    await store.addMessage(chat.id, {
      senderId: 'system',
      senderName: 'ArtEX Arbitration',
      text: `⚖️ ${roleLabel} @${req.user.username} подал апелляцию на ручную проверку разработчикам ArtEX.\nПричина: «${reason}»${proofNote ? `\nДоказательства / WIP: «${proofNote}»` : ''}\nСредства заморожены до вынесения вердикта команды ArtEX.`
    }, {
      commissionId: updated.id,
      participants: [updated.artistId, updated.clientId]
    });

    res.json(formatCommission(updated, req.user));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/commissions/:id/appeal/resolve
 * ArtEX Developer / Moderator reviews brief, portfolio, AI check, chat & proofs,
 * and issues binding verdict:
 * - 'favor_artist' -> releases 95% escrow payout to artist & unlocks clean original for client
 * - 'favor_client' -> refunds 100% escrow deposit to client & keeps original locked
 */
router.post('/:id/appeal/resolve', authenticateToken, async (req, res, next) => {
  try {
    if (req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Решать апелляции могут только разработчики / модераторы ArtEX' });
    }

    const { decision, resolutionNote } = req.body || {};
    if (!['favor_artist', 'favor_client'].includes(decision)) {
      return res.status(400).json({ error: 'Укажите решение: favor_artist или favor_client' });
    }
    const cleanNote = typeof resolutionNote === 'string' && resolutionNote.trim()
      ? resolutionNote.trim().slice(0, 1000)
      : (decision === 'favor_artist'
        ? 'Работа выполнена в соответствии с ТЗ и стилем художника.'
        : 'Работа не соответствует исходному ТЗ заказчика.');

    const commission = await store.getCommissionById(req.params.id);
    if (!commission) {
      return res.status(404).json({ error: 'Сделка не найдена' });
    }
    if (commission.status !== 'disputed') {
      return res.status(400).json({ error: 'Эта сделка не находится на рассмотрении апелляции' });
    }

    if (decision === 'favor_artist') {
      const payout = Math.round(commission.price * 0.95);
      await store.adjustUserBalance(commission.artistId, payout);
    } else {
      await store.adjustUserBalance(commission.clientId, commission.price);
    }

    const updated = await store.resolveCommissionAppeal(commission.id, {
      decision,
      resolvedBy: req.user.username,
      resolutionNote: cleanNote
    });

    if (decision === 'favor_artist' && updated && updated.delivery && updated.delivery.protection) {
      const transferredCert = transferCertificateOwnership(updated.delivery.protection, {
        buyerId: updated.clientId,
        buyerName: updated.clientName,
        priceKzt: updated.price,
        reason: `Заказ «${updated.title}» завершён по вердикту арбитража ArtEX. Права на оригинал переданы @${updated.clientName}.`
      });
      await store.updateCommissionDeliveryProtection(updated.id, transferredCert);
      updated.delivery.protection = transferredCert;
    }

    const chat = await store.ensureCommissionChat(updated);
    const verdictMsg = decision === 'favor_artist'
      ? `⚖️ Вердикт разработчиков ArtEX (@${req.user.username}): В ПОЛЬЗУ ХУДОЖНИКА. Оплата переведена @${updated.artistName}, чистый оригинал открыт клиенту. Комментарий: «${cleanNote}»`
      : `⚖️ Вердикт разработчиков ArtEX (@${req.user.username}): В ПОЛЬЗУ КЛИЕНТА. 100% оплаты (${updated.price.toLocaleString()} ₸) возвращено @${updated.clientName}. Комментарий: «${cleanNote}»`;

    await store.addMessage(chat.id, {
      senderId: 'system',
      senderName: 'ArtEX Arbitration',
      text: verdictMsg
    }, {
      commissionId: updated.id,
      participants: [updated.artistId, updated.clientId]
    });

    res.json(formatCommission(updated, req.user));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
