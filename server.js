require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { connectDB, isDbConnected } = require('./config/db');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const artworksRoutes = require('./routes/artworks');
const commissionsRoutes = require('./routes/commissions');
const chatsRoutes = require('./routes/chats');
const web3Routes = require('./routes/web3');
const feedbackRoutes = require('./routes/feedback');
const store = require('./data/store');

const app = express();
const PORT = process.env.PORT || 3000;

// Basic security headers & middleware
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logger for clear terminal visibility
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Serve static frontend files + local ethers v6 browser bundle (zero CDN dependency)
app.get('/vendor/ethers.umd.min.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'node_modules', 'ethers', 'dist', 'ethers.umd.min.js'));
});
app.use(express.static(path.join(__dirname, 'frontend')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'ArtEX Platform Backend',
    version: '2.2.3',
    database: isDbConnected() ? 'MongoDB Atlas (Connected)' : 'Local File Store (db.json)',
    timestamp: new Date().toISOString()
  });
});

// Legacy backward-compatible route for current frontend prototype (redacts password & email)
app.get('/api/user/:id', async (req, res, next) => {
  try {
    const user = await store.getUserById(req.params.id);
    if (user) {
      const { email: _hidden, ...publicUser } = user;
      res.json(publicUser);
    } else {
      res.status(404).json({ error: 'Пользователь не найден' });
    }
  } catch (err) {
    next(err);
  }
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'pages', 'login.html'));
});

// Modular API Routers
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/artworks', artworksRoutes);
app.use('/api/commissions', commissionsRoutes);
app.use('/api/chats', chatsRoutes);
app.use('/api/web3', web3Routes);
app.use('/api/feedback', feedbackRoutes);

// Fallback 404 for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: `Endpoint ${req.method} ${req.originalUrl} not found` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Некорректный формат JSON в теле запроса' });
  }
  if (err && err.name === 'ValidationError') {
    return res.status(400).json({ error: 'Ошибка валидации данных', message: err.message });
  }
  if (err && err.code === 11000) {
    return res.status(409).json({ error: 'Запись с такими уникальными данными уже существует' });
  }
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

// Start server
if (require.main === module) {
  (async () => {
    await connectDB();

    app.listen(PORT, () => {
      const baseUrl = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;
      console.log(`===============================================`);
      console.log(`🚀 ArtEX Backend Server is running!`);
      console.log(`📡 URL: ${baseUrl}`);
      console.log(`🎨 Frontend served at: ${baseUrl}/index.html`);
      console.log(`🔍 Health check: ${baseUrl}/api/health`);
      console.log(`💾 Database Mode: ${isDbConnected() ? 'MongoDB Atlas (Cloud)' : 'Local fallback (data/db.json)'}`);
      console.log(`👥 Users API: ${baseUrl}/api/users`);
      console.log(`🖼️ Artworks API: ${baseUrl}/api/artworks`);
      console.log(`🛡️ Commissions API: ${baseUrl}/api/commissions`);
      console.log(`💬 Chats API: ${baseUrl}/api/chats`);
      console.log(`===============================================`);
    });
  })();
}

module.exports = app;
