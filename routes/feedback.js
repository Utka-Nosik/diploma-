const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { optionalAuth } = require('../middleware/auth');

const ALLOWED_CATEGORIES = ['bug', 'ux', 'idea'];

/**
 * POST /api/feedback
 * Public or authenticated testers can submit usability notes / bugs directly from the site.
 * Body: { category, message, page }
 */
router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const { category = 'ux', message, page = '/' } = req.body || {};
    const cleanMsg = typeof message === 'string' ? message.trim() : '';

    if (!cleanMsg || cleanMsg.length < 3 || cleanMsg.length > 2000) {
      return res.status(400).json({ error: 'Опишите проблему или идею (от 3 до 2000 символов)' });
    }

    const safeCategory = ALLOWED_CATEGORIES.includes(category) ? category : 'ux';
    const item = await store.createFeedback({
      userId: req.user ? req.user.id : null,
      username: req.user ? req.user.username : 'Гость',
      category: safeCategory,
      page: typeof page === 'string' ? page.slice(0, 200) : '/',
      message: cleanMsg
    });

    res.status(201).json({ message: 'Спасибо! Отзыв сохранён.', feedback: item });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/feedback
 * Lists collected tester feedback (newest first) so the team can review usability findings.
 */
router.get('/', async (req, res, next) => {
  try {
    const list = await store.getFeedbackList();
    res.json(list);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
