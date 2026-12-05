# Portfolio — Denis Melcher

A static portfolio page for 3D environment art. One HTML page, one stylesheet, one small
script, five project documentations, ten videos and two itch.io game previews. No framework,
no build dependencies, no trackers, no cookies, no analytics, no third-party requests.

Live: https://mxkeaton.github.io/

## What is in here

```
index.html            generated — do not edit by hand
impressum.html        generated — legal notice (§ 5 DDG)
datenschutz.html      generated — privacy note
content/site.json     all text, both languages, all project data
scripts/build.mjs     builds the three HTML files from site.json
scripts/media.sh      rebuilds assets/ from the full-size masters
assets/site.css       the whole design
assets/site.js        language toggle, video tabs, documentation overlay
assets/video/*.mp4    the reels, self-hosted (342 MB total)
assets/docs/*.pdf     compressed project documentation (2–4 MB each)
assets/docs/pages/    the same pages as images, used by the overlay
assets/posters/*.jpg  1440 px stills used as video posters
assets/itch/*.jpg     gameplay stills for the two other itch.io games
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

1. Put the video in `assets/video/`, the compressed PDF in `assets/docs/` and a 1440 px
   still in `assets/posters/`.
2. Add an entry to `projects` in `content/site.json`. Copy an existing one. `videos[0]` is
   the tab that is selected first; each extra video becomes another tab above the player.
   The order used throughout is trailer, showreel, gameplay.
   `game` is optional and adds a link to the itch.io page.
3. `node scripts/build.mjs`.

### Colour coding

Everything is black and white. Each project owns exactly one accent colour, used for its
active video tab and nothing else. To colour code, change the five values at the top of
`assets/site.css`:

```css
--c-belong:   #000000;
--c-dryad:    #000000;
--c-dynamism: #000000;
--c-noxdrift: #000000;
--c-paws:     #000000;
```

Nothing else needs to change; posters and page chrome stay monochrome.

## Media

`scripts/media.sh` rebuilds `assets/` from the full-size masters. It needs `ffmpeg`,
`ghostscript`, `yt-dlp` and `curl`, and expects the masters next to this repository:

```bash
scripts/media.sh ../
```

- **PDFs** are recompressed to roughly a tenth of their size at 170 dpi, still sharp at
  100 % on screen.
- **Videos** are H.264 at 1080p with a bitrate cap, so every file stays under GitHub's 100 MB
  limit and starts playing after the first few hundred kilobytes. `belong-gameplay.mp4` is a
  four minute excerpt (6:30 to 10:30 of the recording), because the full twelve minutes would
  not fit under 100 MB at a quality worth showing.
- **Two trailers** only exist on YouTube; the script pulls them from the channel with
  `yt-dlp`. Three posters are the title cards from YouTube, seven are frames from the reels.
- **itch.io stills** are pulled from the two store pages.
- **Documentation pages** are rendered at 120 dpi with `pdftoppm`, about 200 KB per page.

Videos are served from this repository, not embedded from anywhere. Nothing on the page
contacts a third party — not even a font CDN.

## Local preview

```bash
python3 -m http.server 8788
# http://127.0.0.1:8788/
```

`?lang=de` or `?lang=en` forces a language; otherwise the last choice is remembered and the
browser language decides on a first visit.

## Deploying

Pushed to `main` on GitHub Pages. Because the repository is named `mxKeaton.github.io`, the
site is served from the domain root. Any static host works — all paths are relative.

## Notes

- The documentation button opens a page-sized panel (not full screen) showing the pages as
  images so they always fit the screen instead of depending on how each browser's PDF viewer
  decides to zoom. It is scrollable and closes with `Esc`, the Close button or a click on the
  backdrop. The `Download PDF` link in the header is there for text selection and search.
- `impressum.html` needs a street and house number to be complete under §5 DDG.
