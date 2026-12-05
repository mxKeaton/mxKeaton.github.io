// Language, inline video players, documentation overlay.
// Everything degrades gracefully: without this file the page still reads,
// and the PDFs are reachable through the download link.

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

  /* --- Inline video player -------------------------------------------- */
  function embedUrl(video) {
    return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(video.youtube) +
      '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
  }

  document.querySelectorAll('.player').forEach(function (player) {
    var videos = JSON.parse(player.dataset.videos || '[]');
    if (!videos.length) return;

    var figure = player.closest('.project-media');
    var switcher = figure ? figure.querySelectorAll('.switcher button') : [];
    var index = 0;
    var playing = false;

    function paintPoster() {
      var img = player.querySelector('img');
      if (img && img.getAttribute('src') !== videos[index].poster) {
        img.setAttribute('src', videos[index].poster);
      }
      var button = player.querySelector('.play');
      if (button) {
        button.setAttribute('aria-label', 'Play ' + videos[index].title.en);
      }
      switcher.forEach(function (b, i) {
        b.setAttribute('aria-pressed', String(i === index));
      });
    }

    function play() {
      var frame = document.createElement('iframe');
      frame.src = embedUrl(videos[index]);
      frame.title = videos[index].title.en;
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen = true;
      frame.loading = 'eager';
      player.replaceChildren(frame);
      playing = true;
    }

    player.addEventListener('click', function (event) {
      if (event.target.closest('.play')) play();
    });

    switcher.forEach(function (button, i) {
      button.addEventListener('click', function () {
        index = i;
        if (playing) { play(); } else { paintPoster(); }
      });
    });

    paintPoster();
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
    var unit = currentLang === 'de' ? (pages === 1 ? 'Seite' : 'Seiten') : (pages === 1 ? 'page' : 'pages');
    metaEl.textContent = pages + ' ' + unit + ' · PDF' + (openDoc.size ? ' · ' + openDoc.size : '');
  }

  document.querySelectorAll('[data-file]').forEach(function (button) {
    button.addEventListener('click', function () {
      openDoc = {
        title: button.dataset.title,
        file: button.dataset.file,
        pages: button.dataset.pages,
        size: button.dataset.size
      };
      titleEl.textContent = openDoc.title;
      downloadEl.href = openDoc.file;
      renderDocMeta();
      frame.src = openDoc.file + '#view=FitH';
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
