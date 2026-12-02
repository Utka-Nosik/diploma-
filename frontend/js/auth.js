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
  }
};

window.ArtEX_Auth = Auth;
