// A practice text in shorthand beside its English, using every symbol.

const $ = (id) => document.getElementById(id);

function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function render(symbols) {
  const unused = new Set(symbols.keys());
  const unknown = new Set();
  for (const sentence of TEXT) {
    const shorthand = el("p", "", "shorthand");
    const english = [];
    for (const { word, punctuation, spelling } of sentence.split(" ").map(parse)) {
      const chars = spelling.map((name) => {
        const item = symbols.get(name);
        if (!item) {
          unknown.add(name);
          return "?";
        }
        unused.delete(name);
        return String.fromCodePoint(parseInt(item.code, 16));
      });
      const sign = el("span", chars.join(""), "glyph");
      sign.title = `${word}: ${spelling.join(" + ")}`;
      if (spelling.length) shorthand.append(sign, punctuation ? el("span", punctuation, "mark") : "", " ");
      english.push(word + punctuation);
    }
    const translation = el("p", english.join(" "), "english");
    translation.tabIndex = 0;
    $("text").append(shorthand, translation);
  }
  const notes = [];
  if (unused.size) notes.push(`Not in the text yet: ${[...unused].join(", ")}.`);
  if (unknown.size) notes.push(`No sign called: ${[...unknown].join(", ")}.`);
  $("notes").textContent = notes.join(" ");
}

$("hide-english").addEventListener("change", (event) => {
  $("text").classList.toggle("hidden-english", event.target.checked);
});

fetch("data/symbols.json", { cache: "no-store" })
  .then((response) => response.json())
  .then((data) => render(new Map(data.symbols.map((s) => [s.name, s]))))
  .catch((error) => {
    $("notes").textContent = `Could not load symbols.json: ${error.message}`;
  });
