const jwt = require('jsonwebtoken');
const store = require('../data/store');

let warnedMissingSecret = false;

function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim()) {
    return process.env.JWT_SECRET.trim();
  }
  if (!warnedMissingSecret) {
    console.warn('⚠️ [Auth] JWT_SECRET не задан в .env — используется временный dev-ключ.');
    warnedMissingSecret = true;
  }
  return 'artex_dev_fallback_secret_change_in_prod';
}

/**
 * Create a signed JWT for an authenticated user.
 */
function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

/**
 * Express middleware that requires a valid Bearer JWT and resolves the active user from store.
 */
async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Требуется авторизация (войдите в аккаунт)' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const user = await store.getUserById(payload.id);
    if (!user) {
      return res.status(401).json({ error: 'Аккаунт не найден. Войдите снова.' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Недействительный или истёкший токен авторизации' });
  }
}

/**
 * Optional auth: attaches req.user when a valid Bearer token is provided, otherwise continues as guest.
 */
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    req.user = null;
    return next();
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const user = await store.getUserById(payload.id);
    req.user = user || null;
  } catch {
    req.user = null;
  }
  return next();
}

/**
 * Role guard helper.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Недостаточно прав для этого действия' });
    }
    return next();
  };
}

module.exports = {
  signToken,
  authenticateToken,
  optionalAuth,
  requireRole
};
