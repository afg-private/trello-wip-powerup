# Public listing — submission kit

Everything to paste into https://trello.com/power-ups/admin → *WIP Limit per Person* before
submitting it for review as a public Power-Up.

## Basic information

| Field | Value |
|---|---|
| Name | WIP Limit per Person |
| Icon | `https://afg-private.github.io/trello-wip-powerup/img/powerup-icon.png` |
| Iframe connector URL | `https://afg-private.github.io/trello-wip-powerup/index.html` |
| Support email | the address set in the `SUPPORT_EMAIL` repository variable |
| Support / help URL | `https://afg-private.github.io/trello-wip-powerup/support.html` |
| Privacy policy URL | `https://afg-private.github.io/trello-wip-powerup/privacy.html` |
| Terms of use URL | `https://afg-private.github.io/trello-wip-powerup/terms.html` |
| Categories | Board utilities · Project management · Analytics & reporting |

## Overview (short description)

> Set a WIP limit per person, see who is overloaded right on the card, and reassign work to teammates with capacity in one click.

## Description (full)

> **Keep work flowing by limiting how many cards each person holds at once.**
>
> WIP Limit per Person brings personal work-in-progress limits to Trello. Choose the lists that matter
> (for example *Doing* and *Review*), set how many cards each person can hold, and the Power-Up keeps
> an eye on the board for you.
>
> **Features**
> - **Per-person limits** — one default limit, with optional overrides per list.
> - **Two counting modes** — limit each list separately, or count all tracked lists together.
> - **Badges on cards** — yellow when someone reaches their limit, red when they go over it.
> - **Smart reassign** — suggests the teammates with the most capacity and moves the card to them in one
>   click. The limit is re-checked right before saving.
> - **Team workload** — a board button showing a person × list table of current load vs. limit.
>
> **Non-blocking by design.** The Power-Up never stops anyone from taking a card; it makes overload
> visible and makes rebalancing easy.
>
> **Private by design.** No servers, no tracking. Settings are saved on the board in Trello, and the
> optional authorization is only used to add or remove card members when you click.

## Screenshots / GIFs (in img/listing/, 800×500, published with the site)

1. Board with yellow and red WIP badges on cards in a *Doing* list.
2. The *Reassign card (WIP)* popup with suggestions and the overloaded person highlighted.
3. The *Team workload* table.
4. The settings popup (tracked lists, per-list limits, counting mode).
5. (GIF) One-click reassign: badge turns from red to clear.

Use a demo board with fake names; don't show real people or customer data.

## Reviewer notes (paste into the submission)

> - Capabilities: board-buttons, card-badges, card-buttons, card-detail-badges, show-settings,
>   authorization-status, show-authorization.
> - Authorization (read,write, never expires) is optional and only used to add/remove card members via
>   `POST/DELETE /1/cards/{id}/idMembers`. Badges, settings and the workload view work without it.
> - Settings are stored with `t.set('board', 'shared', 'wipConfig')`; no external backend.
> - Public boards / non-members: badges and the workload view are read-only for everyone; the
>   *Reassign* button is hidden and settings are read-only for people who can't edit the board/card.
> - To test: enable the Power-Up, open *Settings*, track a list with a limit of 1, assign the same person
>   to two cards in that list.

## Pre-submission checklist

- [ ] All listing fields above are filled in (public Power-Ups need every field).
- [ ] `SUPPORT_EMAIL` repository variable is set and support.html shows it after deploy.
- [ ] The privacy, terms and support URLs open without login.
- [ ] Screenshots uploaded.
- [ ] Tested on a public board while logged out, and as a board observer.
- [ ] Tested the Power-Up on a board in a different workspace than the one that owns it.
- [ ] Hosting stays stable (the GitHub Pages URL must not change after approval).
