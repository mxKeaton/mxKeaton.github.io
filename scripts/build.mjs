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

const { site, profile, work, background, footer } = data;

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

const langToggle = `    <div class="lang" role="group" aria-label="Language">
      <button type="button" data-set-lang="en" aria-pressed="true" lang="en">EN</button>
      <button type="button" data-set-lang="de" aria-pressed="false" lang="de">DE</button>
    </div>`;

const projectEntry = ({ id, title, subtitle, meta, summary, videos, doc }, index) => {
  const primary = videos[0];
  const pages = doc.pages;
  const size = bytes(doc.file);
  const switcher =
    videos.length > 1
      ? `        <div class="switcher">
          ${videos
            .map(
              (v, i) =>
                `<button type="button" data-video="${i}" aria-pressed="${i === 0}">${t(v.title)}<span class="duration">${esc(v.duration)}</span></button>`
            )
            .join('\n          ')}
        </div>`
      : `        <p class="single-video">${t(primary.title)}<span class="duration">${esc(primary.duration)}</span></p>`;

  return `      <article class="project" id="${esc(id)}" data-project="${esc(id)}">
        <div class="project-head">
          <h3 class="project-title">${esc(title)}</h3>
          <p class="subtitle">${esc(subtitle)}</p>
        </div>
        <figure class="project-media" data-poster="${esc(primary.poster)}">
          <div class="player" data-videos='${esc(JSON.stringify(videos))}'>
            <img src="${esc(primary.poster)}" alt="" width="1440" height="810"${index ? ' loading="lazy"' : ''} decoding="async">
            <button type="button" class="play" aria-label="${esc(`Play ${label(primary.title, 'en')} — ${title}`)}">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z"/></svg>
            </button>
          </div>
          <figcaption>
${switcher}
          </figcaption>
        </figure>
        <div class="project-body">
          <dl class="meta">
${meta.map((m) => `            <dt>${t(m.label)}</dt><dd>${t(m.value)}</dd>`).join('\n')}
          </dl>
          <p class="summary">${t(summary)}</p>
          <div class="actions">
            <button type="button" class="doc-button" data-doc="${esc(id)}" data-file="${esc(doc.file)}" data-pages="${esc(pages)}" data-size="${esc(size || '')}" data-title="${esc(title)}">
              ${t({ en: 'Documentation', de: 'Dokumentation' })}<span class="note">${esc(pages)} <span data-en>pages</span><span data-de>Seiten</span> · PDF${size ? ` · ${esc(size)}` : ''}</span>
            </button>
          </div>
        </div>
      </article>`;
};

const backgroundRow = (e) => `        <div class="row">
          <p class="period">${esc(e.period)}</p>
          <div>
            <h3>${t(e.title)}</h3>
            <p class="detail">${t(e.detail)}</p>
          </div>
        </div>`;

const profileLinks = profile.links
  .map((l) => `<a href="${esc(l.url)}"${l.url.startsWith('http') ? ' rel="me noopener"' : ''}>${t(l.label)}</a>`)
  .join('\n          ');

const html = `${head(site.title, label(site.description, 'en'), site.baseUrl)}
<body>
<a class="skip" href="#work">Skip to work</a>

<header class="masthead">
  <div class="wrap masthead-inner">
    <p class="name">${esc(profile.name)}</p>
${langToggle}
  </div>
</header>

<main class="wrap">
  <section class="intro">
    <h1 class="role">${t(profile.role)}</h1>
    <p class="statement">${t(profile.statement)}</p>
    <p class="status">${t(profile.status)}</p>
    <nav class="links" aria-label="Contact and profiles">
          ${profileLinks}
    </nav>
  </section>

  <section class="work" id="work">
    <div class="section-head">
      <h2>${t(work.heading)}</h2>
      <p class="hint">${t(work.hint)}</p>
    </div>
${work.projects.map(projectEntry).join('\n')}
  </section>

  <section class="background" id="background">
    <div class="section-head">
      <h2>${t(background.heading)}</h2>
    </div>
    <div class="rows">
${background.entries.map(backgroundRow).join('\n')}
    </div>
    <div class="tools">
      <h3>${t(background.tools.heading)}</h3>
      <p>${background.tools.items.map(esc).join(', ')}</p>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="wrap">
    <div class="footer-main">
      <p>${esc(profile.name)} · ${new Date().getFullYear()}</p>
      <p class="legal"><a href="impressum.html">Impressum</a> <a href="datenschutz.html">Datenschutz</a></p>
    </div>
    <p class="footer-note">${t(footer.note)}</p>
  </div>
</footer>

<dialog class="doc" id="doc" aria-labelledby="doc-title">
  <div class="doc-bar">
    <div class="doc-title-wrap">
      <h2 id="doc-title">Documentation</h2>
      <p class="doc-meta" id="doc-meta"></p>
    </div>
    <div class="doc-actions">
      <a class="doc-download" id="doc-download" href="#" download>Download PDF</a>
      <button type="button" class="doc-close" id="doc-close">Close</button>
    </div>
  </div>
  <div class="doc-frame"><iframe id="doc-frame" title="Project documentation" src="about:blank"></iframe></div>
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
<header class="masthead">
  <div class="wrap masthead-inner">
    <p class="name"><a href="index.html">Denis Melcher</a></p>
    <p class="back"><a href="index.html">Zurück zur Seite</a></p>
  </div>
</header>
<main class="wrap legal-body">
  <h1>${title}</h1>
${body}
</main>
<footer class="site-footer">
  <div class="wrap"><p class="legal"><a href="impressum.html">Impressum</a> <a href="datenschutz.html">Datenschutz</a></p></div>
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
    `  <p>Diese Seite ist eine statische Website. Sie setzt keine Cookies, verwendet keine Analyse- oder Trackingdienste und lädt keine externen Schriften oder Skripte.</p>
  <p><strong>Hosting.</strong> Die Seite wird über GitHub Pages bereitgestellt. Beim Aufruf werden durch GitHub technisch notwendige Daten wie die IP-Adresse in Server-Logs verarbeitet. Anbieter ist GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA. Details: <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub Privacy Statement</a>.</p>
  <p><strong>Videos.</strong> Showreels liegen bei YouTube. Ein Video wird erst geladen, wenn du es auf dieser Seite startest. Erst dann werden Daten an YouTube bzw. Google übermittelt. Vor dem Start findet keine Verbindung statt. Anbieter ist Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland.</p>
  <p><strong>Sprache.</strong> Die gewählte Sprache wird im lokalen Speicher deines Browsers (localStorage) gespeichert. Diese Information verlässt dein Gerät nicht.</p>
  <p><strong>Kontakt.</strong> Wenn du mir per E-Mail schreibst, verarbeite ich deine Angaben zur Beantwortung der Anfrage.</p>
  <p>Auskunft, Berichtigung und Löschung deiner Daten kannst du jederzeit unter <a href="mailto:denismelcherrr@gmail.com">denismelcherrr@gmail.com</a> verlangen.</p>`
  )
);

console.log('built: index.html, impressum.html, datenschutz.html');
