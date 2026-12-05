#!/usr/bin/env bash
# Rebuilds everything under assets/ from the full-size masters.
# Usage: scripts/media.sh [MASTERS_DIR]   (default: the parent folder)
#
# Needs: ffmpeg, ghostscript, yt-dlp, curl
#
# The masters (full-size videos, original PDFs) are not in this repository.
# Two trailers only exist on YouTube; yt-dlp fetches them from the channel.

set -euo pipefail

MASTERS="${1:-..}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DOCS="$ROOT/assets/docs"
POSTERS="$ROOT/assets/posters"
VIDEO="$ROOT/assets/video"
ITCH="$ROOT/assets/itch"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

for bin in ffmpeg gs pdftoppm yt-dlp curl; do
  command -v "$bin" >/dev/null || { echo "missing: $bin" >&2; exit 1; }
done

mkdir -p "$DOCS" "$POSTERS" "$VIDEO" "$ITCH"

# --- Documentation -----------------------------------------------------------
# 19–75 MB originals become 2–4 MB, still sharp at 100 % on screen.
pdf() {
  local src="$MASTERS/$1" out="$DOCS/$2.pdf"
  [ -f "$src" ] || { echo "skip (missing): $1" >&2; return 0; }
  gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.6 -dPDFSETTINGS=/printer \
     -dNOPAUSE -dQUIET -dBATCH -dDetectDuplicateImages=true \
     -dColorImageResolution=170 -dGrayImageResolution=170 -dMonoImageResolution=400 \
     -dColorImageDownsampleType=/Bicubic -o "$out" "$src"
  printf 'pdf   %-26s %s\n' "$2.pdf" "$(du -h "$out" | cut -f1)"
}

pdf 3143726_Melcher_BelongProjectDocumentation.pdf belong
pdf 3143726_Melcher_DryadProjectDocumentation.pdf dryad
pdf 3143726_Melcher_DynamismAndSynesthesiaProjectDocumentation.pdf dynamism
pdf 3143726_Melcher_NoxdriftProjectDocumentation.pdf noxdrift
pdf 3143726_Melcher_PawsAndLeavesProjectDocumentation.pdf paws-and-leaves

# --- Documentation page images ----------------------------------------------
# The overlay shows pages as images, so they always fit the screen.
pages() { # slug pdf-name
  local out="$DOCS/pages/$1" i=0
  rm -rf "$out"; mkdir -p "$out"
  pdftoppm -r 120 -jpeg -jpegopt quality=80 "$MASTERS/$2" "$out/p"
  for f in $(ls "$out"/p-*.jpg | sort); do
    i=$((i + 1)); mv "$f" "$out/$i.jpg"
  done
  printf 'pages %-26s %s pages, %s\n' "$1" "$i" "$(du -sh "$out" | cut -f1)"
}

pages belong         3143726_Melcher_BelongProjectDocumentation.pdf
pages dryad          3143726_Melcher_DryadProjectDocumentation.pdf
pages dynamism       3143726_Melcher_DynamismAndSynesthesiaProjectDocumentation.pdf
pages noxdrift       3143726_Melcher_NoxdriftProjectDocumentation.pdf
pages paws-and-leaves 3143726_Melcher_PawsAndLeavesProjectDocumentation.pdf

# --- Videos ------------------------------------------------------------------
# H.264 with a bitrate cap, so every file stays well under GitHub's 100 MB
# limit and still starts playing after the first few hundred kilobytes.
# src out width crf maxrate [start] [length]
video() {
  local src="$1" out="$VIDEO/$2" w="$3" crf="$4" max="$5" ss="${6:-}" dur="${7:-}"
  [ -f "$src" ] || { echo "skip (missing): $src" >&2; return 0; }
  local trim=()
  [ -n "$ss" ] && trim+=(-ss "$ss")
  [ -n "$dur" ] && trim+=(-t "$dur")
  ffmpeg -v error -y "${trim[@]}" -i "$src" -vf "scale=$w:-2" \
    -c:v libx264 -profile:v high -crf "$crf" -maxrate "$max" -bufsize "$((${max%k} * 2))k" \
    -preset medium -pix_fmt yuv420p -c:a aac -b:a 128k -ac 2 -movflags +faststart "$out"
  printf 'video %-26s %8s\n' "$2" "$(du -h "$out" | cut -f1)"
}

