// Language, video tabs, documentation overlay.
// Without this file the page still reads: every video is a native <video>
// element with controls and its own source.

(function () {
  var html = document.documentElement;

  /* --- Language ------------------------------------------------------- */
  var langButtons = document.querySelectorAll('[data-set-lang]');
  var currentLang = html.dataset.lang === 'de' ? 'de' : 'en';

  function setLang(lang, persist) {
    currentLang = lang === 'de' ? 'de' : 'en';
    html.dataset.lang = currentLang;
    html.lang = currentLang;
    langButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.setLang === currentLang));
    });
    if (persist) {
      try { localStorage.setItem('lang', currentLang); } catch (e) {}
    }
    renderDocMeta();
  }

  langButtons.forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.setLang, true); });
  });
  setLang(currentLang, false);

  /* --- Video tabs ----------------------------------------------------- */
  document.querySelectorAll('.reel').forEach(function (reel) {
    var video = reel.querySelector('video');
    var source = video.querySelector('source');
    var tabs = reel.querySelectorAll('.reel-tabs button');
    if (!video || !source || !tabs.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        if (tab.getAttribute('aria-selected') === 'true') return;
        var wasPlaying = !video.paused && !video.ended;

        tabs.forEach(function (t) {
          t.setAttribute('aria-selected', String(t === tab));
        });

        source.src = tab.dataset.src;
        video.setAttribute('poster', tab.dataset.poster);
        if (tab.dataset.label) video.setAttribute('aria-label', tab.dataset.label);
        video.load();
        if (wasPlaying) {
          var started = video.play();
          if (started && started.catch) started.catch(function () {});
        }
      });
    });
  });

  /* --- Documentation overlay ------------------------------------------ */
  var dialog = document.getElementById('doc');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  var frame = document.getElementById('doc-frame');
  var titleEl = document.getElementById('doc-title');
  var metaEl = document.getElementById('doc-meta');
  var downloadEl = document.getElementById('doc-download');
  var openDoc = null;

  function renderDocMeta() {
    if (!openDoc) return;
    var pages = openDoc.pages;
    var unit = currentLang === 'de'
      ? (pages === 1 ? 'Seite' : 'Seiten')
      : (pages === 1 ? 'page' : 'pages');
    metaEl.textContent = pages + ' ' + unit + ' · PDF' + (openDoc.size ? ' · ' + openDoc.size : '');
  }

  document.querySelectorAll('[data-file]').forEach(function (button) {
    button.addEventListener('click', function () {
      openDoc = {
        title: button.dataset.title,
        file: button.dataset.file,
        pages: parseInt(button.dataset.pages, 10) || 1,
        size: button.dataset.size
      };
      titleEl.textContent = openDoc.title;
      downloadEl.href = openDoc.file;
      renderDocMeta();
      frame.src = openDoc.file + '#view=FitH&navpanes=0';
      dialog.showModal();
    });
  });

  document.getElementById('doc-close').addEventListener('click', function () {
    dialog.close();
  });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', function () {
    frame.src = 'about:blank';
    openDoc = null;
  });
})();
