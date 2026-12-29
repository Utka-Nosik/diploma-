/**
 * ArtEX Frontend API Client
 * Clean, promise-based wrapper around backend REST endpoints.
 */

const API_BASE_URL = window.location.protocol === 'file:'
  ? 'http://localhost:3000/api'
  : `${window.location.origin}/api`;

const api = {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = localStorage.getItem('artex_token');

    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };

    try {
      const response = await fetch(url, { ...options, headers });
      const rawText = await response.text();
      let data = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { error: rawText };
        }
      }

      if (!response.ok) {
        const err = new Error(data.error || `HTTP ${response.status}`);
        err.status = response.status;
        err.data = data;
        throw err;
      }
      return data;
    } catch (err) {
      console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, err);
      throw err;
    }
  },

  // --- Auth ---
  auth: {
    login: (identifier, password) =>
      api.request('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) }),
    register: (userData) =>
      api.request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
    getMe: () =>
      api.request('/auth/me'),
    changePassword: (currentPassword, newPassword) =>
      api.request('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword })
      })
  },

  // --- Users & Artists ---
  users: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return api.request(`/users${qs ? '?' + qs : ''}`);
    },
    getById: (id) =>
      api.request(`/users/${encodeURIComponent(id)}`),
    update: (id, updates) =>
      api.request(`/users/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(updates) }),
    topup: (amount = 100000) =>
      api.request('/users/me/topup', { method: 'POST', body: JSON.stringify({ amount }) })
  },

  // --- Artworks ---
  artworks: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return api.request(`/artworks${qs ? '?' + qs : ''}`);
    },
    getById: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}`),
    create: (artworkData) =>
      api.request('/artworks', { method: 'POST', body: JSON.stringify(artworkData) }),
    remove: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    buy: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}/buy`, { method: 'POST' }),
    like: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}/like`, { method: 'POST' })
  },

  // --- Commissions & Escrow Validator ---
  commissions: {
    getAll: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return api.request(`/commissions${qs ? '?' + qs : ''}`);
    },
    getById: (id) =>
      api.request(`/commissions/${encodeURIComponent(id)}`),
    create: (orderData) =>
      api.request('/commissions', { method: 'POST', body: JSON.stringify(orderData) }),
    updateStatus: (id, status, note) =>
      api.request(`/commissions/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note })
      }),
    submitDelivery: (id, previewUrl, comment) =>
      api.request(`/commissions/${encodeURIComponent(id)}/deliver`, {
        method: 'POST',
        body: JSON.stringify({ previewUrl, comment })
      })
  },

  // --- Chats ---
  chats: {
    getAll: (userId) =>
      api.request(`/chats${userId ? '?userId=' + encodeURIComponent(userId) : ''}`),
    getById: (chatId) =>
      api.request(`/chats/${encodeURIComponent(chatId)}`),
    sendMessage: (chatId, text) => {
      const body = typeof text === 'string' ? { text } : { text: text && text.text };
      return api.request(`/chats/${encodeURIComponent(chatId)}/messages`, {
        method: 'POST',
        body: JSON.stringify(body)
      });
    }
  },

  // --- Web3 / MetaMask (Ethereum Sepolia) ---
  web3: {
    getConfig: () =>
      api.request('/web3/config'),
    getNonce: () =>
      api.request('/web3/nonce'),
    linkWallet: (address, signature) =>
      api.request('/web3/wallet/link', {
        method: 'POST',
        body: JSON.stringify({ address, signature })
      }),
    unlinkWallet: () =>
      api.request('/web3/wallet/link', { method: 'DELETE' }),
    verifyPurchase: (artworkId, txHash) =>
      api.request(`/web3/artworks/${encodeURIComponent(artworkId)}/verify-purchase`, {
        method: 'POST',
        body: JSON.stringify({ txHash })
      })
  },

  // --- Tester Feedback ---
  feedback: {
    submit: (category, message, page = window.location.pathname) =>
      api.request('/feedback', {
        method: 'POST',
        body: JSON.stringify({ category, message, page })
      })
  }
};

window.ArtEX_API = api;
