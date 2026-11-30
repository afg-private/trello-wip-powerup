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
  if (!res.ok) throw new Error(`Trello API ${res.status}: ${await res.text()}`);
  return res;
}

async function render() {
  const authorized = await t.getRestApi().isAuthorized();
  const state = await WIP.loadBoardState(t, { fresh: true });
  const card = await t.card('id', 'idList', 'members');
  const { config, load, members } = state;
  const mapped = WIP.isMapped(config, card.idList);
  const assignedIds = card.members.map((m) => m.id);
  const status = (m) => WIP.statusFor(config, load, m.id, card.idList);

  let html = '';

  if (!authorized) {
    html += `<div class="banner blue">Para atribuir pessoas por aqui, autorize o Power-Up uma vez.
      <br><button id="authorize" class="mod-primary">Autorizar</button></div>`;
  }

  if (!mapped) {
    html += `<div class="banner blue">Esta coluna não tem limite WIP configurado.</div>`;
  }

  // 1) Alert: someone on this card already reached / exceeded the limit
  const alerts = WIP.cardAlerts(config, load, card);
  const suggested = mapped ? WIP.suggestions(config, load, members, card.idList, assignedIds) : [];
  alerts.forEach(({ member, status: s }) => {
    const options = suggested.slice(0, 3);
    html += `<div class="banner ${s.over ? 'red' : 'yellow'}">
      <strong>${UI.esc(member.fullName)}</strong> ${s.over ? 'está ACIMA do limite' : 'chegou ao limite'} (${s.count}/${s.limit}).
      ${options.length
        ? `<br>Redistribuir este card para:
           <div class="redistribute">${options
             .map((o) => `<button class="mod-primary" ${authorized ? '' : 'disabled'}
                 data-action="reassign" data-from="${member.id}" data-member="${o.member.id}">
                 ${UI.esc(WIP.firstName(o.member))} (${o.status.count}/${o.status.limit})</button>`)
             .join('')}</div>`
        : '<br>Ninguém do time tem capacidade livre agora.'}
    </div>`;
  });

  // 2) Assigned to this card
  html += `<div class="section-title">Neste card</div>`;
  html += card.members.length
    ? card.members.map((m) => UI.memberRow(m, status(m), { action: authorized ? 'remove' : '', hint: authorized ? 'clique para remover' : '' })).join('')
    : `<p class="muted">Ninguém atribuído.</p>`;

  // 3) Suggested people (have capacity) and people at limit
  const others = members.filter((m) => !assignedIds.includes(m.id));
  const withCapacity = mapped ? suggested.map((s) => s.member) : others;
  const full = others.filter((m) => !withCapacity.includes(m));

  html += `<div class="section-title">${mapped ? 'Sugeridos (com capacidade)' : 'Time'}</div>`;
  html += withCapacity.length
    ? withCapacity.map((m) => UI.memberRow(m, status(m), { action: authorized ? 'add' : '' })).join('')
    : `<p class="muted">Todo o time está no limite nesta coluna.</p>`;

  if (full.length) {
    html += `<div class="section-title">No limite</div>`;
    html += full.map((m) => UI.memberRow(m, status(m), { disabled: true, hint: 'limite atingido' })).join('');
  }

  root.innerHTML = html;
  t.sizeTo('#content');
}

root.addEventListener('click', async (e) => {
  if (e.target.id === 'authorize') {
    await t.getRestApi().authorize({ scope: 'read,write', expiration: 'never' });
    return render();
  }
  const row = e.target.closest('[data-action]');
  if (!row || busy) return;
  busy = true;
  const card = await t.card('id', 'idList');
  const memberId = row.dataset.member;
  try {
    if (row.dataset.action === 'reassign') {
      // Move the card from the overloaded person to someone with capacity
      const { config, load } = await WIP.loadBoardState(t, { fresh: true });
      const s = WIP.statusFor(config, load, memberId, card.idList);
      if (s && s.atLimit) {
        await t.alert({ message: `Essa pessoa acabou de chegar ao limite (${s.count}/${s.limit}). Escolha outra.`, display: 'warning', duration: 5 });
      } else {
        await trelloApi('POST', `/cards/${card.id}/idMembers?value=${encodeURIComponent(memberId)}`);
        await trelloApi('DELETE', `/cards/${card.id}/idMembers/${encodeURIComponent(row.dataset.from)}`);
        await t.alert({ message: 'Card redistribuído ✔', display: 'success', duration: 3 });
      }
    } else if (row.dataset.action === 'add') {
      // Re-check right before assigning (someone may have changed the board meanwhile)
      const { config, load } = await WIP.loadBoardState(t, { fresh: true });
      const s = WIP.statusFor(config, load, memberId, card.idList);
      if (s && s.atLimit) {
        await t.alert({ message: `Essa pessoa já chegou ao limite (${s.count}/${s.limit}).`, display: 'warning', duration: 5 });
      } else {
        await trelloApi('POST', `/cards/${card.id}/idMembers?value=${encodeURIComponent(memberId)}`);
        await t.alert({ message: 'Pessoa atribuída ✔', display: 'success', duration: 3 });
      }
    } else {
      await trelloApi('DELETE', `/cards/${card.id}/idMembers/${encodeURIComponent(memberId)}`);
    }
  } catch (err) {
    console.error(err);
    await t.alert({ message: 'Não foi possível atualizar o card. Verifique a autorização.', display: 'error', duration: 6 });
  } finally {
    busy = false;
    render();
  }
});

render();
