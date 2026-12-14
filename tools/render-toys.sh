#!/bin/sh
# Run from the repository root with Blender 4.3, ImageMagick 7 and DejaVu Sans installed.
set -eu
mkdir -p render
blender -b --python-exit-code 1 -P tools/toys.py -- first second third fourth
for i in 0 1 2 3 4 5 6 7 8 9 10 11; do
  magick "render/$i.png" -resize 384x384 -quality 92 "play/toy-$i.webp"
done
