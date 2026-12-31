// Every sign, and the common grammar words, grouped and searchable.

// A plain word uses the sign of the same name; "word=a.b" is spelled from those signs.
// "_" stands for a space. Word signs not listed here show up under "Other words".
const GROUPS = {
  "Pronouns": "I=ay me you=you he him=him she her we us=uh.s they them=th.eh.m "
    + "my=m.ay your=iy.oh.r his our=ow.r their=th.eh.r it=ih.t it's=ts its=ts "
    + "this that there what who=h.oo",
  "Be, have, do": "am is are was were=oo.r be been=b.ih.n have has had=h.ae.d have_to has_to "
    + "do does did done",
  "Can, will, would": "can will would would_be he_will she_will he_did she_did it_is is_to",
  "Negations": "not no n't don't doesn't=don't didn't haven't hasn't can't won't wouldn't "
    + "isn't he_didn't she_didn't he_doesn't she_doesn't he_won't she_won't",
  "Articles, prepositions, joining words": "the to of for on in=n at=ae.t by=b.ay from=fr.uh.m "
    + "with without between against versus and but or=oh.r so=s.oh if as=ae.s than=th.ae.n",
  "Questions": "when=oo.eh.n where=oo.eh.r why=oo.ay how=h.ow",
};
const SOUNDS = { consonant: "Consonants", vowel: "Vowels", blend: "Blends", ending: "Endings" };

const $ = (id) => document.getElementById(id);

function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

// A path moved to the left edge, so that signs drawn alike compare equal.
function outline(path) {
  const numbers = path.match(/-?[\d.]+/g).map(Number);
  const left = Math.min(...numbers.filter((_, i) => i % 2 === 0));
  let i = 0;
  return path.replace(/-?[\d.]+/g, (n) => (i++ % 2 ? n : n - left));
}

// The shortest way to type a sign: its own key or one of a sign that looks the same.
function shortcut(symbols, name) {
  const item = symbols.get(name);
  if (!item) return "";
  const drawn = outline(item.path);
  const ways = [...symbols.values()]
    .filter((other) => outline(other.path) === drawn)
    .flatMap((other) => [keyFor(other.name), ...Object.keys(SIGN_KEYS).filter((k) => SIGN_KEYS[k] === other.name)])
    .filter(Boolean);
  return ways.sort((a, b) => a.length - b.length)[0] || "";
}

function card(symbols, title, names, detail) {
  const items = names.map((name) => symbols.get(name));
  const figure = el("figure", "");
  const chars = items.map((item) => (item ? String.fromCodePoint(parseInt(item.code, 16)) : "?"));
  figure.append(el("div", chars.join(""), "glyph"), el("strong", title), el("small", detail));
  const keys = names.map((name) => shortcut(symbols, name));
  if (keys.every(Boolean)) figure.append(el("kbd", keys.join(" ")));
  figure.dataset.search = `${title} ${detail}`.toLowerCase();
  return figure;
}

function section(title, cards) {
  const node = el("section", "");
  const grid = el("div", "", "grid");
  grid.append(...cards);
  node.append(el("h2", title), grid);
  $("gallery").append(node);
}

function render(symbols) {
  const listed = new Set();
  for (const [title, words] of Object.entries(GROUPS)) {
    section(title, words.split(" ").map((token) => {
      const [word, spelling] = token.replaceAll("_", " ").split("=");
      const names = spelling ? spelling.split(".") : [word];
      listed.add(word);
      const sounds = names.map((name) => symbols.get(name)?.sound).filter(Boolean);
      const spelled = sounds.length === names.length ? `spelled /${sounds.join(" ")}/` : "word sign";
      const detail = word === "I" ? `${spelled}; left out before a verb` : spelled;
      return card(symbols, word, names, detail);
    }));
  }
  const all = [...symbols.values()];
  section("Other words", all
    .filter((s) => s.group === "word" && !listed.has(s.name))
    .map((s) => card(symbols, s.name, [s.name], "word sign")));
  for (const [group, title] of Object.entries(SOUNDS)) {
    section(title, all.filter((s) => s.group === group).map((s) => (s.sound
      ? card(symbols, `/${s.sound}/`, [s.name], `as in ${s.example}`)
      : card(symbols, s.name, [s.name], "ending"))));
  }
}

// Match the start of any word, so "he" finds "he will" but not "the".
function search(query) {
  const wanted = query.trim().toLowerCase();
  for (const group of document.querySelectorAll("#gallery section")) {
    let shown = 0;
    for (const figure of group.querySelectorAll("figure")) {
      figure.hidden = !` ${figure.dataset.search.replaceAll("/", " ")}`.includes(` ${wanted}`);
      shown += !figure.hidden;
    }
    group.hidden = !shown;
  }
}

$("search").addEventListener("input", (event) => search(event.target.value));

fetch("data/symbols.json", { cache: "no-store" })
  .then((response) => response.json())
  .then((data) => {
    render(new Map(data.symbols.map((s) => [s.name, s])));
    search($("search").value);
  })
  .catch((error) => {
    $("gallery").textContent = `Could not load symbols.json: ${error.message}`;
  });
