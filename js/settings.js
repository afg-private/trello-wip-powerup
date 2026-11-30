/* global TrelloPowerUp, WIP */
const t = TrelloPowerUp.iframe({ appKey: window.WIP_APP.APP_KEY, appName: window.WIP_APP.APP_NAME });
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function render() {
  const [raw, lists] = await Promise.all([t.get('board', 'shared', WIP.CONFIG_KEY), t.lists('id', 'name')]);
  const config = WIP.normalizeConfig(raw);

  $('#defaultLimit').value = config.defaultLimit;
  document.querySelector(`input[name=scope][value=${config.scope}]`).checked = true;

  $('#lists').innerHTML = lists
    .map((l) => {
      const entry = config.mappedLists[l.id];
      return `<div class="list-row">
        <label><input type="checkbox" data-list="${l.id}" ${entry ? 'checked' : ''}/> ${esc(l.name)}</label>
        <input type="number" min="1" placeholder="default" data-limit="${l.id}" value="${entry && entry.limit ? entry.limit : ''}"/>
      </div>`;
    })
    .join('');
  t.sizeTo('#content');
}

$('#save').addEventListener('click', async () => {
  const mappedLists = {};
  document.querySelectorAll('input[data-list]:checked').forEach((cb) => {
    const id = cb.dataset.list;
    mappedLists[id] = { limit: document.querySelector(`input[data-limit="${id}"]`).value || null };
  });
  await WIP.saveConfig(t, {
    defaultLimit: $('#defaultLimit').value,
    scope: document.querySelector('input[name=scope]:checked').value,
    mappedLists,
  });
  await t.alert({ message: 'WIP limits saved ✔', duration: 4, display: 'success' });
  t.closePopup();
});

render().catch((err) => {
  console.error(err);
  $('#lists').innerHTML = `<div class="banner red">Could not load the board lists: ${esc(err && err.message)}</div>`;
  t.sizeTo('#content');
});
