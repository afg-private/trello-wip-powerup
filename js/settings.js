/* global TrelloPowerUp, WIP */
const t = TrelloPowerUp.iframe({ appKey: window.WIP_APP.APP_KEY, appName: window.WIP_APP.APP_NAME });
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Only board members can change the shared settings; everyone else gets a read-only view.
const canEdit = (() => {
  try { return t.memberCanWriteToModel('board'); } catch (e) { return false; }
})();

const scope = () => document.querySelector('input[name=scope]:checked').value;

/** Keeps the list rows in sync with the chosen mode, default limit and checkboxes. */
function syncUi() {
  const total = scope() === 'total';
  const def = $('#defaultLimit').value || '2';
  document.body.classList.toggle('mode-total', total);
  $('#listsHint').textContent = total
    ? `Check the lists to count. Each person can hold ${def} card(s) across all of them.`
    : 'Check the lists to limit. Leave the number empty to use the default limit.';
  document.querySelectorAll('input[data-limit]').forEach((input) => {
    const checked = document.querySelector(`input[data-list="${input.dataset.limit}"]`).checked;
    input.placeholder = def;
    input.disabled = !checked || !canEdit;
  });
  t.sizeTo('#content');
}

async function render() {
  const [raw, lists] = await Promise.all([t.get('board', 'shared', WIP.CONFIG_KEY), t.lists('id', 'name')]);
  const config = WIP.normalizeConfig(raw);

  $('#defaultLimit').value = config.defaultLimit;
  document.querySelector(`input[name=scope][value=${config.scope}]`).checked = true;

  $('#lists').innerHTML = lists.length
    ? lists
        .map((l) => {
          const entry = config.mappedLists[l.id];
          return `<div class="list-row">
            <label title="${esc(l.name)}">
              <input type="checkbox" data-list="${esc(l.id)}" ${entry ? 'checked' : ''}/>
              <span class="list-name">${esc(l.name)}</span>
            </label>
            <input type="number" class="num limit" min="1" inputmode="numeric" aria-label="Limit for ${esc(l.name)}"
              data-limit="${esc(l.id)}" value="${entry && entry.limit ? entry.limit : ''}"/>
          </div>`;
        })
        .join('')
    : '<p class="muted">This board has no open lists yet.</p>';
  if (!canEdit) {
    document.querySelectorAll('#content input').forEach((i) => { i.disabled = true; });
    $('#save').hidden = true;
    $('#readonly').hidden = false;
  }
  syncUi();
}

document.addEventListener('input', syncUi);
document.addEventListener('change', syncUi);

$('#save').addEventListener('click', async () => {
  if (!canEdit) return;
  const mappedLists = {};
  document.querySelectorAll('input[data-list]:checked').forEach((cb) => {
    const id = cb.dataset.list;
    mappedLists[id] = { limit: document.querySelector(`input[data-limit="${id}"]`).value || null };
  });
  $('#save').disabled = true;
  try {
    await WIP.saveConfig(t, { defaultLimit: $('#defaultLimit').value, scope: scope(), mappedLists });
    await t.alert({ message: 'WIP limits saved ✔', duration: 4, display: 'success' });
    t.closePopup();
  } catch (err) {
    console.error(err);
    $('#save').disabled = false;
    await t.alert({ message: 'Could not save the settings. Please try again.', duration: 6, display: 'error' });
  }
});

render().catch((err) => {
  console.error(err);
  $('#lists').innerHTML = `<div class="banner red">Could not load the board lists: ${esc(err && err.message)}</div>`;
  t.sizeTo('#content');
});
