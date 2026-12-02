# WIP Limit per Person — Trello Power-Up

Keep work flowing by limiting how many cards each teammate can hold in the lists that matter.

**WIP Limit per Person** lets you choose which lists on a board are tracked and set a maximum
number of cards per person, either per list or across all tracked lists combined.
When someone reaches or exceeds the limit, the Power-Up flags it right on the card and suggests
teammates who still have capacity, so you can reassign the card in a single click.

## Features

| Where | What you get |
|---|---|
| **Power-Up settings** | Pick the tracked lists, set a default limit, override it per list, and choose the counting mode (per list or total across tracked lists). |
| **Card front** | Yellow badge `WIP Ana 3/3` (at the limit) or red badge `⚠ Ana 4/3` (over the limit). |
| **Card detail** | "WIP limit" badge → opens the reassign popup. |
| **"Reassign card (WIP)" button** | If someone on the card is at the limit, suggests up to 3 teammates with capacity (least loaded first); one click **moves the card** to them (adds the new person and removes the overloaded one). You can also add/remove people manually. The limit is re-checked right before saving. |
| **"Team workload" board button** | A person × list table showing `current/limit`. |

> ℹ️ **Non-blocking by design:** the Power-Up does not prevent assignments made through Trello's native
> "Members" button. It **flags** overload with badges and offers "Reassign card (WIP)" to rebalance.

Settings are stored on the board (`board/shared`), so the whole team shares the same rules.

## Project structure

```
index.html        connector (loaded by Trello)
settings.html     settings page
assign.html       reassign popup + suggestions
overview.html     team workload
authorize.html    REST API authorization
js/wip.js         core rules (counting, limits, suggestions) — testable in Node
js/client.js      Power-Up capabilities
js/config.js      API key / app name (public by design, committed)
scripts/build-config.js  optional: writes js/config.js from TRELLO_API_KEY (Netlify)
netlify.toml      optional Netlify config (runs build-config.js)
test/wip.test.js  logic tests  →  node test/wip.test.js
```

## Deploy (~15 min)

1. **Host the files over HTTPS** — any static host works. This repo is published with **GitHub Pages**:
   Settings → Pages → *Deploy from a branch* → `main` / `(root)` →
   `https://afg-private.github.io/trello-wip-powerup/`. Every push to `main` republishes it.
   (Netlify also works with the included `netlify.toml`; the project must be **Public** or Trello gets HTTP 401.)
2. **Create the Power-Up** at https://trello.com/power-ups/admin → *New*:
   - Workspace: your team's workspace
   - **Iframe connector URL**: `https://<your-host>/index.html`
3. In the **Capabilities** tab, enable:
   `board-buttons`, `card-badges`, `card-buttons`, `card-detail-badges`, `show-settings`,
   `authorization-status`, `show-authorization`.
4. In the **API key** tab, generate a key and add your host to **Allowed origins**
   (e.g. `https://afg-private.github.io`). Put the key in `js/config.js` → `APP_KEY` and push.
   The key is public by design (Power-Ups ship it in client-side JS); access is protected by each
   user's token and the allowed origins. On Netlify you can instead set the `TRELLO_API_KEY`
   env var and let `scripts/build-config.js` write `js/config.js` at build time.
5. On the board: **Power-Ups → Custom → WIP Limit per Person → Add**, then gear icon →
   **Settings** to pick the lists and limits.

## Testing before rollout

1. Run the logic tests: `node test/wip.test.js`
2. Serve locally and expose it over HTTPS:
   ```bash
   npx http-server -p 8080 -c-1
   ngrok http 8080            # or: cloudflared tunnel --url http://localhost:8080
   ```
3. Register a separate test Power-Up in a **test workspace** using the tunnel URL as the connector URL
   (and add it to Allowed origins). Free ngrok URLs change on every restart.
4. Suggested checks: at-limit badge, over-limit badge (assign via native "Members"), one-click reassign,
   moving a card into a tracked list, the "Team workload" table, and the "total" counting mode.
5. Debug with the browser DevTools (F12) — Power-Up errors show up inside the iframes served from your host.

## Ideas for next steps

- Per-person limits (e.g. junior 1, senior 3).
