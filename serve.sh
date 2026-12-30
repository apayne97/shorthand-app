#!/bin/sh
# Serve the flashcards at http://127.0.0.1:4466/
# The alphabet is read from the shorthand repo checked out next to this one.
cd "$(dirname "$0")"
data="${SHORTHAND_DIR:-../shorthand}"
[ -f "$data/symbols.json" ] || { echo "No symbols.json in $data (clone apayne97/shorthand there)" >&2; exit 1; }
[ -e data ] || ln -s "$data" data
exec python3 -m http.server 4466 --bind 127.0.0.1
