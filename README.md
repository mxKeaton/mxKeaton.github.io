# Portfolio — Denis Melcher

A static portfolio page for 3D environment art. One HTML page, one stylesheet, one small
script, five project documentations and five showreels. No framework, no build dependencies,
no trackers, no cookies, no analytics.

Live: https://mxkeaton.github.io/

## What is in here

```
index.html            generated — do not edit by hand
impressum.html        generated — legal notice (§ 5 DDG)
datenschutz.html      generated — privacy note
content/site.json     all text, both languages, all project data
scripts/build.mjs     builds the three HTML files from site.json
scripts/media.sh      compresses PDFs and extracts video posters from the masters
assets/site.css       the whole design
assets/site.js        language toggle, inline video players, documentation overlay
assets/docs/*.pdf     compressed project documentation (2–4 MB each)
assets/posters/*.jpg  1440 px stills used as video covers
assets/fonts/*.woff2  Newsreader and Public Sans, self-hosted
```

The masters (full-size videos, original PDFs, CVs) are not in this repository.

## Editing

Text and metadata live in `content/site.json`. After changing it:

```bash
node scripts/build.mjs
```

Every visible string is either a plain string or `{ "en": "...", "de": "..." }`. Both
languages are written into the HTML at build time and swapped with a CSS attribute, so the
page works without JavaScript and toggles instantly.

### Adding a project

1. Drop the compressed PDF into `assets/docs/` and a 1440 px still into `assets/posters/`.
2. Add an entry to `work.projects` in `content/site.json`. Copy an existing entry; `id`
   becomes the URL anchor, `videos[0]` is the one that shows first. More than one video in
   the array produces the small switcher under the player.
3. `node scripts/build.mjs`.

### Colour coding

Everything is black and white. Each project owns exactly one accent colour, used only for
its play button and its active video tab. To colour code, change the five values at the top
of `assets/site.css`:

```css
--c-belong:   #000000;
--c-dryad:    #000000;
--c-dynamism: #000000;
--c-noxdrift: #000000;
--c-paws:     #000000;
```

Nothing else needs to change; the poster images and the page chrome stay monochrome.

## Media

`scripts/media.sh` regenerates `assets/docs` and `assets/posters` from the full-size masters.
It needs `ffmpeg` and `ghostscript`, and expects the masters next to this repository:

```bash
scripts/media.sh ../            # PDFs and videos are in the parent folder
```

PDFs are recompressed to roughly a tenth of their size at 170 dpi, which stays sharp at
100 % on screen. Posters are single frames picked from each reel; the two reels that only
exist on YouTube use YouTube's own thumbnail.

Videos are not hosted here. They are embedded from YouTube with `youtube-nocookie.com` and
only loaded after a click, so the page makes no third-party request on its own.

## Local preview

```bash
python3 -m http.server 8788
# http://127.0.0.1:8788/
```

`?lang=de` or `?lang=en` forces a language; otherwise the last choice is remembered, and the
browser language decides on a first visit.

## Deploying

Pushed to `main` on GitHub Pages, because the repository is named `mxKeaton.github.io` the
site is served from the domain root. Any static host works as well — all paths are relative.

## Notes

- The documentation overlay uses `<dialog>` and an `<iframe>` around the browser's own PDF
  viewer. On iOS Safari that viewer does not scroll inside a frame; the `Download PDF` button
  in the overlay header is the fallback, on every platform.
- `impressum.html` and `datenschutz.html` contain the details required for a public site in
  Germany. Keep them in sync with the hosting provider if that ever changes.
