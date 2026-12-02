/**
 * ArtEX Auth Utilities
 */
const Auth = {
  getToken() {
    return localStorage.getItem('artex_token');
  },

  isAuthenticated() {
    return Boolean(this.getToken());
  },

  getCurrentUser() {
    try {
      const raw = localStorage.getItem('artex_user');
      return raw ? JSON.parse(raw) : { id: 'u_mikudasu', username: 'Mikudasu', role: 'artist', isDemo: true };
    } catch (e) {
      return { id: 'u_mikudasu', username: 'Mikudasu', role: 'artist', isDemo: true };
    }
  },

  setCurrentUser(user, token) {
    localStorage.setItem('artex_user', JSON.stringify(user));
    if (token) localStorage.setItem('artex_token', token);
  },

  async refreshMe() {
    if (!this.isAuthenticated() || !window.ArtEX_API) return null;
    try {
      const user = await window.ArtEX_API.auth.getMe();
      this.setCurrentUser(user);
      return user;
    } catch (err) {
      this.clearSession();
      return null;
    }
  },

  clearSession() {
    localStorage.removeItem('artex_user');
    localStorage.removeItem('artex_token');
  },

  logout() {
    this.clearSession();
    window.location.href = '/pages/login.html';
  },

  syncNavUser(el) {
    if (!el) return;
    const user = this.getCurrentUser();
    const roleLabel = user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'User';
    if (this.isAuthenticated()) {
      el.innerHTML = `${user.username} (${roleLabel}) · <a href="#" onclick="ArtEX_Auth.logout(); return false;" style="color:inherit;text-decoration:underline;">Выйти</a>`;
    } else {
      el.innerHTML = `<a href="/pages/login.html" style="color:inherit;text-decoration:none;">Войти / Регистрация</a>`;
    }
  }
};

window.ArtEX_Auth = Auth;
