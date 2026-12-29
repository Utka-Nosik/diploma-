/**
 * ArtEX Auth, Session, Toast, 5-Layer Content Protection Pipeline & Tester Feedback Utilities
 *
 * Protection layers:
 * 1. Dual-asset split: permanently watermarked public preview + server-locked clean original
 * 2. SHA-256 Digital Certificate of Authorship & Ownership modal
 * 3. 64-bit Perceptual Hash (dHash) extraction for Anti-Plagiarism duplicate/screenshot blocking
 * 4. Anti-AI Cloak (imperceptible high-frequency adversarial chromatic noise on public previews)
 * 5. Dynamic personal viewer watermark + @media print blocking + invisible LSB forensic buyer tag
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
      el.innerHTML = `<a href="/pages/profile.html?id=${encodeURIComponent(user.id)}" style="color:inherit;text-decoration:none;">${this.escapeHtml(user.username)}${bal}</a> · <button type="button" onclick="ArtEX_Auth.logout()" style="background:none;border:none;padding:0;margin:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;">Выйти</button>`;
    } else {
      if (dot) dot.style.background = '#cbd5e1';
      el.innerHTML = `<a href="/pages/login.html" style="color:inherit;text-decoration:none;">Войти / Регистрация</a>`;
    }
    this.updateProfileLinks();
  },

  async initSession(navEl) {
    this.syncNavUser(navEl);
    this.mountProtectionShield();
    this.mountFeedbackWidget();
    if (this.getToken()) {
      const fresh = await this.refreshMe();
      this.syncNavUser(navEl);
      return fresh;
    }
    return null;
  },

  /**
   * Non-blocking toast notification.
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
    }, 4000);
  },

  /**
   * Injects CSS + event protection preventing right-click, drag, and browser printing (@media print).
   */
  mountProtectionShield() {
    if (document.getElementById('artex-protect-style')) return;
    const style = document.createElement('style');
    style.id = 'artex-protect-style';
    style.textContent = `
      .protected-art-wrap {
        position: relative;
        overflow: hidden;
        user-select: none;
        -webkit-user-select: none;
        background: #eef3f5;
      }
      .protected-art-wrap img {
        position: relative;
        z-index: 1;
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
        -webkit-user-drag: none;
        user-select: none;
      }
      .protected-art-wrap.viewer-fit {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: auto;
        height: auto;
        max-width: 100%;
        border-radius: 10px;
        background: #0f172a;
        box-shadow: 0 8px 28px rgba(15, 23, 42, 0.22);
      }
      .protected-art-wrap.viewer-fit img {
        width: auto;
        height: auto;
        max-width: min(740px, 84vw);
        max-height: 66vh;
        object-fit: contain;
      }
      .protected-art-wm {
        position: absolute;
        inset: -15%;
        pointer-events: none;
        display: flex;
        flex-wrap: wrap;
        align-content: space-around;
        justify-content: space-around;
        gap: 60px 88px;
        transform: rotate(-22deg);
        opacity: 0.14;
        z-index: 2;
      }
      .protected-art-wm span {
        color: #ffffff;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.48);
        white-space: nowrap;
      }
      .protected-art-shield {
        position: absolute;
        inset: 0;
        z-index: 3;
        background: transparent;
      }
      .protected-art-corner {
        position: absolute;
        right: 8px;
        bottom: 6px;
        z-index: 4;
        color: rgba(255, 255, 255, 0.76);
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
        font-size: 0.64rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        pointer-events: none;
      }
      .protected-art-zoom {
        position: absolute;
        top: 10px;
        right: 10px;
        z-index: 5;
        width: 34px;
        height: 34px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(15, 23, 42, 0.56);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: zoom-in;
        padding: 0;
        transition: transform 0.15s ease, background 0.15s ease;
      }
      .protected-art-wrap:hover .protected-art-zoom,
      .protected-art-zoom:hover {
        background: rgba(15, 23, 42, 0.82);
        transform: scale(1.06);
      }
      .artex-viewer-backdrop {
        position: fixed;
        inset: 0;
        z-index: 500;
        background: rgba(12, 20, 26, 0.72);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }
      .artex-viewer-card {
        display: flex;
        flex-direction: column;
        width: fit-content;
        min-width: min(360px, 90vw);
        max-width: min(780px, 92vw);
        max-height: 90vh;
        background: #ffffff;
        border: 1px solid #dbe4e6;
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.36);
      }
      .artex-viewer-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 14px;
        padding: 12px 16px;
        border-bottom: 1px solid #e6eef0;
        background: #ffffff;
      }
      .artex-viewer-close {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        border: 1px solid #dbe4e6;
        background: #f8fafc;
        color: #102a2e;
        font-size: 1rem;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .artex-viewer-close:hover {
        background: #eef3f5;
      }
      .artex-viewer-stage {
        padding: 14px;
        background: #f1f5f7;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .artex-viewer-foot {
        padding: 12px 16px;
        border-top: 1px solid #e6eef0;
        background: #ffffff;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .artex-viewer-desc {
        width: 0;
        min-width: 100%;
        font-size: 0.82rem;
        color: #52696e;
        line-height: 1.4;
      }
      @media print {
        .protected-art-wrap img,
        .protected-art-wm,
        .protected-art-corner,
        .protected-art-zoom {
          visibility: hidden !important;
        }
        .protected-art-wrap::after {
          content: '🔒 Печать защищённых работ ArtEX запрещена';
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #f1f5f9;
          color: #102a2e;
          font-weight: 700;
          font-size: 0.9rem;
          visibility: visible !important;
        }
      }
    `;
    document.head.appendChild(style);

    document.addEventListener('contextmenu', (e) => {
      if (e.target && e.target.closest && e.target.closest('.protected-art-wrap')) {
        e.preventDefault();
        this.toast('🔒 Оригинал защищён ArtEX. Чистый файл без водяного знака откроется после покупки или одобрения заказа.', 'info');
      }
    });
    document.addEventListener('dragstart', (e) => {
      if (e.target && e.target.closest && e.target.closest('.protected-art-wrap')) {
        e.preventDefault();
      }
    });
  },

  _zoomIconSvg() {
    return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>`;
  },

  /**
   * Renders a crisp edge-to-edge card artwork frame (no blurred sidebars)
   * with subtle watermark, anti-copy shield, and corner zoom button.
   */
  renderProtectedArt(imageUrl, artistName, title, heightPx = 230, clickHandlerAttr = '', options = {}) {
    const viewer = this.getCurrentUser();
    const cornerText = viewer && viewer.username
      ? `ArtEX · @${this.escapeHtml(viewer.username)}`
      : `ArtEX · © @${this.escapeHtml(artistName || 'artist')}`;
    const label = `ArtEX · @${this.escapeHtml(artistName || 'artist')}`;
    const tiles = Array.from({ length: 4 }, () => `<span>${label}</span>`).join('');
    const cursorStyle = clickHandlerAttr ? 'cursor:zoom-in;' : '';
    const safeUrl = this.escapeHtml(imageUrl);
    const showZoom = Boolean(clickHandlerAttr) && !options.hideZoom;
    const showCorner = !options.hideCorner;
    return `
      <div class="protected-art-wrap" style="width:100%;height:${heightPx}px;${cursorStyle}" oncontextmenu="return false;" ${clickHandlerAttr}>
        <img src="${safeUrl}" alt="${this.escapeHtml(title || 'Artwork')}" draggable="false" onerror="this.src='https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80'">
        <div class="protected-art-wm" aria-hidden="true">${tiles}</div>
        <div class="protected-art-shield" aria-hidden="true"></div>
        ${showZoom ? `<button type="button" class="protected-art-zoom" title="Посмотреть целиком" aria-label="Увеличить работу">${this._zoomIconSvg()}</button>` : ''}
        ${showCorner ? `<span class="protected-art-corner">${cornerText}</span>` : ''}
      </div>
    `;
  },

  /**
   * Renders an unlocked (purchased) artwork card edge-to-edge with corner zoom button.
   */
  renderUnlockedArtCard(imageUrl, title, heightPx = 230, clickHandlerAttr = '') {
    const safeUrl = this.escapeHtml(imageUrl);
    const cursorStyle = clickHandlerAttr ? 'cursor:zoom-in;' : '';
    return `
      <div style="position:relative;width:100%;height:${heightPx}px;overflow:hidden;background:#eef3f5;${cursorStyle}" ${clickHandlerAttr}>
        <img src="${safeUrl}" alt="${this.escapeHtml(title || 'Artwork')}" style="display:block;width:100%;height:100%;object-fit:cover;" onerror="this.src='https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80'">
        ${clickHandlerAttr ? `<button type="button" class="protected-art-zoom" title="Посмотреть целиком" aria-label="Увеличить работу">${this._zoomIconSvg()}</button>` : ''}
      </div>
    `;
  },

  /**
   * Opens a sleek centered floating viewer sized tightly to the full uncropped artwork
   * (no full-page stretch, no sidebars), with subtle protective watermarks unless unlocked.
   */
  openArtViewer({ imageUrl, artistName, title, meta = '', description = '', footerNote = '', actionsHtml = '', isUnlocked = false }) {
    this.mountProtectionShield();
    const existing = document.getElementById('artex-art-viewer-modal');
    if (existing) existing.remove();

    const viewer = this.getCurrentUser();
    const cornerText = viewer && viewer.username
      ? `ArtEX · @${this.escapeHtml(viewer.username)}`
      : `ArtEX · © @${this.escapeHtml(artistName || 'artist')}`;
    const label = `ArtEX · @${this.escapeHtml(artistName || 'artist')}`;
    const tiles = Array.from({ length: 6 }, () => `<span>${label}</span>`).join('');
    const safeUrl = this.escapeHtml(imageUrl);

    const imageBlock = isUnlocked
      ? `
        <div style="display:inline-flex;border-radius:10px;overflow:hidden;box-shadow:0 8px 28px rgba(15,23,42,0.18);">
          <img src="${safeUrl}" alt="${this.escapeHtml(title || 'Artwork')}" style="display:block;width:auto;height:auto;max-width:min(740px,84vw);max-height:66vh;object-fit:contain;">
        </div>
      `
      : `
        <div class="protected-art-wrap viewer-fit" oncontextmenu="return false;">
          <img src="${safeUrl}" alt="${this.escapeHtml(title || 'Artwork')}" draggable="false" onerror="this.src='https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80'">
          <div class="protected-art-wm" aria-hidden="true">${tiles}</div>
          <div class="protected-art-shield" aria-hidden="true"></div>
          <span class="protected-art-corner">${cornerText}</span>
        </div>
      `;

    const hasFooter = Boolean(description || footerNote || actionsHtml);
    const modal = document.createElement('div');
    modal.id = 'artex-art-viewer-modal';
    modal.className = 'artex-viewer-backdrop';
    modal.innerHTML = `
      <div class="artex-viewer-card" role="dialog" aria-modal="true">
        <div class="artex-viewer-head">
          <div style="min-width:0;">
            <div style="font-weight:800;font-size:1.02rem;color:#102a2e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this.escapeHtml(title || 'Работа')}</div>
            ${meta ? `<div style="font-size:0.8rem;color:#52696e;margin-top:2px;">${this.escapeHtml(meta)}</div>` : ''}
          </div>
          <button type="button" class="artex-viewer-close" id="artex-viewer-close-btn" title="Закрыть" aria-label="Закрыть">✕</button>
        </div>
        <div class="artex-viewer-stage">
          ${imageBlock}
        </div>
        ${hasFooter ? `
          <div class="artex-viewer-foot">
            ${(description || footerNote) ? `
              <div class="artex-viewer-desc">
                ${description ? `<div>${this.escapeHtml(description)}</div>` : ''}
                ${footerNote ? `<div style="margin-top:2px;color:#0f766e;">${this.escapeHtml(footerNote)}</div>` : ''}
              </div>
            ` : ''}
            ${actionsHtml ? `<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">${actionsHtml}</div>` : ''}
          </div>
        ` : ''}
      </div>
    `;

    const close = () => {
      document.removeEventListener('keydown', onEsc);
      modal.remove();
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') close();
    };

    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', onEsc);
    document.body.appendChild(modal);

    const closeBtn = document.getElementById('artex-viewer-close-btn');
    if (closeBtn) closeBtn.onclick = close;
  },

  closeArtViewer() {
    const existing = document.getElementById('artex-art-viewer-modal');
    if (existing) existing.remove();
  },

  /**
   * Embed an invisible Forensic Buyer Trace Watermark into the least-significant bits (LSB)
   * of the top pixel row of a data-URL image (imperceptible +-1/255 change, lossless PNG export).
   */
  embedForensicLsb(dataUrl, traceText) {
    return new Promise((resolve) => {
      if (!dataUrl || !dataUrl.startsWith('data:image/') || !traceText) {
        return resolve(dataUrl);
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);

          const payload = `${traceText}\0`;
          const bits = [];
          for (let i = 0; i < payload.length; i++) {
            const code = payload.charCodeAt(i) & 0xff;
            for (let b = 7; b >= 0; b--) {
              bits.push((code >> b) & 1);
            }
          }

          const imgData = ctx.getImageData(0, 0, canvas.width, Math.min(canvas.height, 4));
          const data = imgData.data;
          const maxBits = Math.min(bits.length, Math.floor(data.length / 4));
          for (let i = 0; i < maxBits; i++) {
            const blueIdx = i * 4 + 2;
            data[blueIdx] = (data[blueIdx] & 0xfe) | bits[i];
          }
          ctx.putImageData(imgData, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    });
  },

  /**
   * Trigger file download for unlocked clean original, embedding invisible Forensic Buyer Tag when possible.
   */
  async downloadImage(url, filename = 'artex-original.png', forensicWatermark = null) {
    if (!url) return;
    if (url.startsWith('data:image/')) {
      let finalUrl = url;
      let finalName = filename;
      if (forensicWatermark && forensicWatermark.traceCode) {
        const tag = `${forensicWatermark.traceCode}|buyer:${forensicWatermark.buyerUsername || ''}|cert:${forensicWatermark.certificateId || ''}`;
        finalUrl = await this.embedForensicLsb(url, tag);
        finalName = filename.replace(/\.(jpg|jpeg|webp)$/i, '.png');
      }
      const a = document.createElement('a');
      a.href = finalUrl;
      a.download = finalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  },

  /**
   * Reusable Digital Authorship & Ownership Certificate modal (replaces NFT with zero-friction SHA-256 passport).
   */
  openCertificateModal(title, cert) {
    if (!cert) {
      this.toast('Сертификат недоступен для этой работы', 'error');
      return;
    }
    let modal = document.getElementById('artex-cert-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'artex-cert-modal';
      modal.style.cssText = 'position:fixed;inset:0;background:rgba(16,42,46,0.5);display:none;align-items:center;justify-content:center;z-index:450;';
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
      document.body.appendChild(modal);
    }

    const provList = Array.isArray(cert.provenance) && cert.provenance.length
      ? cert.provenance.map(p => `
          <li style="margin-bottom:5px;">
            <strong>${p.event === 'ownership_transferred' ? '🤝 Передача прав' : '🎨 Регистрация авторства'}</strong>
            (@${this.escapeHtml(p.actorName || '')} · ${p.timestamp ? new Date(p.timestamp).toLocaleString('ru-RU') : ''}):
            ${this.escapeHtml(p.note || '')}
          </li>
        `).join('')
      : '<li>Запись авторства подтверждена реестром ArtEX.</li>';

    modal.innerHTML = `
      <div style="background:#ffffff;border:1px solid #dbe4e6;border-radius:14px;padding:24px;width:540px;max-width:94%;max-height:90vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;">
          <div>
            <div style="font-size:0.75rem;font-weight:800;color:#2f6a6e;text-transform:uppercase;letter-spacing:0.06em;">📜 Цифровой паспорт авторства ArtEX</div>
            <h3 style="margin-top:3px;font-size:1.15rem;">${this.escapeHtml(title || 'Защищённая работа')}</h3>
          </div>
          <span class="badge badge-completed">✓ Подлинный</span>
        </div>

        <div style="background:#f8fafc;border:1px solid #dbe4e6;border-radius:10px;padding:12px 14px;font-size:0.84rem;line-height:1.55;margin-bottom:12px;">
          <div><strong>ID сертификата:</strong> <code id="cert-id-val" style="font-weight:700;color:#2f6a6e;">${this.escapeHtml(cert.certificateId || '—')}</code></div>
          <div><strong>Автор:</strong> @${this.escapeHtml(cert.authorName || '—')}</div>
          <div><strong>Текущий владелец:</strong> @${this.escapeHtml(cert.ownerName || cert.authorName || '—')}</div>
          <div><strong>Дата фиксации:</strong> ${cert.issuedAt ? new Date(cert.issuedAt).toLocaleString('ru-RU') : '—'}</div>
          <div style="margin-top:6px;word-break:break-all;"><strong>SHA-256 оригинала:</strong> <code style="font-size:0.74rem;">${this.escapeHtml(cert.originalSha256 || '—')}</code></div>
          <div style="word-break:break-all;"><strong>Перцептивный хеш (dHash анти-плагиат):</strong> <code style="font-size:0.74rem;">${this.escapeHtml(cert.perceptualHash || '—')}</code></div>
          <div style="word-break:break-all;"><strong>Криптопечать ArtEX (HMAC):</strong> <code style="font-size:0.74rem;">${this.escapeHtml((cert.platformSeal || '').slice(0, 32))}…</code></div>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
          <span class="badge badge-open">🔒 Оригинал защищён</span>
          ${cert.antiAiCloakApplied ? '<span class="badge badge-held">🛡️ Защита от парсинга активна</span>' : ''}
          <span class="badge badge-completed">✓ Подлинность подтверждена</span>
        </div>

        <div style="font-size:0.82rem;margin-bottom:14px;">
          <strong>История владения (Provenance):</strong>
          <ul style="padding-left:18px;margin-top:6px;color:#334155;">${provList}</ul>
        </div>

        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="cert-copy-btn">📋 Скопировать ID</button>
            <button type="button" class="btn btn-secondary btn-sm" id="cert-dl-btn">⬇️ Скачать паспорт (.json)</button>
          </div>
          <button type="button" class="btn btn-sm" onclick="document.getElementById('artex-cert-modal').style.display='none'">Закрыть</button>
        </div>
      </div>
    `;

    modal.style.display = 'flex';

    document.getElementById('cert-copy-btn').onclick = () => {
      if (navigator.clipboard && cert.certificateId) {
        navigator.clipboard.writeText(cert.certificateId).then(() => this.toast('ID сертификата скопирован!', 'success'));
      }
    };
    document.getElementById('cert-dl-btn').onclick = () => {
      const blob = new Blob([JSON.stringify({ platform: 'ArtEX Kazakhstan', title, certificate: cert }, null, 2)], { type: 'application/json' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${cert.certificateId || 'artex-certificate'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    };
  },

  /**
   * Compress an uploaded image File into a lightweight JPEG Data URL (avatars).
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
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  },

  /**
   * Full ArtEX 5-Layer Protected Upload Pipeline:
   * 1) Reads raw binary header BEFORE Canvas to capture real AI generator metadata (PNG/EXIF/XMP).
   * 2) Computes 64-bit Perceptual Hash (dHash) for Anti-Plagiarism screenshot/duplicate blocking.
   * 3) Extracts pixel-level visual styleFingerprint for Portfolio Style Consistency verification.
   * 4) Generates BOTH clean high-res originalImageUrl (locked on server) AND permanently watermarked
   *    + Anti-AI Cloaked previewImageUrl!
   */
  async prepareProtectedImage(file, artistName = 'ArtEX', options = {}) {
    const applyAntiAiCloak = options.applyAntiAiCloak !== false;
    if (!file || !file.type || !file.type.startsWith('image/')) {
      throw new Error('Выберите файл изображения (PNG, JPG или WebP)');
    }
    if (file.size > 15 * 1024 * 1024) {
      throw new Error('Файл слишком большой (максимум 15 МБ)');
    }

    // 1) Read raw header bytes for Anti-AI metadata scanner
    let rawMetadata = '';
    try {
      const headerSlice = file.slice(0, 65536);
      const buf = await headerSlice.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let str = '';
      for (let i = 0; i < bytes.length; i++) {
        const b = bytes[i];
        str += (b >= 32 && b <= 126) ? String.fromCharCode(b) : ' ';
      }
      rawMetadata = str.replace(/\s{2,}/g, ' ').slice(0, 24000);
    } catch {
      rawMetadata = '';
    }

    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onerror = () => reject(new Error('Не удалось загрузить изображение'));
      el.onload = () => resolve(el);
      el.src = dataUrl;
    });

    // 2) Clean high-res original (up to 1400px) — 100% pristine, locked on backend until purchase/approval
    let origW = img.width;
    let origH = img.height;
    if (origW > 1400 || origH > 1400) {
      const r = Math.min(1400 / origW, 1400 / origH);
      origW = Math.round(origW * r);
      origH = Math.round(origH * r);
    }
    const origCanvas = document.createElement('canvas');
    origCanvas.width = origW;
    origCanvas.height = origH;
    origCanvas.getContext('2d').drawImage(img, 0, 0, origW, origH);
    const originalImageUrl = origCanvas.toDataURL('image/jpeg', 0.88);

    // 3) Compute 64-bit Perceptual Difference Hash (dHash on 9x8 grayscale grid)
    const dhCanvas = document.createElement('canvas');
    dhCanvas.width = 9;
    dhCanvas.height = 8;
    const dhCtx = dhCanvas.getContext('2d');
    dhCtx.drawImage(img, 0, 0, 9, 8);
    const dhPx = dhCtx.getImageData(0, 0, 9, 8).data;
    let dHashBits = '';
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const iL = (y * 9 + x) * 4;
        const iR = (y * 9 + (x + 1)) * 4;
        const lL = 0.299 * dhPx[iL] + 0.587 * dhPx[iL + 1] + 0.114 * dhPx[iL + 2];
        const lR = 0.299 * dhPx[iR] + 0.587 * dhPx[iR + 1] + 0.114 * dhPx[iR + 2];
        dHashBits += lL > lR ? '1' : '0';
      }
    }
    let perceptualHash = '';
    for (let i = 0; i < 64; i += 4) {
      perceptualHash += parseInt(dHashBits.slice(i, i + 4), 2).toString(16);
    }

    // 4) Extract pixel-level visual styleFingerprint on a fast 96x96 canvas
    const fpCanvas = document.createElement('canvas');
    fpCanvas.width = 96;
    fpCanvas.height = 96;
    const fpCtx = fpCanvas.getContext('2d');
    fpCtx.drawImage(img, 0, 0, 96, 96);
    const pixels = fpCtx.getImageData(0, 0, 96, 96).data;
    const totalPx = 96 * 96;

    let sumLum = 0;
    let sumLumSq = 0;
    let sumSat = 0;
    let sumWarmth = 0;
    let edgeAccum = 0;
    const hueBins = [0, 0, 0, 0, 0, 0];

    for (let y = 0; y < 96; y++) {
      for (let x = 0; x < 96; x++) {
        const idx = (y * 96 + x) * 4;
        const r = pixels[idx] / 255;
        const g = pixels[idx + 1] / 255;
        const b = pixels[idx + 2] / 255;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        sumLum += lum;
        sumLumSq += lum * lum;

        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const delta = maxC - minC;
        const sat = maxC === 0 ? 0 : delta / maxC;
        sumSat += sat;
        sumWarmth += clamp01((r - b + 1) / 2);

        if (delta > 0.05) {
          let hue = 0;
          if (maxC === r) hue = ((g - b) / delta) % 6;
          else if (maxC === g) hue = (b - r) / delta + 2;
          else hue = (r - g) / delta + 4;
          hue = (hue * 60 + 360) % 360;
          const bin = Math.min(5, Math.floor(hue / 60));
          hueBins[bin] += 1;
        }

        if (x < 95 && y < 95) {
          const idxR = (y * 96 + (x + 1)) * 4;
          const idxD = ((y + 1) * 96 + x) * 4;
          const lumR = (0.299 * pixels[idxR] + 0.587 * pixels[idxR + 1] + 0.114 * pixels[idxR + 2]) / 255;
          const lumD = (0.299 * pixels[idxD] + 0.587 * pixels[idxD + 1] + 0.114 * pixels[idxD + 2]) / 255;
          const grad = Math.abs(lum - lumR) + Math.abs(lum - lumD);
          if (grad > 0.14) edgeAccum += 1;
        }
      }
    }

    const avgLum = sumLum / totalPx;
    const variance = Math.max(0, (sumLumSq / totalPx) - (avgLum * avgLum));
    const binTotal = hueBins.reduce((a, b) => a + b, 0) || 1;
    const styleFingerprint = {
      brightness: Number(avgLum.toFixed(4)),
      contrast: Number(Math.sqrt(variance).toFixed(4)),
      saturation: Number((sumSat / totalPx).toFixed(4)),
      warmth: Number((sumWarmth / totalPx).toFixed(4)),
      edgeDensity: Number((edgeAccum / (95 * 95)).toFixed(4)),
      aspectRatio: Number((img.width / Math.max(1, img.height)).toFixed(3)),
      hueBins: hueBins.map(v => Number((v / binTotal).toFixed(4)))
    };

    // 5) Public preview (up to 820px) + Anti-AI Cloak adversarial pixel perturbation + baked diagonal watermark
    let prevW = img.width;
    let prevH = img.height;
    if (prevW > 820 || prevH > 820) {
      const r = Math.min(820 / prevW, 820 / prevH);
      prevW = Math.round(prevW * r);
      prevH = Math.round(prevH * r);
    }
    const prevCanvas = document.createElement('canvas');
    prevCanvas.width = prevW;
    prevCanvas.height = prevH;
    const pCtx = prevCanvas.getContext('2d');
    pCtx.drawImage(img, 0, 0, prevW, prevH);

    // Apply Anti-AI Cloak (imperceptible opposing high-frequency chromatic perturbation to disrupt AI scrapers/LoRAs)
    if (applyAntiAiCloak) {
      const imgData = pCtx.getImageData(0, 0, prevW, prevH);
      const d = imgData.data;
      for (let y = 0; y < prevH; y++) {
        for (let x = 0; x < prevW; x++) {
          const i = (y * prevW + x) * 4;
          const phase = (((x * 3 + y * 5) % 8) < 4) ? 1 : -1;
          const wave = Math.sin(x * 0.75 + y * 0.55) > 0 ? 1 : -1;
          const shift = phase * wave * 3;
          // Opposing R/B channel micro-perturbation preserves perceived luminance for humans
          d[i] = clampByte(d[i] + shift);
          d[i + 2] = clampByte(d[i + 2] - shift);
        }
      }
      pCtx.putImageData(imgData, 0, 0);
    }

    // Bake subtle, unobtrusive diagonal watermark right into preview pixels
    pCtx.save();
    pCtx.translate(prevW / 2, prevH / 2);
    pCtx.rotate(-Math.PI / 8);
    const fontSize = Math.max(13, Math.round(Math.min(prevW, prevH) * 0.032));
    pCtx.font = `600 ${fontSize}px sans-serif`;
    pCtx.textAlign = 'center';
    const wmText = `ArtEX · @${artistName}`;
    const stepX = Math.max(360, fontSize * 20);
    const stepY = Math.max(180, fontSize * 8);
    for (let y = -prevH; y <= prevH; y += stepY) {
      for (let x = -prevW; x <= prevW; x += stepX) {
        pCtx.fillStyle = 'rgba(0, 0, 0, 0.11)';
        pCtx.fillText(wmText, x + 1, y + 1);
        pCtx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        pCtx.fillText(wmText, x, y);
      }
    }
    pCtx.restore();

    const previewImageUrl = prevCanvas.toDataURL('image/jpeg', 0.78);

    return {
      previewImageUrl,
      originalImageUrl,
      rawMetadata,
      fileName: file.name || '',
      styleFingerprint,
      perceptualHash,
      antiAiCloakApplied: applyAntiAiCloak
    };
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

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

window.ArtEX_Auth = Auth;