# Trailers that only exist on YouTube (his own channel).
trailer() {
  local id="$1" out="$2"
  [ -f "$TMP/$id.mp4" ] || yt-dlp -q -f "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[ext=mp4]" \
    --no-playlist -o "$TMP/$id.%(ext)s" "https://www.youtube.com/watch?v=$id"
  video "$TMP/$id.mp4" "$out" 1920 26 2400k
}

video "$MASTERS/3143726_Melcher_BelongShowreel.mp4"            belong-showreel.mp4   1920 26 2400k
video "$MASTERS/3143726_Melcher_BelongGameplayVideo.mp4"       belong-gameplay.mp4   1920 26 2400k 6:30 4:00
video "$MASTERS/3143726_Melcher_DryadShowreel.mp4"             dryad-showreel.mp4    1920 26 2400k
video "$MASTERS/3143726_Melcher_DryadTechnicalShowreel.mp4"    dryad-technical.mp4   1920 26 2400k
video "$MASTERS/3143726_Melcher_DynamismAndSynesthesiaGameplayVideo.mp4" dynamism-gameplay.mp4 1920 26 2400k
video "$MASTERS/3143726_Melcher_NoxdriftGameplayVideo.mp4"     noxdrift-gameplay.mp4 1920 26 2400k
video "$MASTERS/3143726_Melcher_PawsAndLeavesSeasonsShowreel.mp4"  paws-seasons.mp4  1920 26 2400k
video "$MASTERS/3143726_Melcher_PawsAndLeavesAnimalsShowreel.mp4"  paws-animals.mp4  1920 26 2400k

trailer NqING2Bdr-g belong-trailer.mp4
trailer cy6Xe4qQe4s noxdrift-trailer.mp4

# --- Posters -----------------------------------------------------------------
# Seven come from the reels at a chosen second; three are the title cards the
# channel uses on YouTube.
poster() {
  local src="$VIDEO/$1" at="$2" out="$POSTERS/$3.jpg"
  [ -f "$src" ] || { echo "skip (missing): $1" >&2; return 0; }
  ffmpeg -v error -y -ss "$at" -i "$src" -frames:v 1 -vf "scale=1440:-2" -q:v 4 "$out"
  printf 'still %-26s at %ss\n' "$3.jpg" "$at"
}

poster belong-showreel.mp4  62  belong
poster belong-gameplay.mp4  60  belong-gameplay
poster dryad-showreel.mp4   40  dryad
poster dryad-technical.mp4  25  dryad-technical
poster noxdrift-gameplay.mp4 100 noxdrift-gameplay
poster paws-seasons.mp4     36  paws-and-leaves
poster paws-animals.mp4     33  paws-and-leaves-animals

ytcard() { # id out
  curl -fsS -o "$TMP/$1.jpg" "https://i.ytimg.com/vi/$1/maxresdefault.jpg"
  ffmpeg -v error -y -i "$TMP/$1.jpg" -vf "scale=1440:-2" -q:v 4 "$POSTERS/$2.jpg"
  printf 'still %-26s YouTube %s\n' "$2.jpg" "$1"
}

ytcard BpQghww_IAE dynamism
ytcard NqING2Bdr-g  belong-trailer
ytcard cy6Xe4qQe4s  noxdrift-trailer

# --- itch.io screenshots -----------------------------------------------------
# Two gameplay stills per other game, taken from the store pages.
itch() {
  curl -fsS -o "$TMP/$2.png" "https://img.itch.zone/$1"
  ffmpeg -v error -y -i "$TMP/$2.png" -vf "scale=1000:-2" -q:v 4 "$ITCH/$2.jpg"
  printf 'itch  %-26s\n' "$2.jpg"
}

itch "aW1hZ2UvMTM2OTMyMy84MjEwNzY1LnBuZw==/original/K6ywEi.png" waldeinsamkeit-1
itch "aW1hZ2UvMTM2OTMyMy84MjEwNzkzLnBuZw==/original/Jc9esW.png" waldeinsamkeit-2
itch "aW1hZ2UvMTEyMjE5MS82NDg4OTUxLnBuZw==/original/x3Wecs.png" jomm-1
itch "aW1hZ2UvMTEyMjE5MS82NDg4OTUzLnBuZw==/original/YLghkm.png" jomm-2

echo
echo "done. now run: node scripts/build.mjs"
