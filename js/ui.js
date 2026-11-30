/* Small rendering helpers shared by popups. */
window.UI = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  const avatar = (m) =>
    m.avatar
      ? `<img src="${esc(m.avatar)}/30.png" alt="">`
      : `<span class="avatar">${esc((m.initials || m.fullName || '?').slice(0, 2).toUpperCase())}</span>`;

  const statusPill = (s) => {
    if (!s) return '<span class="pill">sem limite</span>';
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
