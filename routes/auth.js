const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const store = require('../data/store');
const { signToken, authenticateToken } = require('../middleware/auth');

const BCRYPT_ROUNDS = 10;
const USERNAME_RE = /^[a-zA-Z0-9_-]{3,32}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/auth/register
 * Body: { username, email, password, role }
 */
router.post('/register', async (req, res, next) => {
  try {
    const { username, email, password, role = 'artist' } = req.body || {};
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!cleanUsername || !cleanEmail || !password) {
      return res.status(400).json({ error: 'Укажите логин, email и пароль' });
    }

    if (!USERNAME_RE.test(cleanUsername)) {
      return res.status(400).json({
        error: 'Логин должен содержать от 3 до 32 символов (латиница, цифры, _ или -)'
      });
    }

    if (!EMAIL_RE.test(cleanEmail)) {
      return res.status(400).json({ error: 'Укажите корректный email' });
    }

    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Пароль должен содержать от 6 до 128 символов' });
    }

    const existingUser = await store.getUserById(cleanUsername);
    const existingEmail = await store.getUserByEmail(cleanEmail);

    if (existingUser || existingEmail) {
      return res.status(409).json({ error: 'Пользователь с таким логином или email уже существует' });
    }

    const safeRole = role === 'client' ? 'client' : 'artist';
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const newUser = await store.createUser({
      username: cleanUsername,
      email: cleanEmail,
      password: passwordHash,
      role: safeRole,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
      bio: safeRole === 'artist' ? 'Commission artist on ArtEX' : 'Art enthusiast and commissioner',
      location: 'Kazakhstan',
      commissionStatus: safeRole === 'artist' ? 'open' : null,
      pricing: safeRole === 'artist'
        ? { sketch: 15000, halfBody: 35000, fullIllustration: 65000, currency: 'KZT' }
        : undefined
    });

    const token = signToken(newUser);
    return res.status(201).json({
      message: 'Регистрация прошла успешно',
      token,
      user: newUser
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/login
 * Body: { identifier, password }
 */
router.post('/login', async (req, res, next) => {
  try {
    const { identifier, password } = req.body || {};
    const cleanIdentifier = typeof identifier === 'string' ? identifier.trim() : '';

    if (!cleanIdentifier || !password) {
      return res.status(400).json({ error: 'Введите логин/email и пароль' });
    }

    const authUser = await store.getUserForAuth(cleanIdentifier);
    if (!authUser || !authUser.password) {
      return res.status(401).json({ error: 'Неверный логин/email или пароль' });
    }

    const isPasswordValid = await bcrypt.compare(String(password), authUser.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Неверный логин/email или пароль' });
    }

    const { password: _removed, ...safeUser } = authUser;
    const token = signToken(safeUser);

    return res.json({
      message: 'Вход выполнен успешно',
      token,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user based on Bearer JWT.
 */
router.get('/me', authenticateToken, async (req, res) => {
  return res.json(req.user);
});

/**
 * PUT /api/auth/password
 * Body: { currentPassword, newPassword }
 */
router.put('/password', authenticateToken, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Укажите текущий и новый пароль' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ error: 'Новый пароль должен содержать от 6 до 128 символов' });
    }

    const authUser = await store.getUserForAuth(req.user.id);
    if (!authUser || !authUser.password) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const ok = await bcrypt.compare(String(currentPassword), authUser.password);
    if (!ok) {
      return res.status(401).json({ error: 'Текущий пароль указан неверно' });
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await store.updateUserPassword(req.user.id, newHash);

    return res.json({ message: 'Пароль успешно обновлён' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
