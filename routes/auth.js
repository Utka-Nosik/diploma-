const express = require('express');
const router = express.Router();
const store = require('../data/store');

/**
 * POST /api/auth/register
 * Body: { username, email, password, role }
 */
router.post('/register', async (req, res, next) => {
  try {
    const { username, email, password, role = 'artist' } = req.body;

    if (!username || !email) {
      return res.status(400).json({ error: "Username and email are required" });
    }

    const existingUser = await store.getUserById(username);
    const existingEmail = await store.getUserByEmail(email);

    if (existingUser || existingEmail) {
      return res.status(409).json({ error: "User with this username or email already exists" });
    }

    const newUser = await store.createUser({
      username,
      email,
      password: password || undefined,
      role,
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80",
      bio: role === 'artist' ? "Commission artist on ArtEX" : "Art enthusiast and commissioner",
      location: "Kazakhstan",
      commissionStatus: role === 'artist' ? "open" : undefined
    });

    const token = `artex_token_${newUser.id}_${Date.now()}`;
    return res.status(201).json({
      message: "Registration successful",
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
    const { identifier } = req.body; // username or email

    if (!identifier) {
      return res.status(400).json({ error: "Username or email is required" });
    }

    const user = (await store.getUserById(identifier)) || (await store.getUserByEmail(identifier));
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const token = `artex_token_${user.id}_${Date.now()}`;
    return res.json({
      message: "Login successful",
      token,
      user
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * Helper to get default current session user for frontend testing
 */
router.get('/me', async (req, res, next) => {
  try {
    const user = await store.getUserById('u_mikudasu');
    return res.json(user);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
