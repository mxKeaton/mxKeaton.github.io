#!/usr/bin/env node
// Builds the static pages from content/site.json.
// No dependencies. Run: node scripts/build.mjs

import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'content/site.json'), 'utf8'));

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A bilingual string becomes two spans; CSS hides one of them.
const t = (v) => (typeof v === 'string' ? esc(v) : `<span data-en>${esc(v.en)}</span><span data-de>${esc(v.de)}</span>`);

const bytes = (file) => {
  const p = join(root, file);
  if (!existsSync(p)) return null;
  const b = statSync(p).size;
  return b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`;
};

const label = (v, lang) => (typeof v === 'string' ? v : v[lang]);

const NEW_TAB = ' target="_blank" rel="noopener noreferrer"';

const { site, profile, projects, background, otherGames } = data;

const head = (title, description, canonical) => `<!doctype html>
<html lang="en" data-lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(site.baseUrl + site.ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32'/%3E%3Ctext x='16' y='22' font-family='Helvetica,Arial,sans-serif' font-size='15' fill='%23fff' text-anchor='middle'%3EDM%3C/text%3E%3C/svg%3E">
<link rel="preload" href="assets/fonts/newsreader-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/public-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/site.css">
<script>
// Pick the language before first paint: ?lang= wins, then the stored choice, then the browser.
(function () {
  var q = new URLSearchParams(location.search).get('lang');
  var s = null;
  try { s = localStorage.getItem('lang'); } catch (e) {}
  var lang = q || s || ((navigator.language || 'en').toLowerCase().indexOf('de') === 0 ? 'de' : 'en');
  if (lang !== 'de') lang = 'en';
  document.documentElement.dataset.lang = lang;
  document.documentElement.lang = lang;
})();
</script>
</head>`;

const projectEntry = ({ id, title, subtitle, meta, summary, videos, doc, game }) => {
  const first = videos[0];
  const pages = doc.pages;
  const size = bytes(doc.file);

  const tabs = videos
    .map(
      (v, i) => `<button type="button" role="tab" id="tab-${esc(id)}-${i}" aria-selected="${i === 0}" aria-controls="reel-${esc(id)}"
              data-src="${esc(v.src)}" data-poster="${esc(v.poster)}" data-label="${esc(`${title}, ${label(v.title, 'en')}`)}">${t(v.title)}<span class="dur">${esc(v.duration)}</span></button>`
    )
    .join('\n          ');

  const gameLink = game
    ? `\n          <a class="btn" href="${esc(game.url)}"${NEW_TAB}>${t(game.label)}</a>`
    : '';

  return `      <article class="project" id="${esc(id)}">
        <h2 class="project-title">${esc(title)}</h2>
        <p class="subtitle">${esc(subtitle)}</p>

        <div class="reel">
          <div class="reel-tabs" role="tablist" aria-label="${esc(title)} videos">
          ${tabs}
          </div>
          <video id="reel-${esc(id)}" class="reel-video" controls preload="metadata" playsinline
                 poster="${esc(first.poster)}"
                 aria-label="${esc(`${title}, ${label(first.title, 'en')}`)}">
            <source src="${esc(first.src)}" type="video/mp4">
            <a href="${esc(first.src)}"${NEW_TAB}>${esc(label(first.title, 'en'))}</a>
          </video>
        </div>

        <dl class="meta">
${meta.map((m) => `          <div><dt>${t(m.label)}</dt><dd>${t(m.value)}</dd></div>`).join('\n')}
        </dl>

        <p class="summary">${t(summary)}</p>

        <div class="actions">
          <button type="button" class="btn doc-button" data-file="${esc(doc.file)}" data-slug="${esc(id)}" data-pages="${esc(pages)}" data-size="${esc(size || '')}" data-title="${esc(title)}">
            ${t({ en: 'Documentation', de: 'Dokumentation' })}<span class="note">${esc(pages)} <span data-en>pages</span><span data-de>Seiten</span> · PDF${size ? ` · ${esc(size)}` : ''}</span>
          </button>${gameLink}
        </div>
      </article>`;
};

const backgroundRow = (e) => `        <div class="row">
          <p class="row-label">${esc(e.period)}</p>
          <div class="row-body">
            <h3>${t(e.title)}</h3>
            <p>${t(e.detail)}</p>
          </div>
        </div>`;

const otherGame = (g) => `      <article class="other">
        <div class="other-text">
          <h3><a href="${esc(g.url)}"${NEW_TAB}>${esc(g.title)}</a></h3>
          <p>${t(g.description)}</p>
        </div>
        <div class="shots">
${g.shots
  .map((s) => `          <a href="${esc(g.url)}"${NEW_TAB}><img src="${esc(s.src)}" alt="${esc(label(s.alt, 'en'))}" loading="lazy" decoding="async"></a>`)
  .join('\n')}
        </div>
      </article>`;

const profileLinks = profile.links
  .map((l) => `<a href="${esc(l.url)}"${l.url.startsWith('http') ? `${NEW_TAB} rel="me noopener noreferrer"` : NEW_TAB}>${t(l.label)}</a>`)
  .join('\n        ');

const html = `${head(site.title, label(site.description, 'en'), site.baseUrl)}
<body>
<a class="skip" href="#work">Skip to work</a>

<main class="wrap">
  <div class="lang-row">
    <div class="lang" role="group" aria-label="Language">
      <button type="button" data-set-lang="en" aria-pressed="true" lang="en">EN</button>
      <button type="button" data-set-lang="de" aria-pressed="false" lang="de">DE</button>
    </div>
  </div>

  <header class="intro">
    <h1>${esc(profile.name)}</h1>
    <p class="role">${t(profile.role)}</p>
    <p class="statement">${t(profile.statement)}</p>
    <p class="status">${t(profile.status)}</p>
    <nav class="links" aria-label="Profiles and contact">
        ${profileLinks}
    </nav>
  </header>

  <section class="projects" id="work">
${projects.map(projectEntry).join('\n')}
  </section>

  <section class="other-games">
${otherGames.map(otherGame).join('\n')}
  </section>

  <section class="background">
    <h2 class="meta-title">${t(background.label)}</h2>
${background.entries.map(backgroundRow).join('\n')}
  </section>

  <section class="tools">
    <h2 class="meta-title">${t(background.tools.label)}</h2>
    <ul class="tools-list">
${background.tools.items.map((i) => `      <li>${esc(i)}</li>`).join('\n')}
    </ul>
  </section>
</main>

<footer class="site-footer">
  <div class="wrap">
    <a href="impressum.html"${NEW_TAB}>Impressum</a>
    <a href="datenschutz.html"${NEW_TAB}>Datenschutz</a>
  </div>
</footer>

<dialog class="doc" id="doc" aria-labelledby="doc-title">
  <div class="doc-bar">
    <div>
      <h2 id="doc-title">Documentation</h2>
      <p class="doc-meta" id="doc-meta"></p>
    </div>
    <div class="doc-actions">
      <a class="doc-download" id="doc-download" href="#"${NEW_TAB}>Download PDF</a>
      <button type="button" class="doc-close" id="doc-close">Close</button>
    </div>
  </div>
  <div class="doc-pages" id="doc-pages" tabindex="0"></div>
</dialog>

<script src="assets/site.js" defer></script>
</body>
</html>
`;

writeFileSync(join(root, 'index.html'), html);

// --- Legal pages (German, single language) -------------------------------
const legal = (title, body) => `${head(title, title, site.baseUrl + title.toLowerCase() + '.html')
  .replace(/<html lang="en" data-lang="en">/, '<html lang="de" data-lang="de">')
  .replace(/<script>[\s\S]*?<\/script>\n/, '')}
<body class="legal-page">
<header class="legal-head">
  <div class="wrap">
    <a href="index.html">Denis Melcher</a>
    <a href="index.html">Zurück zur Seite</a>
  </div>
</header>
<main class="wrap legal-body">
  <h1>${title}</h1>
${body}
</main>
<footer class="site-footer">
  <div class="wrap"><a href="impressum.html">Impressum</a> <a href="datenschutz.html">Datenschutz</a></div>
</footer>
</body>
</html>
`;

writeFileSync(
  join(root, 'impressum.html'),
  legal(
    'Impressum',
    `  <p>Angaben gemäß § 5 DDG</p>
  <p>Denis Melcher<br>64646 Heppenheim<br>Deutschland</p>
  <p>E-Mail: <a href="mailto:denismelcherrr@gmail.com">denismelcherrr@gmail.com</a></p>
  <p>Verantwortlich für den Inhalt: Denis Melcher</p>
  <p>Alle gezeigten Spielprojekte, Screenshots und Videos sind Arbeiten aus Studium, Praktikum und eigenen Projekten. Rechte an den Spielen liegen bei den jeweiligen Teams und Auftraggebern.</p>`
  )
);

writeFileSync(
  join(root, 'datenschutz.html'),
  legal(
    'Datenschutz',
    `  <p>Diese Seite ist eine statische Website. Sie setzt keine Cookies, verwendet keine Analyse- oder Trackingdienste und lädt keine externen Schriften, Skripte oder Videos. Alle Videos und Dokumente werden von derselben Domain ausgeliefert.</p>
  <p><strong>Hosting.</strong> Die Seite wird über GitHub Pages bereitgestellt. Beim Aufruf werden durch GitHub technisch notwendige Daten wie die IP-Adresse in Server-Logs verarbeitet. Anbieter ist GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA. Details: <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub Privacy Statement</a>.</p>
  <p><strong>Videos.</strong> Die Videos werden erst geladen, wenn du sie startest. Beim Abspielen werden sie von derselben Domain übertragen; es findet keine Verbindung zu YouTube oder anderen Drittanbietern statt.</p>
  <p><strong>Externe Links.</strong> Links zu ArtStation, itch.io, YouTube und LinkedIn öffnen sich in einem neuen Tab. Erst mit dem Klick verlässt du diese Seite; ab dann gelten die Datenschutzbestimmungen des jeweiligen Anbieters.</p>
  <p><strong>Sprache.</strong> Die gewählte Sprache wird im lokalen Speicher deines Browsers (localStorage) gespeichert. Diese Information verlässt dein Gerät nicht.</p>
  <p><strong>Kontakt.</strong> Wenn du mir per E-Mail schreibst, verarbeite ich deine Angaben zur Beantwortung der Anfrage.</p>
  <p>Auskunft, Berichtigung und Löschung deiner Daten kannst du jederzeit unter <a href="mailto:denismelcherrr@gmail.com">denismelcherrr@gmail.com</a> verlangen.</p>`
  )
);

console.log('built: index.html, impressum.html, datenschutz.html');
