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
    getCertificate: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}/certificate`),
    verifyCertificate: (certId) =>
      api.request(`/artworks/verify-certificate/${encodeURIComponent(certId)}`),
    getOriginal: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}/original`),
    create: (artworkData) =>
      api.request('/artworks', { method: 'POST', body: JSON.stringify(artworkData) }),
    remove: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    buy: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}/buy`, { method: 'POST' }),
    like: (id) =>
      api.request(`/artworks/${encodeURIComponent(id)}/like`, { method: 'POST' })
  },

  // --- Commissions, Escrow, Revisions & Appeals ---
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
    submitDelivery: (id, previewOrPayload, comment) => {
      const body = typeof previewOrPayload === 'object' && previewOrPayload !== null
        ? previewOrPayload
        : { previewUrl: previewOrPayload, comment };
      return api.request(`/commissions/${encodeURIComponent(id)}/deliver`, {
        method: 'POST',
        body: JSON.stringify(body)
      });
    },
    requestRevision: (id, comment) =>
      api.request(`/commissions/${encodeURIComponent(id)}/revision`, {
        method: 'POST',
        body: JSON.stringify({ comment })
      }),
    openAppeal: (id, reason, proofNote = '') =>
      api.request(`/commissions/${encodeURIComponent(id)}/appeal`, {
        method: 'POST',
        body: JSON.stringify({ reason, proofNote })
      }),
    resolveAppeal: (id, decision, resolutionNote = '') =>
      api.request(`/commissions/${encodeURIComponent(id)}/appeal/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision, resolutionNote })
      }),
    downloadOriginal: (id) =>
      api.request(`/commissions/${encodeURIComponent(id)}/download`)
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
