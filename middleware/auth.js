const jwt = require('jsonwebtoken');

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
 * Express middleware that requires a valid Bearer JWT in Authorization header.
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Требуется авторизация (отсутствует токен)' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Недействительный или истёкший токен авторизации' });
  }
}

module.exports = {
  signToken,
  authenticateToken
};
