/* global TrelloPowerUp, WIP, UI */
const { APP_KEY, APP_NAME } = window.WIP_APP;
const t = TrelloPowerUp.iframe({ appKey: APP_KEY, appName: APP_NAME });
const root = document.getElementById('content');
let busy = false;

async function trelloApi(method, path) {
  const token = await t.getRestApi().getToken();
  const res = await fetch(`https://api.trello.com/1${path}`, {
    method,
    headers: { Authorization: `OAuth oauth_consumer_key="${APP_KEY}", oauth_token="${token}"` },
  });
  if (!res.ok) {
    const err = new Error(`Trello API ${res.status}: ${(await res.text()).slice(0, 120)}`);
    err.status = res.status;
    if (res.status === 401) {
      // Token expired, revoked, or issued for a different API key (e.g. after the key changed):
      // drop it so the popup shows "Authorize" again instead of failing on every click.
      try { await t.getRestApi().clearToken(); } catch (e) { console.warn(e); }
    }
    throw err;
  }
  return res;
}

const keyMissing = !APP_KEY || APP_KEY.startsWith('YOUR_');

async function isAuthorized() {
  if (keyMissing) return false;
  try { return await t.getRestApi().isAuthorized(); } catch (e) { console.warn(e); return false; }
}

// Visitors of public boards, observers and non-members cannot change card members.
const canEdit = (() => {
  try { return t.memberCanWriteToModel('card'); } catch (e) { return false; }
})();

async function render() {
  const authorized = canEdit && (await isAuthorized());
  const state = await WIP.loadBoardState(t, { fresh: true });
  const card = await t.card('id', 'idList', 'members');
  const { config, load, members } = state;
  const mapped = WIP.isMapped(config, card.idList);
  const assignedIds = card.members.map((m) => m.id);
  const status = (m) => WIP.statusFor(config, load, m.id, card.idList);

  let html = '';

  if (!canEdit) {
    html += `<div class="banner blue">You can view the WIP status here, but only board members
      who can edit this card can change who is assigned.</div>`;
  } else if (keyMissing) {
    html += `<div class="banner yellow">API key not configured: set <code>APP_KEY</code> in <code>js/config.js</code>
      to enable reassigning. Suggestions below still work.</div>`;
  } else if (!authorized) {
    html += `<div class="banner blue">To assign people from here, authorize the Power-Up once.
      <br><button id="authorize" class="mod-primary">Authorize</button></div>`;
  }

  if (!mapped) {
    html += `<div class="banner blue">This list has no WIP limit configured.</div>`;
  }

  // 1) Alert: someone on this card already reached / exceeded the limit
  const alerts = WIP.cardAlerts(config, load, card);
  const suggested = mapped ? WIP.suggestions(config, load, members, card.idList, assignedIds) : [];
  alerts.forEach(({ member, status: s }) => {
    const options = suggested.slice(0, 3);
    html += `<div class="banner ${s.over ? 'red' : 'yellow'}">
      <strong>${UI.esc(member.fullName)}</strong> ${s.over ? 'is OVER the limit' : 'has reached the limit'} (${s.count}/${s.limit}).
      ${options.length
        ? `<br>Reassign this card to:
           <div class="redistribute">${options
             .map((o) => `<button class="mod-primary" ${authorized ? '' : 'disabled'}
                 data-action="reassign" data-from="${member.id}" data-member="${o.member.id}">
                 ${UI.esc(WIP.firstName(o.member))} (${o.status.count}/${o.status.limit})</button>`)
             .join('')}</div>`
        : '<br>Nobody on the team has free capacity right now.'}
    </div>`;
  });

  // 2) Assigned to this card
  html += `<div class="section-title">On this card</div>`;
  html += card.members.length
    ? card.members.map((m) => UI.memberRow(m, status(m), { action: authorized ? 'remove' : '', hint: authorized ? 'click to remove' : '' })).join('')
    : `<p class="muted">Nobody assigned.</p>`;

  // 3) Suggested people (have capacity) and people at limit
  const others = members.filter((m) => !assignedIds.includes(m.id));
  const withCapacity = mapped ? suggested.map((s) => s.member) : others;
  const full = others.filter((m) => !withCapacity.includes(m));

  html += `<div class="section-title">${mapped ? 'Suggested (with capacity)' : 'Team'}</div>`;
  html += withCapacity.length
    ? withCapacity.map((m) => UI.memberRow(m, status(m), { action: authorized ? 'add' : '' })).join('')
    : `<p class="muted">The whole team is at the limit in this list.</p>`;

  if (full.length) {
    html += `<div class="section-title">At the limit</div>`;
    html += full.map((m) => UI.memberRow(m, status(m), { disabled: true, hint: 'limit reached' })).join('');
  }

  root.innerHTML = html;
  t.sizeTo('#content');
}

