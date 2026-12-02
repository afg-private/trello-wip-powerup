// Trello Power-Up settings. The API key is public by design: Power-Ups ship it in client-side JS
// and access is protected by each user's token plus the "Allowed origins" list in the Power-Up admin.
// Get it from https://trello.com/power-ups/admin → your Power-Up → "API key".
// (On Netlify, scripts/build-config.js can regenerate this file from the TRELLO_API_KEY env var.)
window.WIP_APP = {
  APP_KEY: 'YOUR_TRELLO_API_KEY',
  APP_NAME: 'WIP Limit per Person',
};
