#!/usr/bin/env bash
# Regenerates assets/docs and assets/posters from the full-size masters.
# Usage: scripts/media.sh [MASTERS_DIR]   (default: the parent folder)
#
# Needs: ffmpeg, ghostscript

set -euo pipefail

MASTERS="${1:-..}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DOCS="$ROOT/assets/docs"
POSTERS="$ROOT/assets/posters"

command -v ffmpeg >/dev/null || { echo "ffmpeg is missing" >&2; exit 1; }
command -v gs >/dev/null || { echo "ghostscript is missing" >&2; exit 1; }

mkdir -p "$DOCS" "$POSTERS"

# --- Documentation -----------------------------------------------------------
# 19–75 MB originals become 2–4 MB, still sharp at 100 % on screen.
compress_pdf() {
  local src="$MASTERS/$1" out="$DOCS/$2.pdf"
  [ -f "$src" ] || { echo "skip (missing): $1" >&2; return 0; }
  gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.6 -dPDFSETTINGS=/printer \
     -dNOPAUSE -dQUIET -dBATCH -dDetectDuplicateImages=true \
     -dColorImageResolution=170 -dGrayImageResolution=170 -dMonoImageResolution=400 \
     -dColorImageDownsampleType=/Bicubic \
     -o "$out" "$src"
  printf '%-24s %s\n' "$2.pdf" "$(du -h "$out" | cut -f1)"
}

compress_pdf 3143726_Melcher_BelongProjectDocumentation.pdf belong
compress_pdf 3143726_Melcher_DryadProjectDocumentation.pdf dryad
compress_pdf 3143726_Melcher_DynamismAndSynesthesiaProjectDocumentation.pdf dynamism
compress_pdf 3143726_Melcher_NoxdriftProjectDocumentation.pdf noxdrift
compress_pdf 3143726_Melcher_PawsAndLeavesProjectDocumentation.pdf paws-and-leaves

# --- Posters -----------------------------------------------------------------
# One representative frame per reel, 1440 px wide.
poster() {
  local src="$MASTERS/$1" at="$2" out="$POSTERS/$3.jpg"
  [ -f "$src" ] || { echo "skip (missing): $1" >&2; return 0; }
  ffmpeg -v error -y -ss "$at" -i "$src" -frames:v 1 -vf "scale=1440:-2" -q:v 4 "$out"
  printf '%-24s at %ss\n' "$3.jpg" "$at"
}

poster 3143726_Melcher_BelongShowreel.mp4 62 belong
poster 3143726_Melcher_DryadShowreel.mp4 40 dryad
poster 3143726_Melcher_DryadTechnicalShowreel.mp4 25 dryad-technical
poster 3143726_Melcher_PawsAndLeavesSeasonsShowreel.mp4 36 paws-and-leaves
poster 3143726_Melcher_PawsAndLeavesAnimalsShowreel.mp4 33 paws-and-leaves-animals

# --- Posters for reels that only exist on YouTube ---------------------------
# BpQghww_IAE = bachelor project gameplay, cy6Xe4qQe4s = Noxdrift trailer,
# NqING2Bdr-g = Belong trailer.
yt_poster() {
  local id="$1" out="$POSTERS/$2.jpg"
  curl -fsS -o "/tmp/yt-$id.jpg" "https://i.ytimg.com/vi/$id/maxresdefault.jpg" \
    || curl -fsS -o "/tmp/yt-$id.jpg" "https://i.ytimg.com/vi/$id/hqdefault.jpg" \
    || { echo "skip (no thumbnail): $id" >&2; return 0; }
  ffmpeg -v error -y -i "/tmp/yt-$id.jpg" -vf "scale=1440:-2" -q:v 4 "$out"
  printf '%-24s from YouTube %s\n' "$2.jpg" "$id"
}

yt_poster BpQghww_IAE dynamism
yt_poster cy6Xe4qQe4s noxdrift
yt_poster NqING2Bdr-g belong-trailer

echo
echo "done. now run: node scripts/build.mjs"
