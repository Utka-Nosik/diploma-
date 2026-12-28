/**
 * ArtEX Auth & Session Utilities
 */
const Auth = {
  escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  getToken() {
    return localStorage.getItem('artex_token');
  },

  isAuthenticated() {
    return Boolean(this.getToken() && this.getCurrentUser());
  },

  getCurrentUser() {
    if (!this.getToken()) return null;
    try {
      const raw = localStorage.getItem('artex_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setCurrentUser(user, token) {
    if (user) localStorage.setItem('artex_user', JSON.stringify(user));
    if (token) localStorage.setItem('artex_token', token);
    this.updateProfileLinks();
  },

  async refreshMe() {
    if (!this.getToken() || !window.ArtEX_API) return null;
    try {
      const user = await window.ArtEX_API.auth.getMe();
      this.setCurrentUser(user);
      return user;
    } catch {
      this.clearSession();
      return null;
    }
  },

  clearSession() {
    localStorage.removeItem('artex_user');
    localStorage.removeItem('artex_token');
    this.updateProfileLinks();
  },

  logout() {
    this.clearSession();
    window.location.href = '/pages/login.html';
  },

  redirectToLogin(nextPath) {
    const target = nextPath || (window.location.pathname + window.location.search);
    window.location.href = `/pages/login.html?next=${encodeURIComponent(target)}`;
  },

  updateProfileLinks() {
    const user = this.getCurrentUser();
    const profileHref = user
      ? `/pages/profile.html?id=${encodeURIComponent(user.id)}`
      : '/pages/login.html';
    document.querySelectorAll('[data-profile-link]').forEach(el => {
      el.setAttribute('href', profileHref);
    });
  },

  syncNavUser(el) {
    if (!el) return;
    const user = this.getCurrentUser();
    const dot = el.parentElement && el.parentElement.querySelector('.user-dot');
    if (user && this.isAuthenticated()) {
      if (dot) dot.style.background = 'var(--success)';
      const roleMap = { artist: 'Художник', client: 'Заказчик', moderator: 'Модератор' };
      const roleLabel = roleMap[user.role] || user.role || 'User';
      el.innerHTML = `<a href="/pages/profile.html?id=${encodeURIComponent(user.id)}" style="color:inherit;text-decoration:none;">${this.escapeHtml(user.username)} (${roleLabel})</a> · <a href="#" onclick="ArtEX_Auth.logout(); return false;" style="color:inherit;text-decoration:underline;">Выйти</a>`;
    } else {
      if (dot) dot.style.background = '#cbd5e1';
      el.innerHTML = `<a href="/pages/login.html" style="color:inherit;text-decoration:none;">Войти / Регистрация</a>`;
    }
    this.updateProfileLinks();
  },

  async initSession(navEl) {
    this.syncNavUser(navEl);
    if (this.getToken()) {
      const fresh = await this.refreshMe();
      this.syncNavUser(navEl);
      return fresh;
    }
    return null;
  }
};

window.ArtEX_Auth = Auth;
