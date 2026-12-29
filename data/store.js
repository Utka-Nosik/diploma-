/**
 * Hybrid Data Store for ArtEX.
 * Seamlessly connects to MongoDB Atlas (cloud database) when configured,
 * and gracefully falls back to local data/db.json when running offline or without MONGODB_URI.
 */
const fs = require('fs');
const path = require('path');
const { isDbConnected, DEMO_PASSWORD_HASH } = require('../config/db');

const User = require('../models/User');
const Artwork = require('../models/Artwork');
const Commission = require('../models/Commission');
const Chat = require('../models/Chat');
const Feedback = require('../models/Feedback');

const DB_PATH = path.join(__dirname, 'db.json');

const INITIAL_DATA = {
  users: [
    {
      id: "u_mikudasu",
      username: "Mikudasu",
      email: "dararan41@gmail.com",
      password: DEMO_PASSWORD_HASH,
      role: "artist",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      bio: "Digital illustrator & character designer from Almaty. Open for anime & cyberpunk commissions.",
      location: "Almaty, Kazakhstan",
      commissionStatus: "open",
      walletAddress: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
      joined: "May 16, 2026",
      stats: {
        completedCommissions: 28,
        rating: 4.95,
        reviewsCount: 31,
        activeOrders: 1
      },
      pricing: {
        sketch: 15000,
        halfBody: 35000,
        fullIllustration: 65000,
        currency: "KZT"
      }
    },
    {
      id: "u_daniyal",
      username: "DaniyalArt",
      email: "daniyal@artex.kz",
      password: DEMO_PASSWORD_HASH,
      role: "artist",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      bio: "Concept artist & visual storyteller. Specialised in environment art and Kazakh folklore themes.",
      location: "Astana, Kazakhstan",
      commissionStatus: "open",
      walletAddress: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
      joined: "October 10, 2026",
      stats: {
        completedCommissions: 14,
        rating: 5.0,
        reviewsCount: 16,
        activeOrders: 1
      },
      pricing: {
        sketch: 20000,
        halfBody: 45000,
        fullIllustration: 90000,
        currency: "KZT"
      }
    },
    {
      id: "u_bakdaulet",
      username: "Bakdaulet_Client",
      email: "bakdaulet@gmail.com",
      password: DEMO_PASSWORD_HASH,
      role: "client",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
      bio: "Collector and commissioner of original indie art and character designs.",
      location: "Shymkent, Kazakhstan",
      joined: "October 12, 2026",
      stats: {
        orderedCommissions: 9,
        fundedAmount: 340000
      }
    },
    {
      id: "u_botagoz",
      username: "Botagoz_Moderator",
      email: "trust@artex.kz",
      password: DEMO_PASSWORD_HASH,
      role: "moderator",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
      bio: "ArtEX Platform Mediator & Community Safety. Reviews disputes and guarantees fair trade.",
      location: "Almaty, Kazakhstan",
      joined: "September 1, 2026"
    }
  ],
  artworks: [
    {
      id: "art_001",
      artistId: "u_mikudasu",
      artistName: "Mikudasu",
      title: "Neon Almaty 2077",
      description: "Digital cyberpunk painting inspired by night streets of Almaty with Kok-Tobe in the background.",
      category: "Digital Illustration",
      tags: ["cyberpunk", "almaty", "concept art", "neon"],
      imageUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80",
      price: 65000,
      currency: "KZT",
      likesCount: 142,
      likedBy: [],
      createdAt: "2026-10-14T12:00:00Z"
    },
    {
      id: "art_002",
      artistId: "u_mikudasu",
      artistName: "Mikudasu",
      title: "Steppe Spirit — Umai",
      description: "Character concept of goddess Umai with modern stylistic anime influences.",
      category: "Character Design",
      tags: ["mythology", "character", "kazakh", "illustration"],
      imageUrl: "https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=800&q=80",
      price: 50000,
      currency: "KZT",
      likesCount: 98,
      likedBy: [],
      createdAt: "2026-10-18T15:30:00Z"
    },
    {
      id: "art_003",
      artistId: "u_daniyal",
      artistName: "DaniyalArt",
      title: "Canyon of Charyn at Dusk",
      description: "Atmospheric landscape study painted with custom textured brushes.",
      category: "Environment",
      tags: ["landscape", "charyn", "digital art", "nature"],
      imageUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80",
      price: 90000,
      currency: "KZT",
      likesCount: 215,
      likedBy: [],
      createdAt: "2026-10-20T09:15:00Z"
    }
  ],
  commissions: [
    {
      id: "comm_101",
      title: "Custom Twitch Mascot & 3 Emotes",
      description: "Design a snow leopard mascot character with 3 matching reaction emotes for stream.",
      artistId: "u_mikudasu",
      artistName: "Mikudasu",
      clientId: "u_bakdaulet",
      clientName: "Bakdaulet_Client",
      price: 45000,
      currency: "KZT",
      status: "in_progress",
      escrowValidator: {
        isHeld: true,
        heldAmount: 45000,
        platformFee: 2250,
        heldAt: "2026-10-21T11:00:00Z",
        releasedAt: null,
        validationNote: "Payment safely held by ArtEX Escrow Validator. Funds protected until client confirms final delivery."
      },
      deadline: "2026-11-05",
      createdAt: "2026-10-20T10:00:00Z",
      delivery: {
        previewUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80",
        submittedAt: "2026-10-22T14:30:00Z",
        comment: "Here is the first work-in-progress sketch batch! Let me know if you want adjustments on the eye colors."
      },
      timeline: [
        { status: "requested", timestamp: "2026-10-20T10:00:00Z", note: "Order placed by client" },
        { status: "accepted", timestamp: "2026-10-20T12:30:00Z", note: "Artist accepted the brief" },
        { status: "payment_held", timestamp: "2026-10-21T11:00:00Z", note: "Client deposited 45,000 KZT into ArtEX Escrow" },
        { status: "in_progress", timestamp: "2026-10-21T11:05:00Z", note: "Work started by Mikudasu" }
      ]
    },
    {
      id: "comm_102",
      title: "Nomad Fortress Environment Concept",
      description: "Wide 16:9 environment painting of a mountain fortress at sunset.",
      artistId: "u_daniyal",
      artistName: "DaniyalArt",
      clientId: "u_bakdaulet",
      clientName: "Bakdaulet_Client",
      price: 60000,
      currency: "KZT",
      status: "requested",
      escrowValidator: {
        isHeld: false,
        heldAmount: 0,
        platformFee: 3000,
        heldAt: null,
        releasedAt: null,
        validationNote: "Awaiting artist acceptance and client payment lock."
      },
      deadline: "10 дней",
      createdAt: "2026-10-25T14:00:00Z",
      timeline: [
        { status: "requested", timestamp: "2026-10-25T14:00:00Z", note: "Order placed by client" }
      ]
    }
  ],
  chats: [
    {
      id: "chat_comm_101",
      commissionId: "comm_101",
      participants: ["u_mikudasu", "u_bakdaulet"],
      messages: [
        {
          id: "m_1",
          senderId: "u_bakdaulet",
          senderName: "Bakdaulet_Client",
          text: "Салам! I love your cyberpunk style. Could you do a snow leopard mascot for my channel?",
          timestamp: "2026-10-20T10:05:00Z"
        },
        {
          id: "m_2",
          senderId: "u_mikudasu",
          senderName: "Mikudasu",
          text: "Рахмет! Yes, absolutely. I can deliver the sketch in 3 days once the escrow deposit is placed.",
          timestamp: "2026-10-20T12:28:00Z"
        },
        {
          id: "m_3",
          senderId: "system",
          senderName: "ArtEX Validator",
          text: "🛡️ Escrow deposit of 45,000 KZT secured. Artist notified to start work.",
          timestamp: "2026-10-21T11:00:00Z"
        }
      ]
    },
    {
      id: "chat_comm_102",
      commissionId: "comm_102",
      participants: ["u_daniyal", "u_bakdaulet"],
      messages: [
        {
          id: "m_102_1",
          senderId: "system",
          senderName: "ArtEX Validator",
          text: "🛡️ New commission deal initiated: \"Nomad Fortress Environment Concept\" for 60,000 KZT. Awaiting artist acceptance.",
          timestamp: "2026-10-25T14:00:00Z"
        }
      ]
    }
  ]
};

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

