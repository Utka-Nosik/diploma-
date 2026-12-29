const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

let isConnected = false;

// Bcrypt hash (cost 10) for default demo password "demo1234"
const DEMO_PASSWORD_HASH = '$2b$10$tGPMqYPc0fqb1gJv.2SR3e/gdsvBc1vxQZTEquunV2iM3asgKKfB.';

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri || !uri.trim()) {
    console.log('ℹ️ [MongoDB] MONGODB_URI не указан в .env файле. Используется локальный режим (data/db.json).');
    return false;
  }

  try {
    console.log('⏳ [MongoDB] Подключение к MongoDB Atlas...');
    await mongoose.connect(uri);
    isConnected = true;
    console.log('✅ [MongoDB] Успешно подключено к облачной базе данных MongoDB Atlas!');

    await seedInitialDataIfEmpty();
    await ensureDemoAccountPasswords();
    return true;
  } catch (error) {
    console.error('❌ [MongoDB] Ошибка подключения к MongoDB Atlas:', error.message);
    console.log('⚠️ [MongoDB] Работа продолжается с локальным хранилищем data/db.json.');
    isConnected = false;
    return false;
  }
}

async function seedInitialDataIfEmpty() {
  const User = require('../models/User');
  const Artwork = require('../models/Artwork');
  const Commission = require('../models/Commission');
  const Chat = require('../models/Chat');

  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('🌱 [MongoDB] База данных пуста. Загружаем начальные данные из data/db.json...');
      const dbPath = path.join(__dirname, '..', 'data', 'db.json');
      let initialData = null;

      if (fs.existsSync(dbPath)) {
        try {
          initialData = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
        } catch (e) {
          console.warn('[MongoDB Seed] Не удалось прочесть db.json:', e.message);
        }
      }

      if (initialData) {
        if (initialData.users && initialData.users.length > 0) {
          await User.insertMany(initialData.users);
          console.log(`👤 Импортировано пользователей: ${initialData.users.length}`);
        }
        if (initialData.artworks && initialData.artworks.length > 0) {
          await Artwork.insertMany(initialData.artworks);
          console.log(`🖼️ Импортировано артов: ${initialData.artworks.length}`);
        }
        if (initialData.commissions && initialData.commissions.length > 0) {
          await Commission.insertMany(initialData.commissions);
          console.log(`🛡️ Импортировано заказов/сделок: ${initialData.commissions.length}`);
        }
        if (initialData.chats && initialData.chats.length > 0) {
          await Chat.insertMany(initialData.chats);
          console.log(`💬 Импортировано чатов: ${initialData.chats.length}`);
        }
        console.log('✨ [MongoDB] Начальные данные успешно перенесены в облако!');
      }
    }
  } catch (err) {
    console.error('[MongoDB Seed] Ошибка переноса начальных данных:', err.message);
  }
}

/**
 * Backfill password hashes on pre-existing seeded demo accounts in MongoDB Atlas
 * that were imported before bcrypt auth was added.
 */
async function ensureDemoAccountPasswords() {
  const User = require('../models/User');
  const demoIds = ['u_mikudasu', 'u_daniyal', 'u_bakdaulet', 'u_botagoz'];
  try {
    await User.updateMany(
      {
        id: { $in: demoIds },
        $or: [{ password: { $exists: false } }, { password: null }, { password: '' }]
      },
      { $set: { password: DEMO_PASSWORD_HASH } }
    );
    // Backfill default testnet Sepolia wallets for demo artists if unset
    await User.updateOne(
      { id: 'u_mikudasu', $or: [{ walletAddress: { $exists: false } }, { walletAddress: null }, { walletAddress: '' }] },
      { $set: { walletAddress: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' } }
    );
    await User.updateOne(
      { id: 'u_daniyal', $or: [{ walletAddress: { $exists: false } }, { walletAddress: null }, { walletAddress: '' }] },
      { $set: { walletAddress: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' } }
    );
    // Backfill default KZT test balance for accounts created before balanceKzt existed
    await User.updateMany(
      { $or: [{ balanceKzt: { $exists: false } }, { balanceKzt: null }] },
      { $set: { balanceKzt: 200000 } }
    );
  } catch (err) {
    console.warn('[MongoDB] Не удалось обновить пароли демо-аккаунтов:', err.message);
  }
}

function isDbConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}

module.exports = {
  connectDB,
  isDbConnected,
  DEMO_PASSWORD_HASH
};
