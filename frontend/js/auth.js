/**
 * ArtEX Auth, Session, Toast, Image Compression & Tester Feedback Utilities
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
      const bal = typeof user.balanceKzt === 'number' ? ` · ${user.balanceKzt.toLocaleString()} ₸` : '';
      el.innerHTML = `<a href="/pages/profile.html?id=${encodeURIComponent(user.id)}" style="color:inherit;text-decoration:none;">${this.escapeHtml(user.username)}${bal}</a> · <a href="#" onclick="ArtEX_Auth.logout(); return false;" style="color:inherit;text-decoration:underline;">Выйти</a>`;
    } else {
      if (dot) dot.style.background = '#cbd5e1';
      el.innerHTML = `<a href="/pages/login.html" style="color:inherit;text-decoration:none;">Войти / Регистрация</a>`;
    }
    this.updateProfileLinks();
  },

  async initSession(navEl) {
    this.syncNavUser(navEl);
    this.mountFeedbackWidget();
    if (this.getToken()) {
      const fresh = await this.refreshMe();
      this.syncNavUser(navEl);
      return fresh;
    }
    return null;
  },

  /**
   * Non-blocking toast notification (replaces browser alert popups).
   */
  toast(message, type = 'info') {
    let container = document.getElementById('artex-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'artex-toast-container';
      container.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:8px;max-width:92vw;pointer-events:none;';
      document.body.appendChild(container);
    }
    const palette = {
      success: { bg: '#f0fdf4', border: '#86efac', color: '#166534' },
      error: { bg: '#fef2f2', border: '#fca5a5', color: '#991b1b' },
      info: { bg: '#ffffff', border: '#cbd5e1', color: '#102a2e' }
    }[type] || { bg: '#ffffff', border: '#cbd5e1', color: '#102a2e' };

    const el = document.createElement('div');
    el.style.cssText = `background:${palette.bg};border:1px solid ${palette.border};color:${palette.color};padding:11px 18px;border-radius:10px;font-size:0.9rem;font-weight:600;pointer-events:auto;transition:opacity 0.25s;`;
    el.textContent = message;
    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  },

  /**
   * Compress an uploaded image File into a lightweight JPEG Data URL (fits MongoDB smoothly).
   */
  compressImageFile(file, maxSide = 1200, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        return reject(new Error('Выберите файл изображения (PNG, JPG или WebP)'));
      }
      if (file.size > 15 * 1024 * 1024) {
        return reject(new Error('Файл слишком большой (максимум 15 МБ)'));
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Не удалось загрузить изображение'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            const ratio = Math.min(maxSide / width, maxSide / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  },

  /**
   * Floating "Нашли баг / Идея?" feedback widget for live usability testing.
   */
  mountFeedbackWidget() {
    if (document.getElementById('artex-fb-btn')) return;
    if (window.location.pathname.includes('login.html')) return;

    const btn = document.createElement('button');
    btn.id = 'artex-fb-btn';
    btn.type = 'button';
    btn.textContent = '💬 Нашли баг / Идея';
    btn.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:250;background:#ffffff;color:#102a2e;border:1px solid #cbd5e1;border-radius:999px;padding:9px 15px;font-size:0.84rem;font-weight:700;cursor:pointer;';

    const modal = document.createElement('div');
    modal.id = 'artex-fb-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(16,42,46,0.45);display:none;align-items:center;justify-content:center;z-index:400;';
    modal.innerHTML = `
      <div style="background:#ffffff;border:1px solid #dbe4e6;border-radius:12px;padding:24px;width:440px;max-width:92%;">
        <h3 style="margin-bottom:6px;font-size:1.1rem;">Помогите улучшить ArtEX</h3>
        <p style="font-size:0.84rem;color:#4d6367;margin-bottom:14px;">Напишите, что было неудобно, непонятно или сработало с ошибкой — мы сразу увидим это в логах теста.</p>
        <div style="margin-bottom:10px;">
          <label style="display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px;">Тип отзыва</label>
          <select id="artex-fb-cat" style="width:100%;padding:8px 10px;border:1px solid #dbe4e6;border-radius:8px;font-size:0.88rem;">
            <option value="ux">Неудобно / непонятно (UX)</option>
            <option value="bug">Ошибка / баг</option>
            <option value="idea">Идея / пожелание</option>
          </select>
        </div>
        <div style="margin-bottom:12px;">
          <label style="display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px;">Что именно?</label>
          <textarea id="artex-fb-msg" rows="3" placeholder="Например: не сразу нашёл кнопку заказа, хотелось бы..." style="width:100%;padding:9px 10px;border:1px solid #dbe4e6;border-radius:8px;font-size:0.88rem;"></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" id="artex-fb-cancel" class="btn btn-secondary btn-sm">Отмена</button>
          <button type="button" id="artex-fb-send" class="btn btn-sm">Отправить</button>
        </div>
      </div>
    `;

    btn.onclick = () => { modal.style.display = 'flex'; };
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    document.body.appendChild(btn);
    document.body.appendChild(modal);

    document.getElementById('artex-fb-cancel').onclick = () => { modal.style.display = 'none'; };
    document.getElementById('artex-fb-send').onclick = async () => {
      const msgEl = document.getElementById('artex-fb-msg');
      const catEl = document.getElementById('artex-fb-cat');
      const sendBtn = document.getElementById('artex-fb-send');
      const text = msgEl.value.trim();
      if (text.length < 3) {
        this.toast('Напишите хотя бы пару слов', 'error');
        return;
      }
      sendBtn.disabled = true;
      try {
        await window.ArtEX_API.feedback.submit(catEl.value, text, window.location.pathname + window.location.search);
        msgEl.value = '';
        modal.style.display = 'none';
        this.toast('Спасибо! Ваш отзыв записан.', 'success');
      } catch (err) {
        this.toast(err.message || 'Не удалось отправить отзыв', 'error');
      } finally {
        sendBtn.disabled = false;
      }
    };
  }
};

window.ArtEX_Auth = Auth;