class Store {
  constructor() {
    this.data = this._loadLocal();
  }

  _sanitizeUser(user) {
    if (!user) return null;
    const clean = { ...user };
    delete clean.password;
    delete clean._id;
    delete clean.__v;
    return clean;
  }

  _loadLocal() {
    try {
      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        let changed = false;
        const demoIds = new Set(['u_mikudasu', 'u_daniyal', 'u_bakdaulet', 'u_botagoz']);
        if (Array.isArray(parsed.users)) {
          for (const u of parsed.users) {
            if (demoIds.has(u.id) && !u.password) {
              u.password = DEMO_PASSWORD_HASH;
              changed = true;
            }
            if (typeof u.balanceKzt !== 'number') {
              u.balanceKzt = 200000;
              changed = true;
            }
          }
        }
        if (!Array.isArray(parsed.feedback)) {
          parsed.feedback = [];
          changed = true;
        }
        if (changed) {
          this._saveLocal(parsed);
        }
        return parsed;
      }
    } catch (err) {
      console.warn('[ArtEX Store] Could not read db.json, using seed defaults:', err.message);
    }
    this._saveLocal(INITIAL_DATA);
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }

  _saveLocal(newData) {
    try {
      const dataToSave = newData || this.data;
      fs.writeFileSync(DB_PATH, JSON.stringify(dataToSave, null, 2), 'utf-8');
    } catch (err) {
      console.error('[ArtEX Store] Failed to persist db.json:', err.message);
    }
  }

  // --- Users ---
  async getUsers(query = {}) {
    if (isDbConnected()) {
      const filter = {};
      if (query.role) filter.role = query.role.toLowerCase();
      if (query.search) {
        const s = escapeRegex(query.search);
        filter.$or = [
          { username: { $regex: s, $options: 'i' } },
          { bio: { $regex: s, $options: 'i' } },
          { location: { $regex: s, $options: 'i' } }
        ];
      }
      return await User.find(filter).select('-_id -__v -password').lean();
    }

    let result = this.data.users;
    if (query.role) {
      result = result.filter(u => u.role.toLowerCase() === query.role.toLowerCase());
    }
    if (query.search) {
      const s = query.search.toLowerCase();
      result = result.filter(u =>
        u.username.toLowerCase().includes(s) ||
        (u.bio && u.bio.toLowerCase().includes(s)) ||
        (u.location && u.location.toLowerCase().includes(s))
      );
    }
    return result.map(u => this._sanitizeUser(u));
  }

  async getUserById(idOrUsername) {
    if (!idOrUsername) return null;

    if (isDbConnected()) {
      return await User.findOne({
        $or: [
          { id: idOrUsername },
          { username: { $regex: new RegExp(`^${escapeRegex(idOrUsername)}$`, 'i') } }
        ]
      }).select('-_id -__v -password').lean();
    }

    const found = this.data.users.find(u =>
      u.id === idOrUsername ||
      u.username.toLowerCase() === idOrUsername.toLowerCase()
    );
    return this._sanitizeUser(found);
  }

  async getUserByEmail(email) {
    if (!email) return null;

    if (isDbConnected()) {
      return await User.findOne({ email: email.toLowerCase() }).select('-_id -__v -password').lean();
    }

    const found = this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    return this._sanitizeUser(found);
  }

  async getUserByWallet(walletAddress) {
    if (!walletAddress) return null;
    const normalized = String(walletAddress).trim().toLowerCase();

    if (isDbConnected()) {
      return await User.findOne({
        walletAddress: { $regex: new RegExp(`^${escapeRegex(normalized)}$`, 'i') }
      }).select('-_id -__v -password').lean();
    }

    const found = this.data.users.find(u =>
      u.walletAddress && u.walletAddress.toLowerCase() === normalized
    );
    return this._sanitizeUser(found);
  }

  /**
   * Internal lookup for authentication only — includes hashed password.
   */
  async getUserForAuth(identifier) {
    if (!identifier) return null;
    const normalized = String(identifier).trim();

    if (isDbConnected()) {
      return await User.findOne({
        $or: [
          { id: normalized },
          { email: normalized.toLowerCase() },
          { username: { $regex: new RegExp(`^${escapeRegex(normalized)}$`, 'i') } }
        ]
      }).select('-_id -__v').lean();
    }

    const found = this.data.users.find(u =>
      u.id === normalized ||
      u.email.toLowerCase() === normalized.toLowerCase() ||
      u.username.toLowerCase() === normalized.toLowerCase()
    );
    return found ? { ...found } : null;
  }

  async createUser(userData) {
    const id = generateId('u');
    const newUser = {
      id,
      balanceKzt: 200000,
      joined: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      stats: userData.role === 'client'
        ? { orderedCommissions: 0, fundedAmount: 0 }
        : { completedCommissions: 0, rating: 5.0, reviewsCount: 0, activeOrders: 0 },
      ...userData,
      email: userData.email ? String(userData.email).trim().toLowerCase() : userData.email
    };

    if (isDbConnected()) {
      const created = await User.create(newUser);
      return this._sanitizeUser(created.toObject());
    }

    this.data.users.push(newUser);
    this._saveLocal();
    return this._sanitizeUser(newUser);
  }

  async updateUser(id, updates) {
    if (isDbConnected()) {
      return await User.findOneAndUpdate(
        { id },
        { $set: updates },
        { new: true }
      ).select('-_id -__v -password').lean();
    }

    const index = this.data.users.findIndex(u => u.id === id);
    if (index === -1) return null;
    this.data.users[index] = { ...this.data.users[index], ...updates };
    this._saveLocal();
    return this._sanitizeUser(this.data.users[index]);
  }

  async updateUserPassword(id, passwordHash) {
    if (isDbConnected()) {
      const updated = await User.findOneAndUpdate(
        { id },
        { $set: { password: passwordHash } },
        { new: true }
      ).select('-_id -__v -password').lean();
      return updated;
    }

    const index = this.data.users.findIndex(u => u.id === id);
    if (index === -1) return null;
    this.data.users[index].password = passwordHash;
    this._saveLocal();
    return this._sanitizeUser(this.data.users[index]);
  }

  async adjustUserBalance(id, deltaKzt) {
    const delta = Math.round(Number(deltaKzt) || 0);
    if (isDbConnected()) {
      const user = await User.findOne({ id });
      if (!user) return null;
      const current = typeof user.balanceKzt === 'number' ? user.balanceKzt : 200000;
      const next = current + delta;
      if (next < 0) return { insufficient: true, balanceKzt: current };
      user.balanceKzt = next;
      await user.save();
      return this._sanitizeUser(user.toObject());
    }

    const user = this.data.users.find(u => u.id === id);
    if (!user) return null;
    const current = typeof user.balanceKzt === 'number' ? user.balanceKzt : 200000;
    const next = current + delta;
    if (next < 0) return { insufficient: true, balanceKzt: current };
    user.balanceKzt = next;
    this._saveLocal();
    return this._sanitizeUser(user);
  }

  async getOwnedArtworks(userId) {
    if (!userId) return [];
    if (isDbConnected()) {
      return await Artwork.find({ 'blockchain.ownerId': userId, 'blockchain.isSold': true })
        .sort({ createdAt: -1 })
        .select('-_id -__v')
        .lean();
    }
    return this.data.artworks.filter(a => a.blockchain && a.blockchain.isSold && a.blockchain.ownerId === userId);
  }

  // --- Tester Feedback ---
  async createFeedback(feedbackData) {
    const entry = {
      id: generateId('fb'),
      createdAt: new Date().toISOString(),
      ...feedbackData
    };
    if (isDbConnected()) {
      const created = await Feedback.create(entry);
      const plain = created.toObject();
      delete plain._id;
      delete plain.__v;
      return plain;
    }
    this.data.feedback = Array.isArray(this.data.feedback) ? this.data.feedback : [];
    this.data.feedback.unshift(entry);
    this._saveLocal();
    return entry;
  }

  async getFeedbackList() {
    if (isDbConnected()) {
      return await Feedback.find({}).sort({ createdAt: -1 }).limit(100).select('-_id -__v').lean();
    }
    return Array.isArray(this.data.feedback) ? [...this.data.feedback] : [];
  }

  async _incrementUserStats(userId, increments) {
    if (!userId || !increments) return;
    if (isDbConnected()) {
      const incObj = {};
      for (const [k, v] of Object.entries(increments)) {
        incObj[`stats.${k}`] = v;
      }
      await User.updateOne({ id: userId }, { $inc: incObj });
      return;
    }

    const user = this.data.users.find(u => u.id === userId);
    if (!user) return;
    user.stats = user.stats || {};
    for (const [k, v] of Object.entries(increments)) {
      user.stats[k] = Math.max(0, (Number(user.stats[k]) || 0) + v);
    }
    this._saveLocal();
  }

  // --- Artworks ---
  async getArtworks(query = {}) {
    if (isDbConnected()) {
      const filter = {};
      if (query.artistId) filter.artistId = query.artistId;
      if (query.category) filter.category = { $regex: new RegExp(`^${escapeRegex(query.category)}$`, 'i') };
      if (query.tag) filter.tags = query.tag.toLowerCase();
      if (query.search) {
        const s = escapeRegex(query.search);
        filter.$or = [
          { title: { $regex: s, $options: 'i' } },
          { description: { $regex: s, $options: 'i' } },
          { artistName: { $regex: s, $options: 'i' } },
          { tags: { $regex: s, $options: 'i' } }
        ];
      }
      return await Artwork.find(filter).sort({ createdAt: -1 }).select('-_id -__v').lean();
    }

    let result = [...this.data.artworks];
    if (query.artistId) {
      result = result.filter(a => a.artistId === query.artistId);
    }
    if (query.category) {
      result = result.filter(a => (a.category || '').toLowerCase() === query.category.toLowerCase());
    }
    if (query.tag) {
      result = result.filter(a => Array.isArray(a.tags) && a.tags.includes(query.tag.toLowerCase()));
    }
    if (query.search) {
      const s = query.search.toLowerCase();
      result = result.filter(a =>
        (a.title || '').toLowerCase().includes(s) ||
        (a.description || '').toLowerCase().includes(s) ||
        (a.artistName || '').toLowerCase().includes(s) ||
        (Array.isArray(a.tags) && a.tags.some(t => t.toLowerCase().includes(s)))
      );
    }
    return result;
  }

  async getArtworkById(id) {
    if (isDbConnected()) {
      return await Artwork.findOne({ id }).select('-_id -__v').lean();
    }
    return this.data.artworks.find(a => a.id === id) || null;
  }

  async getArtworkByTxHash(txHash) {
    if (!txHash) return null;
    const normalized = String(txHash).trim().toLowerCase();
    if (isDbConnected()) {
      return await Artwork.findOne({
        'blockchain.txHash': { $regex: new RegExp(`^${escapeRegex(normalized)}$`, 'i') }
      }).select('-_id -__v').lean();
    }
    return this.data.artworks.find(a =>
      a.blockchain && a.blockchain.txHash && a.blockchain.txHash.toLowerCase() === normalized
    ) || null;
  }

  async getArtworkByCertificateId(certId) {
    if (!certId) return null;
    const normalized = String(certId).trim().toUpperCase();
    if (isDbConnected()) {
      return await Artwork.findOne({
        'protection.certificateId': { $regex: new RegExp(`^${escapeRegex(normalized)}$`, 'i') }
      }).select('-_id -__v').lean();
    }
    return this.data.artworks.find(a =>
      a.protection && a.protection.certificateId && a.protection.certificateId.toUpperCase() === normalized
    ) || null;
  }

  async recordArtworkPurchase(id, blockchainRecord, protectionRecord = null) {
    if (isDbConnected()) {
      const updateSet = { blockchain: blockchainRecord };
      if (protectionRecord) updateSet.protection = protectionRecord;
      return await Artwork.findOneAndUpdate(
        { id },
        { $set: updateSet },
        { new: true }
      ).select('-_id -__v').lean();
    }

    const art = this.data.artworks.find(a => a.id === id);
    if (!art) return null;
    art.blockchain = { ...(art.blockchain || {}), ...blockchainRecord };
    if (protectionRecord) {
      art.protection = { ...(art.protection || {}), ...protectionRecord };
    }
    this._saveLocal();
    return art;
  }

  async updateCommissionDeliveryProtection(id, protectionRecord) {
    if (!protectionRecord) return null;
    if (isDbConnected()) {
      return await Commission.findOneAndUpdate(
        { id },
        { $set: { 'delivery.protection': protectionRecord } },
        { new: true }
      ).select('-_id -__v').lean();
    }
    const comm = this.data.commissions.find(c => c.id === id);
    if (!comm || !comm.delivery) return null;
    comm.delivery.protection = { ...(comm.delivery.protection || {}), ...protectionRecord };
    this._saveLocal();
    return comm;
  }

  async createArtwork(artworkData) {
    const newArt = {
      id: generateId('art'),
      likesCount: 0,
      likedBy: [],
      createdAt: new Date().toISOString(),
      ...artworkData
    };

    if (isDbConnected()) {
      const created = await Artwork.create(newArt);
      const plain = created.toObject();
      delete plain._id;
      delete plain.__v;
      return plain;
    }

    this.data.artworks.unshift(newArt);
    this._saveLocal();
    return newArt;
  }

  async deleteArtwork(id) {
    if (isDbConnected()) {
      const res = await Artwork.findOneAndDelete({ id }).select('-_id -__v').lean();
      return res;
    }
    const idx = this.data.artworks.findIndex(a => a.id === id);
    if (idx === -1) return null;
    const [removed] = this.data.artworks.splice(idx, 1);
    this._saveLocal();
    return removed;
  }

  async toggleLikeArtwork(id, userId) {
    if (isDbConnected()) {
      const art = await Artwork.findOne({ id });
      if (!art) return null;
      art.likedBy = Array.isArray(art.likedBy) ? art.likedBy : [];
      const idx = art.likedBy.indexOf(userId);
      let liked;
      if (idx === -1) {
        art.likedBy.push(userId);
        art.likesCount = (art.likesCount || 0) + 1;
        liked = true;
      } else {
        art.likedBy.splice(idx, 1);
        art.likesCount = Math.max(0, (art.likesCount || 0) - 1);
        liked = false;
      }
      await art.save();
      return { id: art.id, likesCount: art.likesCount, liked };
    }

    const art = this.data.artworks.find(a => a.id === id);
    if (!art) return null;
    art.likedBy = Array.isArray(art.likedBy) ? art.likedBy : [];
    const idx = art.likedBy.indexOf(userId);
    let liked;
    if (idx === -1) {
      art.likedBy.push(userId);
      art.likesCount = (art.likesCount || 0) + 1;
      liked = true;
    } else {
      art.likedBy.splice(idx, 1);
      art.likesCount = Math.max(0, (art.likesCount || 0) - 1);
      liked = false;
    }
    this._saveLocal();
    return { id: art.id, likesCount: art.likesCount, liked };
  }

  // --- Commissions & Escrow Validation ---
  async getCommissions(query = {}) {
    if (isDbConnected()) {
      const filter = {};
      if (query.userId) {
        filter.$or = [{ artistId: query.userId }, { clientId: query.userId }];
      }
      if (query.status) {
        filter.status = query.status;
      }
      return await Commission.find(filter).sort({ createdAt: -1 }).select('-_id -__v').lean();
    }

    let result = [...this.data.commissions];
    if (query.userId) {
      result = result.filter(c => c.artistId === query.userId || c.clientId === query.userId);
    }
    if (query.status) {
      result = result.filter(c => c.status === query.status);
    }
    return result;
  }

  async getCommissionById(id) {
    if (isDbConnected()) {
      return await Commission.findOne({ id }).select('-_id -__v').lean();
    }
    return this.data.commissions.find(c => c.id === id) || null;
  }

  async createCommission(commissionData) {
    const newCommission = {
      id: generateId('comm'),
      status: "requested",
      createdAt: new Date().toISOString(),
      escrowValidator: {
        isHeld: false,
        heldAmount: 0,
        platformFee: Math.round((commissionData.price || 0) * 0.05),
        heldAt: null,
        releasedAt: null,
        validationNote: "Awaiting artist acceptance and client payment lock."
      },
      timeline: [
        {
          status: "requested",
          timestamp: new Date().toISOString(),
          note: "Commission request submitted."
        }
      ],
      ...commissionData
    };

    if (isDbConnected()) {
      const created = await Commission.create(newCommission);
      await this._incrementUserStats(commissionData.clientId, { orderedCommissions: 1 });
      const plain = created.toObject();
      delete plain._id;
      delete plain.__v;
      return plain;
    }

    this.data.commissions.unshift(newCommission);
    this._saveLocal();
    await this._incrementUserStats(commissionData.clientId, { orderedCommissions: 1 });
    return newCommission;
  }

  async updateCommissionStatus(id, newStatus, meta = {}) {
    const now = new Date().toISOString();

    const applyTransition = (commission) => {
      const prevStatus = commission.status;
      commission.status = newStatus;
      commission.escrowValidator = commission.escrowValidator || {};

      if (newStatus === 'payment_held') {
        commission.escrowValidator.isHeld = true;
        commission.escrowValidator.heldAmount = commission.price;
        commission.escrowValidator.heldAt = now;
        commission.escrowValidator.validationNote = "Средства заморожены на эскроу-счёте ArtEX.";
      } else if (newStatus === 'revision_requested') {
        commission.escrowValidator.validationNote = "Клиент запросил правки. Средства остаются защищены в ArtEX Escrow.";
      } else if (newStatus === 'completed') {
        commission.escrowValidator.isHeld = false;
        commission.escrowValidator.releasedAt = now;
        commission.escrowValidator.validationNote = "Средства переведены художнику, чистый оригинал открыт клиенту.";
      } else if (newStatus === 'disputed') {
        commission.escrowValidator.validationNote = "Подана апелляция. Средства заморожены до ручной проверки разработчиками ArtEX.";
      } else if (newStatus === 'cancelled') {
        commission.escrowValidator.isHeld = false;
        commission.escrowValidator.validationNote = ['payment_held', 'in_progress', 'revision_requested', 'delivered', 'disputed'].includes(prevStatus)
          ? "Сделка отменена. Замороженные средства возвращены клиенту (100%)."
          : "Сделка отменена до оплаты.";
      }

      commission.timeline.push({
        status: newStatus,
        timestamp: now,
        note: meta.note || `Status transitioned to ${newStatus}`
      });

      return prevStatus;
    };

    let prevStatus;
    let updatedCommission;

    if (isDbConnected()) {
      const commission = await Commission.findOne({ id });
      if (!commission) return null;
      prevStatus = applyTransition(commission);
      await commission.save();
      updatedCommission = commission.toObject();
      delete updatedCommission._id;
      delete updatedCommission.__v;
    } else {
      const commission = this.data.commissions.find(c => c.id === id);
      if (!commission) return null;
      prevStatus = applyTransition(commission);
      this._saveLocal();
      updatedCommission = commission;
    }

    // Update artist/client stats on key lifecycle milestones
    if (newStatus === 'payment_held' && prevStatus !== 'payment_held') {
      await this._incrementUserStats(updatedCommission.artistId, { activeOrders: 1 });
      await this._incrementUserStats(updatedCommission.clientId, { fundedAmount: updatedCommission.price });
    } else if (newStatus === 'completed' && prevStatus !== 'completed') {
      await this._incrementUserStats(updatedCommission.artistId, { completedCommissions: 1, activeOrders: -1 });
    } else if (newStatus === 'cancelled' && ['payment_held', 'in_progress', 'revision_requested', 'delivered', 'disputed'].includes(prevStatus)) {
      await this._incrementUserStats(updatedCommission.artistId, { activeOrders: -1 });
    }

    return updatedCommission;
  }

  async submitDelivery(id, deliveryData) {
    const now = new Date().toISOString();

    const applyDelivery = (commission) => {
      const prevVersion = (commission.delivery && Number(commission.delivery.version)) || 0;
      commission.delivery = {
        ...deliveryData,
        version: prevVersion + 1,
        submittedAt: now
      };
      commission.status = "delivered";
      commission.timeline.push({
        status: "delivered",
        timestamp: now,
        note: `Художник загрузил работу (версия #${prevVersion + 1}) на проверку ИИ и заказчику.`
      });
    };

    if (isDbConnected()) {
      const commission = await Commission.findOne({ id });
      if (!commission) return null;
      applyDelivery(commission);
      await commission.save();
      const plain = commission.toObject();
      delete plain._id;
      delete plain.__v;
      return plain;
    }

    const commission = this.data.commissions.find(c => c.id === id);
    if (!commission) return null;
    applyDelivery(commission);
    this._saveLocal();
    return commission;
  }

  async requestCommissionRevision(id, { requestedBy, comment }) {
    const now = new Date().toISOString();
    const applyRev = (commission) => {
      commission.revisions = Array.isArray(commission.revisions) ? commission.revisions : [];
      commission.revisions.push({ requestedBy, comment, timestamp: now });
      commission.status = 'revision_requested';
      commission.escrowValidator = commission.escrowValidator || {};
      commission.escrowValidator.validationNote = 'Заказчик запросил правки. Ожидается обновлённая версия от художника.';
      commission.timeline.push({
        status: 'revision_requested',
        timestamp: now,
        note: `Запрошены правки: ${comment}`
      });
    };

    if (isDbConnected()) {
      const commission = await Commission.findOne({ id });
      if (!commission) return null;
      applyRev(commission);
      await commission.save();
      const plain = commission.toObject();
      delete plain._id;
      delete plain.__v;
      return plain;
    }

    const commission = this.data.commissions.find(c => c.id === id);
    if (!commission) return null;
    applyRev(commission);
    this._saveLocal();
    return commission;
  }

  async openCommissionAppeal(id, appealData) {
    const now = new Date().toISOString();
    const applyAppeal = (commission) => {
      commission.appeal = {
        isOpen: true,
        filedByRole: appealData.filedByRole,
        filedById: appealData.filedById,
        filedByName: appealData.filedByName,
        reason: appealData.reason,
        proofNote: appealData.proofNote || '',
        filedAt: now,
        decision: null,
        resolvedBy: null,
        resolutionNote: '',
        resolvedAt: null
      };
      commission.status = 'disputed';
      commission.escrowValidator = commission.escrowValidator || {};
      commission.escrowValidator.validationNote = `Апелляция от ${appealData.filedByRole === 'artist' ? 'художника' : 'клиента'} на проверке у разработчиков ArtEX.`;
      commission.timeline.push({
        status: 'disputed',
        timestamp: now,
        note: `Подана апелляция (${appealData.filedByRole === 'artist' ? 'художник' : 'клиент'}): ${appealData.reason}`
      });
    };

    if (isDbConnected()) {
      const commission = await Commission.findOne({ id });
      if (!commission) return null;
      applyAppeal(commission);
      await commission.save();
      const plain = commission.toObject();
      delete plain._id;
      delete plain.__v;
      return plain;
    }

    const commission = this.data.commissions.find(c => c.id === id);
    if (!commission) return null;
    applyAppeal(commission);
    this._saveLocal();
    return commission;
  }

  async resolveCommissionAppeal(id, { decision, resolvedBy, resolutionNote }) {
    const now = new Date().toISOString();
    const targetStatus = decision === 'favor_artist' ? 'completed' : 'cancelled';

    const applyResolve = (commission) => {
      const prevStatus = commission.status;
      commission.appeal = {
        ...(commission.appeal || {}),
        isOpen: false,
        decision,
        resolvedBy,
        resolutionNote,
        resolvedAt: now
      };
      commission.status = targetStatus;
      commission.escrowValidator = commission.escrowValidator || {};
      commission.escrowValidator.isHeld = false;
      if (targetStatus === 'completed') {
        commission.escrowValidator.releasedAt = now;
        commission.escrowValidator.validationNote = `Апелляция решена разработчиками в пользу художника. Выплата произведена.`;
      } else {
        commission.escrowValidator.validationNote = `Апелляция решена разработчиками в пользу клиента. 100% средств возвращено.`;
      }
      commission.timeline.push({
        status: targetStatus,
        timestamp: now,
        note: `Вердикт разработчика (${decision === 'favor_artist' ? 'в пользу художника' : 'в пользу клиента'}): ${resolutionNote}`
      });
      return prevStatus;
    };

    let updated;
    if (isDbConnected()) {
      const commission = await Commission.findOne({ id });
      if (!commission) return null;
      applyResolve(commission);
      await commission.save();
      updated = commission.toObject();
      delete updated._id;
      delete updated.__v;
    } else {
      const commission = this.data.commissions.find(c => c.id === id);
      if (!commission) return null;
      applyResolve(commission);
      this._saveLocal();
      updated = commission;
    }

    if (targetStatus === 'completed') {
      await this._incrementUserStats(updated.artistId, { completedCommissions: 1, activeOrders: -1 });
    } else {
      await this._incrementUserStats(updated.artistId, { activeOrders: -1 });
    }
    return updated;
  }

  // --- Chats ---
  async ensureCommissionChat(commission) {
    const chatId = `chat_${commission.id}`;
    const participants = [commission.artistId, commission.clientId].filter(Boolean);

    if (isDbConnected()) {
      let chat = await Chat.findOne({ $or: [{ id: chatId }, { commissionId: commission.id }] });
      if (!chat) {
        chat = await Chat.create({
          id: chatId,
          commissionId: commission.id,
          participants,
          messages: []
        });
      } else {
        let dirty = false;
        for (const p of participants) {
          if (!chat.participants.includes(p)) {
            chat.participants.push(p);
            dirty = true;
          }
        }
        if (!chat.commissionId) {
          chat.commissionId = commission.id;
          dirty = true;
        }
        if (dirty) await chat.save();
      }
      const plain = chat.toObject();
      delete plain._id;
      delete plain.__v;
      return plain;
    }

    let chat = this.data.chats.find(c => c.id === chatId || c.commissionId === commission.id);
    if (!chat) {
      chat = {
        id: chatId,
        commissionId: commission.id,
        participants,
        messages: []
      };
      this.data.chats.push(chat);
      this._saveLocal();
    } else {
      let dirty = false;
      chat.participants = Array.isArray(chat.participants) ? chat.participants : [];
      for (const p of participants) {
        if (!chat.participants.includes(p)) {
          chat.participants.push(p);
          dirty = true;
        }
      }
      if (!chat.commissionId) {
        chat.commissionId = commission.id;
        dirty = true;
      }
      if (dirty) this._saveLocal();
    }
    return chat;
  }

  async getChatsForUser(userId) {
    if (isDbConnected()) {
      const filter = userId ? { participants: userId } : {};
      return await Chat.find(filter).select('-_id -__v').lean();
    }
    if (!userId) return [...this.data.chats];
    return this.data.chats.filter(c => Array.isArray(c.participants) && c.participants.includes(userId));
  }

  async getChatById(chatId) {
    const maybeCommissionId = chatId.startsWith('chat_') ? chatId.slice(5) : null;
    if (isDbConnected()) {
      const query = maybeCommissionId
        ? { $or: [{ id: chatId }, { commissionId: maybeCommissionId }] }
        : { id: chatId };
      return await Chat.findOne(query).select('-_id -__v').lean();
    }
    return this.data.chats.find(c =>
      c.id === chatId || (maybeCommissionId && c.commissionId === maybeCommissionId)
    ) || null;
  }

  async addMessage(chatId, messageData, extraMeta = {}) {
    const newMsg = {
      id: generateId('msg'),
      timestamp: new Date().toISOString(),
      ...messageData
    };
    const maybeCommissionId = extraMeta.commissionId || (chatId.startsWith('chat_') ? chatId.slice(5) : null);
    const seedParticipants = Array.isArray(extraMeta.participants) ? extraMeta.participants.filter(Boolean) : [];

    if (isDbConnected()) {
      const query = maybeCommissionId
        ? { $or: [{ id: chatId }, { commissionId: maybeCommissionId }] }
        : { id: chatId };
      let chat = await Chat.findOne(query);
      if (!chat) {
        const initialParticipants = [...new Set([
          ...seedParticipants,
          ...(messageData.senderId && messageData.senderId !== 'system' ? [messageData.senderId] : [])
        ])];
        chat = new Chat({
          id: chatId,
          commissionId: maybeCommissionId || undefined,
          participants: initialParticipants,
          messages: []
        });
      } else {
        for (const p of seedParticipants) {
          if (!chat.participants.includes(p)) chat.participants.push(p);
        }
        if (messageData.senderId && messageData.senderId !== 'system' && !chat.participants.includes(messageData.senderId)) {
          chat.participants.push(messageData.senderId);
        }
      }
      chat.messages.push(newMsg);
      await chat.save();
      return newMsg;
    }

    let chat = this.data.chats.find(c =>
      c.id === chatId || (maybeCommissionId && c.commissionId === maybeCommissionId)
    );
    if (!chat) {
      const initialParticipants = [...new Set([
        ...seedParticipants,
        ...(messageData.senderId && messageData.senderId !== 'system' ? [messageData.senderId] : [])
      ])];
      chat = {
        id: chatId,
        commissionId: maybeCommissionId || undefined,
        participants: initialParticipants,
        messages: []
      };
      this.data.chats.push(chat);
    } else {
      chat.participants = Array.isArray(chat.participants) ? chat.participants : [];
      for (const p of seedParticipants) {
        if (!chat.participants.includes(p)) chat.participants.push(p);
      }
      if (messageData.senderId && messageData.senderId !== 'system' && !chat.participants.includes(messageData.senderId)) {
        chat.participants.push(messageData.senderId);
      }
    }

    chat.messages.push(newMsg);
    this._saveLocal();
    return newMsg;
  }
}

module.exports = new Store();
