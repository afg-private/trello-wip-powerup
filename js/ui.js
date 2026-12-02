/* Small rendering helpers shared by popups. */
window.UI = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  const initials = (m) => (m.initials || m.fullName || m.username || '?').slice(0, 2).toUpperCase();

  const avatar = (m) =>
    m.avatar
      ? // Power-Up member objects carry a full image URL (…/170.png); older REST data carries a base URL.
        `<img src="${esc(/\.(png|jpe?g|gif|webp)$/i.test(m.avatar) ? m.avatar : `${m.avatar}/50.png`)}" alt=""
              onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'avatar',textContent:${esc(JSON.stringify(initials(m)))}}))">`
      : `<span class="avatar">${esc(initials(m))}</span>`;

  const statusPill = (s) => {
    if (!s) return '<span class="pill">no limit</span>';
    const cls = s.over ? 'red' : s.atLimit ? 'yellow' : '';
    return `<span class="pill ${cls}">${s.count}/${s.limit}</span>`;
  };

  const memberRow = (m, status, { action = '', hint = '', disabled = false } = {}) => `
    <div class="member ${action && !disabled ? 'clickable' : ''} ${disabled ? 'disabled' : ''}"
         ${action && !disabled ? `data-action="${action}" data-member="${m.id}"` : ''}>
      ${avatar(m)}
      <span class="name">${esc(m.fullName || m.username)}${hint ? `<br><span class="muted">${esc(hint)}</span>` : ''}</span>
      ${statusPill(status)}
    </div>`;

  return { esc, avatar, statusPill, memberRow };
})();
