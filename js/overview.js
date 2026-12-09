const t = TrelloPowerUp.iframe({ appKey: WIP_APP.APP_KEY, appName: WIP_APP.APP_NAME });
(async () => {
  const [{ config, load, members }, lists] = await Promise.all([
    WIP.loadBoardState(t, { fresh: true }),
    t.lists('id', 'name'),
  ]);
  const mapped = lists.filter((l) => WIP.isMapped(config, l.id));
  const root = document.getElementById('content');
  if (!mapped.length) {
    root.innerHTML = '<div class="banner blue">No tracked lists yet. Open the Power-Up settings to choose which lists to track.</div>';
    return t.sizeTo('#content');
  }
  const cols = config.scope === 'total' ? [{ id: mapped[0].id, name: `Total (${mapped.length} lists)` }] : mapped;
  const rows = members
    .map((m) => ({ m, s: cols.map((c) => WIP.statusFor(config, load, m.id, c.id)) }))
    .sort((a, b) => b.s.reduce((x, s) => x + s.count, 0) - a.s.reduce((x, s) => x + s.count, 0));
  root.innerHTML = `<table class="grid">
    <tr><th>Person</th>${cols.map((c) => `<th>${UI.esc(c.name)}</th>`).join('')}</tr>
    ${rows.map(({ m, s }) => `<tr><td>${UI.esc(m.fullName || m.username)}</td>${s.map((x) => `<td>${UI.statusPill(x)}</td>`).join('')}</tr>`).join('')}
  </table>`;
  t.sizeTo('#content');
})().catch((err) => {
  console.error(err);
  document.getElementById('content').innerHTML =
    `<div class="banner red">Something went wrong loading this view.<br><span class="muted">${UI.esc(err && err.message)}</span></div>`;
  t.sizeTo('#content');
});
