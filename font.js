// Load the shorthand font, checking with the server each time: a browser would
// otherwise keep a cached copy after a rebuild, and new signs would show as blanks.
fetch("data/Shorthand.ttf", { cache: "no-cache" })
  .then((response) => response.arrayBuffer())
  .then((bytes) => document.fonts.add(new FontFace("Shorthand", bytes)));
