// SUPPORT_EMAIL is injected at deploy time (repository variable), so it is not stored in the repo.
(function () {
  var email = (window.WIP_APP && window.WIP_APP.SUPPORT_EMAIL) || '';
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) return;
  var p = document.getElementById('contact');
  var a = document.createElement('a');
  a.href = 'mailto:' + email;
  a.textContent = email;
  p.append(' Email ', a, '. We usually reply within a few business days.');
})();
