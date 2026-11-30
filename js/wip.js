/**
 * WIP-per-person core logic (shared by every iframe).
 * Works in the browser (window.WIP) and in Node (require) for tests.
 *
 * Stored config (board / shared / "wipConfig"):
 * {
 *   scope: "perList" | "total",       // count per column, or sum of all mapped columns
 *   defaultLimit: 2,                  // max cards per person
 *   mappedLists: { [listId]: { limit: number|null } }  // null = use defaultLimit
 * }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WIP = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CONFIG_KEY = 'wipConfig';
  const CACHE_MS = 3000;

  function normalizeConfig(raw) {
    raw = raw || {};
    const defaultLimit = parseInt(raw.defaultLimit, 10);
    const mappedLists = {};
    Object.keys(raw.mappedLists || {}).forEach((id) => {
      const limit = parseInt((raw.mappedLists[id] || {}).limit, 10);
      mappedLists[id] = { limit: limit > 0 ? limit : null };
    });
    return {
      scope: raw.scope === 'total' ? 'total' : 'perList',
      defaultLimit: defaultLimit > 0 ? defaultLimit : 2,
      mappedLists,
    };
  }

  const isMapped = (config, listId) => Object.prototype.hasOwnProperty.call(config.mappedLists, listId);

  function limitFor(config, listId) {
    if (config.scope === 'total') return config.defaultLimit;
    const entry = config.mappedLists[listId];
    return entry && entry.limit ? entry.limit : config.defaultLimit;
  }

  const memberIdsOf = (card) =>
    card.members ? card.members.map((m) => m.id) : card.idMembers || [];

  /** Counts cards per member, per mapped list and in total across mapped lists. */
  function computeLoad(config, cards) {
    const perList = {};
    const total = {};
    (cards || []).forEach((card) => {
      if (card.closed || !isMapped(config, card.idList)) return;
      perList[card.idList] = perList[card.idList] || {};
      memberIdsOf(card).forEach((id) => {
        perList[card.idList][id] = (perList[card.idList][id] || 0) + 1;
        total[id] = (total[id] || 0) + 1;
      });
    });
    return { perList, total };
  }

  /** Load status of one member for a given list (null when the list is not mapped). */
  function statusFor(config, load, memberId, listId) {
    if (!isMapped(config, listId)) return null;
    const count =
      config.scope === 'total'
        ? load.total[memberId] || 0
        : (load.perList[listId] || {})[memberId] || 0;
    const limit = limitFor(config, listId);
    return {
      count,
      limit,
      remaining: Math.max(limit - count, 0),
      atLimit: count >= limit,
      over: count > limit,
    };
  }

  /** Members that can still take a card in this list, least loaded first. */
  function suggestions(config, load, members, listId, excludeIds) {
    const exclude = new Set(excludeIds || []);
    return (members || [])
      .filter((m) => !exclude.has(m.id))
      .map((m) => ({ member: m, status: statusFor(config, load, m.id, listId) }))
      .filter((x) => x.status && x.status.remaining > 0)
      .sort(
        (a, b) =>
          a.status.count - b.status.count ||
          (a.member.fullName || '').localeCompare(b.member.fullName || '')
      );
  }

  /** Members of a card who are at or above the limit in the card's list. */
  function cardAlerts(config, load, card) {
    if (!isMapped(config, card.idList)) return [];
    return (card.members || [])
      .map((m) => ({ member: m, status: statusFor(config, load, m.id, card.idList) }))
      .filter((x) => x.status.atLimit);
  }

  const firstName = (m) => ((m && (m.fullName || m.username)) || '?').split(' ')[0];

  // ---- Trello data access (browser only) ----------------------------------
  let cache = null;

  async function loadBoardState(t, { fresh = false } = {}) {
    if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.promise;
    const promise = Promise.all([
      t.get('board', 'shared', CONFIG_KEY),
      t.cards('id', 'idList', 'members', 'closed', 'name'),
      t.board('members'),
    ]).then(([rawConfig, cards, board]) => {
      const config = normalizeConfig(rawConfig);
      return { config, cards, members: (board && board.members) || [], load: computeLoad(config, cards) };
    });
    cache = { at: Date.now(), promise };
    promise.catch(() => { cache = null; });
    return promise;
  }

  const saveConfig = (t, config) => {
    cache = null;
    return t.set('board', 'shared', CONFIG_KEY, normalizeConfig(config));
  };

  return {
    CONFIG_KEY, normalizeConfig, isMapped, limitFor, computeLoad, statusFor,
    suggestions, cardAlerts, firstName, loadBoardState, saveConfig,
  };
});
