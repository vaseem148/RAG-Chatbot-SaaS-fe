// The website of the made-up company. It knows nothing about Sanad except three public things:
// the script tag at the end of the page, window.sanadSettings, and window.Sanad.ask().
(function () {
  var fromLink = new URL(location.href).searchParams.get('bot');
  try {
    if (fromLink) sessionStorage.setItem('kuruvi-bot', fromLink);
    fromLink = fromLink || sessionStorage.getItem('kuruvi-bot');
  } catch (e) { /* private mode: the bot of this page only */ }
  if (fromLink && /^pk_[\w-]{4,60}$/.test(fromLink)) window.sanadSettings = { bot: fromLink };

  function ask(question) { if (window.Sanad) window.Sanad.ask(question); }
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-ask]');
    if (button) ask(button.dataset.ask);
  });
  document.addEventListener('submit', function (event) {
    if (!event.target.matches('[data-pin]')) return;
    event.preventDefault();
    ask('Do you serve PIN code ' + event.target.elements.pin.value + '?');
  });
})();
