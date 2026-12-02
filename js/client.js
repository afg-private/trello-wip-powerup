/* global TrelloPowerUp, WIP */
const ICON = new URL('./img/icon.svg', window.location.href).href;
const { APP_KEY, APP_NAME } = window.WIP_APP;

const pill = (alerts) =>
  alerts.map((a) => `${WIP.firstName(a.member)} ${a.status.count}/${a.status.limit}`).join(' · ');

const openAssign = (t) => t.popup({ title: 'Reassign card (WIP limit)', url: './assign.html', height: 420 });

const keyMissing = !APP_KEY || APP_KEY.startsWith('YOUR_');

const canWrite = (t, model) => {
  try { return t.memberCanWriteToModel(model); } catch (e) { return false; }
};

TrelloPowerUp.initialize(
  {
    // Badge on the card front: yellow = person at the limit, red = above the limit.
    'card-badges': async (t) => {
      const card = await t.card('id', 'idList');
      const { config } = await WIP.loadBoardState(t);
      if (!WIP.isMapped(config, card.idList)) return [];
      return [
        {
          dynamic: async () => {
            const state = await WIP.loadBoardState(t);
            const c = await t.card('id', 'idList', 'members');
            const alerts = WIP.cardAlerts(state.config, state.load, c);
            if (!alerts.length) return { refresh: 15 };
            const over = alerts.filter((a) => a.status.over);
            return over.length
              ? { text: `⚠ ${pill(over)}`, color: 'red', refresh: 15 }
              : { text: `WIP ${pill(alerts)}`, color: 'yellow', refresh: 15 };
          },
        },
      ];
    },

    // Badge in the card detail: shows load and opens the assign/suggestion popup.
    'card-detail-badges': async (t) => {
      const card = await t.card('id', 'idList');
      const { config } = await WIP.loadBoardState(t);
      if (!WIP.isMapped(config, card.idList)) return [];
      return [
        {
          dynamic: async () => {
            const state = await WIP.loadBoardState(t);
            const c = await t.card('id', 'idList', 'members');
            const alerts = WIP.cardAlerts(state.config, state.load, c);
            const over = alerts.some((a) => a.status.over);
            return {
              title: 'WIP limit',
              text: alerts.length ? (over ? '⚠ ' : '') + pill(alerts) : 'Within limit',
              color: over ? 'red' : alerts.length ? 'yellow' : 'green',
              callback: openAssign,
              refresh: 15,
            };
          },
        },
      ];
    },

    // Only people who can edit the card (board members) get the reassign button;
    // visitors of public boards and observers just see the badges.
    'card-buttons': (t) =>
      canWrite(t, 'card') ? [{ icon: ICON, text: 'Reassign card (WIP)', callback: openAssign }] : [],

    'board-buttons': () => [
      {
        icon: { dark: ICON, light: ICON },
        text: 'Team workload',
        callback: (t) => t.popup({ title: 'Workload per person', url: './overview.html', height: 420 }),
      },
    ],

    'show-settings': (t) =>
      t.popup({ title: 'Configure WIP limits', url: './settings.html', height: 520 }),

    // Without an API key getRestApi() throws synchronously, so guard it.
    'authorization-status': async (t) => {
      if (keyMissing) return { authorized: false };
      try {
        return { authorized: await t.getRestApi().isAuthorized() };
      } catch (e) {
        return { authorized: false };
      }
    },

    'show-authorization': (t) =>
      t.popup({ title: 'Authorize Power-Up', url: './authorize.html', height: 140 }),
  },
  keyMissing ? { appName: APP_NAME } : { appKey: APP_KEY, appName: APP_NAME }
);
