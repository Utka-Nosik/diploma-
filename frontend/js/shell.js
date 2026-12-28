// Builds the side rail and top bar in place of the old .navbar.
// Include right after </header>, before the other scripts.
(() => {
  const old = document.querySelector('.navbar');
  if (!old) return;

  let storedUser = null;
  try {
    if (localStorage.getItem('artex_token')) {
      const raw = localStorage.getItem('artex_user');
      storedUser = raw ? JSON.parse(raw) : null;
    }
  } catch {
    storedUser = null;
  }

  const profileHref = storedUser && storedUser.id
    ? `/pages/profile.html?id=${encodeURIComponent(storedUser.id)}`
    : '/pages/login.html';

  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const items = [
    ['/index.html', 'Галерея', 'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5', false],
    ['/pages/users.html', 'Художники', 'M5 8a4 4 0 108 0 4 4 0 10-8 0M2 21a7 7 0 0114 0M16 4a4 4 0 010 8M18 15a6 6 0 014 6', false],
    ['/pages/chats.html', 'Сделки и чаты', 'M3 4h18v13H10l-5 4v-4H3zM7 9h10M7 13h6', false],
    [profileHref, 'Мой профиль', 'M8 8a4 4 0 108 0 4 4 0 10-8 0M4 21a8 7 0 0116 0', true]
  ];
  const here = location.pathname === '/' ? '/index.html' : location.pathname;

  const rail = document.createElement('nav');
  rail.className = 'rail';
  rail.setAttribute('aria-label', 'Разделы');
  rail.innerHTML = `<a class="rail-brand" href="/index.html"><img class="brand-mark" src="/assets/icons/logo.png" alt=""><span class="rail-label">ArtEX</span></a>` +
    items.map(([href, name, d, isProfile]) => {
      const active = isProfile ? here === '/pages/profile.html' : href.startsWith(here);
      return `<a href="${href}" ${isProfile ? 'data-profile-link="1"' : ''} ${active ? 'class="active" aria-current="page"' : ''}>${icon(d)}<span class="rail-label">${name}</span></a>`;
    }).join('');

  const bar = document.createElement('header');
  bar.className = 'topbar';
  bar.innerHTML = `<span class="topbar-title">ArtEX</span><div class="topbar-user"></div>`;
  const user = bar.querySelector('.topbar-user');
  // Move the existing element so ids like #nav-user keep working.
  const pill = old.querySelector('.user-link, .user-pill');
  if (pill) user.append(pill);
  user.insertAdjacentHTML('beforeend',
    `<a class="avatar" href="${profileHref}" data-profile-link="1" aria-label="Мой профиль">${icon(items[3][2])}</a>`);

  old.replaceWith(bar);
  document.body.prepend(rail);
  document.body.classList.add('has-shell');

  // Keep the rail open across a page change until the pointer leaves it.
  if (sessionStorage.getItem('railOpen')) {
    sessionStorage.removeItem('railOpen');
    rail.classList.add('open', 'no-anim');
  }
  rail.addEventListener('click', (e) => {
    if (e.detail && e.target.closest('a')) sessionStorage.setItem('railOpen', '1');
  });
  rail.addEventListener('pointerleave', () => {
    rail.classList.remove('open', 'no-anim');
    if (rail.contains(document.activeElement)) document.activeElement.blur();
  });
})();