root.addEventListener('click', async (e) => {
  if (e.target.id === 'authorize') {
    try {
      await t.getRestApi().authorize({ scope: 'read,write', expiration: 'never' });
    } catch (err) {
      console.warn('Authorization cancelled or failed', err);
    }
    return safeRender();
  }
  const row = e.target.closest('[data-action]');
  if (!row || busy) return;
  busy = true;
  const memberId = row.dataset.member;
  try {
    const card = await t.card('id', 'idList');
    if (row.dataset.action === 'reassign') {
      // Move the card from the overloaded person to someone with capacity
      const { config, load } = await WIP.loadBoardState(t, { fresh: true });
      const s = WIP.statusFor(config, load, memberId, card.idList);
      if (s && s.atLimit) {
        await t.alert({ message: `This person has just reached the limit (${s.count}/${s.limit}). Pick someone else.`, display: 'warning', duration: 5 });
      } else {
        // Add first: if the second call fails the card is never left without the new person.
        const current = await t.card('members');
        if (!current.members.some((m) => m.id === memberId)) {
          await trelloApi('POST', `/cards/${card.id}/idMembers?value=${encodeURIComponent(memberId)}`);
        }
        await trelloApi('DELETE', `/cards/${card.id}/idMembers/${encodeURIComponent(row.dataset.from)}`);
        await t.alert({ message: 'Card reassigned ✔', display: 'success', duration: 3 });
      }
    } else if (row.dataset.action === 'add') {
      // Re-check right before assigning (someone may have changed the board meanwhile)
      const { config, load } = await WIP.loadBoardState(t, { fresh: true });
      const s = WIP.statusFor(config, load, memberId, card.idList);
      if (s && s.atLimit) {
        await t.alert({ message: `This person has already reached the limit (${s.count}/${s.limit}).`, display: 'warning', duration: 5 });
      } else {
        await trelloApi('POST', `/cards/${card.id}/idMembers?value=${encodeURIComponent(memberId)}`);
        await t.alert({ message: 'Person assigned ✔', display: 'success', duration: 3 });
      }
    } else {
      await trelloApi('DELETE', `/cards/${card.id}/idMembers/${encodeURIComponent(memberId)}`);
    }
  } catch (err) {
    console.error(err);
    const message = err.status === 401
      ? 'Your authorization is no longer valid. Click "Authorize" and try again.'
      : err.status === 403
        ? 'Trello refused the change (403): you may not have permission to edit this card.'
        : `Could not update the card: ${(err && err.message) || 'unknown error'}`.slice(0, 140);
    await t.alert({ message, display: 'error', duration: 8 });
  } finally {
    busy = false;
    safeRender();
  }
});

function safeRender() {
  return render().catch((err) => {
    console.error(err);
    root.innerHTML = `<div class="banner red">Something went wrong loading this view.<br><span class="muted">${UI.esc(err && err.message)}</span></div>`;
    t.sizeTo('#content');
  });
}

safeRender();
