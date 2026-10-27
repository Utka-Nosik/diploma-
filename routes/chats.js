const express = require('express');
const router = express.Router();
const store = require('../data/store');

/**
 * GET /api/chats
 * Query: ?userId=...
 */
router.get('/', async (req, res, next) => {
  try {
    const userId = req.query.userId || 'u_mikudasu';
    const chats = await store.getChatsForUser(userId);
    res.json(chats);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/chats/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const chat = await store.getChatById(req.params.id);
    if (!chat) {
      return res.status(404).json({ error: "Chat thread not found" });
    }
    res.json(chat);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/chats/:id/messages
 * Body: { senderId, senderName, text }
 */
router.post('/:id/messages', async (req, res, next) => {
  try {
    const { senderId, senderName, text } = req.body;

    if (!text || !senderId) {
      return res.status(400).json({ error: "text and senderId are required" });
    }

    const newMsg = await store.addMessage(req.params.id, {
      senderId,
      senderName: senderName || "User",
      text
    });

    res.status(201).json(newMsg);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
