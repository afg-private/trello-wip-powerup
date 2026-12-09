const t = TrelloPowerUp.iframe({ appKey: WIP_APP.APP_KEY, appName: WIP_APP.APP_NAME });
document.getElementById('auth').addEventListener('click', () =>
  t.getRestApi().authorize({ scope: 'read,write', expiration: 'never' }).then(() => t.closePopup())
);
