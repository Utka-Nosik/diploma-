const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken } = require('../middleware/auth');

async function resolveAuthorizedChat(chatId, user) {
  let chat = await store.getChatById(chatId);
  const maybeCommissionId = chatId.startsWith('chat_') ? chatId.slice(5) : (chat && chat.commissionId);
  const commission = maybeCommissionId ? await store.getCommissionById(maybeCommissionId) : null;

  if (!chat && commission) {
    chat = await store.ensureCommissionChat(commission);
  }
  if (!chat) {
    return { status: 404, error: 'Чат не найден' };
  }

  const isParticipant =
    user.role === 'moderator' ||
    (Array.isArray(chat.participants) && chat.participants.includes(user.id)) ||
    (commission && (commission.artistId === user.id || commission.clientId === user.id));

  if (!isParticipant) {
    return { status: 403, error: 'Нет доступа к чужому чату' };
  }

  return { status: 200, chat, commission };
}

/**
 * GET /api/chats
 * Returns chat threads for the authenticated user (or all for moderator)
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.role === 'moderator' ? (req.query.userId || null) : req.user.id;
    const chats = await store.getChatsForUser(userId);
    res.json(chats);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/chats/:id
 */
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const result = await resolveAuthorizedChat(req.params.id, req.user);
    if (result.status !== 200) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json(result.chat);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/chats/:id/messages
 * Body: { text } — senderId & senderName are derived strictly from the verified JWT user
 */
router.post('/:id/messages', authenticateToken, async (req, res, next) => {
  try {
    const { text } = req.body || {};
    const cleanText = typeof text === 'string' ? text.trim() : '';

    if (!cleanText || cleanText.length > 2000) {
      return res.status(400).json({ error: 'Сообщение не может быть пустым (максимум 2000 символов)' });
    }

    const result = await resolveAuthorizedChat(req.params.id, req.user);
    if (result.status !== 200) {
      return res.status(result.status).json({ error: result.error });
    }

    const newMsg = await store.addMessage(result.chat.id, {
      senderId: req.user.id,
      senderName: req.user.username,
      text: cleanText
    }, {
      commissionId: result.commission ? result.commission.id : result.chat.commissionId,
      participants: result.commission ? [result.commission.artistId, result.commission.clientId] : result.chat.participants
    });

    res.status(201).json(newMsg);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
