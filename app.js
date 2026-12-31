// Flashcards for the symbols in data/symbols.json, drawn with data/Shorthand.ttf.

// Read drill buttons, one per sound, grouped roughly by how the sound is made.
// Only symbols listed here are drilled.
const PICKER = [
  "p b t d k g ch j",
  "f v th s z sh h",
  "m n ng l r",
  "iy ih ey eh ae ah uh",
  "uu oo oh oy ay ow wi wu",
  // Blends have no key of their own, so they are clicked in both drills.
  "st str sk skr ts ds tion",
  "pr br tr kr gr fr thr",
  "pl bl kl sl",
  "nd nt ns mn nm",
  "rt rs rl lr",
  "sp dr mp",
  "ks kst ld kt",
].map((row) => row.split(" "));
const STORE = "shorthand-progress";
const KEYS_STORE = "shorthand-keyboard";

const $ = (id) => document.getElementById(id);
let symbols = new Map();
let progress = JSON.parse(localStorage.getItem(STORE) || "{}");
let mode = "read";
let card = null;
let answered = false;
// Whether the keyboard shows in each drill. In the write drill it gives the answer away.
const showKeys = { read: true, write: false, ...JSON.parse(localStorage.getItem(KEYS_STORE) || "{}") };
const tally = { right: 0, total: 0 };

const char = (item) => String.fromCodePoint(parseInt(item.code, 16));

function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const ipa = (item) => `/${item.sound}/`;
const label = (item) => (item.sound ? `${ipa(item)} as in “${item.example}”` : item.name);

function deck() {
  const groups = [...document.querySelectorAll(".filters input:checked")].map((box) => box.value);
  const drilled = new Set(PICKER.flat());
  return [...symbols.values()].filter((s) => groups.includes(s.group) && drilled.has(s.name));
}

// Cards in a low box (new or recently missed) come up far more often.
function pick() {
  const cards = deck().filter((s) => s !== card);
  const weights = cards.map((s) => 1 / 2 ** (progress[`${mode}:${s.code}`] || 0));
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  return cards.find((_, i) => (roll -= weights[i]) <= 0) || cards[0];
}

function next() {
  card = pick();
  answered = false;
  $("feedback").textContent = "";
  $("feedback").className = "";
  $("reveal").replaceChildren();
  $("next").hidden = true;
  showKeyboard();
  showBlends();
  document.activeElement.blur();
  $("prompt").replaceChildren();
  if (!card) {
    $("instruction").textContent = "Tick at least one group.";
    return;
  }
  showInstruction();
  if (mode === "read") {
    $("prompt").append(el("span", char(card), "glyph"));
  } else {
    $("prompt").append(el("span", card.sound ? ipa(card) : card.name));
    if (card.example) $("prompt").append(el("small", `as in “${card.example}”`));
  }
  // A short window may have scrolled down to show the last result.
  window.scrollTo(0, 0);
}

function showInstruction() {
  const blend = card.group === "blend";
  let text;
  if (mode === "write") {
    text = blend
      ? "Click the symbol for this blend, or hold Shift and spell it."
      : "Type the symbol for this sound.";
  } else if (showKeys.read) {
    text = blend
      ? "What sound is this? Click it, or hold Shift and spell it."
      : "What sound is this? Click it or press its key.";
  } else {
    text = blend
      ? "What sound is this? Hold Shift and spell it."
      : "What sound is this? Press its key.";
  }
  $("instruction").textContent = text;
}

function figure(item, caption) {
  const node = document.createElement("figure");
  node.append(el("div", char(item), "glyph"), el("figcaption", caption));
  return node;
}

function finish(correct, typed) {
  answered = true;
  tally.total += 1;
  tally.right += correct ? 1 : 0;
  const key = `${mode}:${card.code}`;
  progress[key] = correct ? Math.min((progress[key] || 0) + 1, 5) : 0;
  localStorage.setItem(STORE, JSON.stringify(progress));

  $("feedback").textContent = correct ? "Correct" : "Not quite";
  $("feedback").className = correct ? "good" : "bad";
  if (mode === "read") {
    const wrong = !correct && typed ? `, not ${ipa(typed)}` : "";
    $("reveal").append(el("p", label(card) + wrong));
  } else {
    if (!correct && typed) $("reveal").append(figure(typed, `your answer: ${typed.name}`));
    const key = keyFor(card.name);
    $("reveal").append(figure(card, key ? `key: ${key}` : card.name));
  }
  $("score").textContent = `${tally.right} / ${tally.total} this session`;
  $("next").hidden = false;
  $("next").focus({ preventScroll: true });
  // Only a window too short for the result scrolls; next() scrolls back.
  $("next").scrollIntoView({ block: "nearest" });
}

// Both drills answer by naming a symbol: a picker button or key to read, a key map entry to write.
function answer(name) {
  const typed = symbols.get(name);
  if (answered || !card || !typed) return;
  // Symbols drawn identically are all accepted.
  finish(typed.path === card.path, typed);
}

// Both drills share one QWERTY layout, with the Shift symbol above the plain one.
// `face` decides what a key shows: its sound (to read) or its symbol (to write).
function buildLayout(container, face, className) {
  for (const row of ROWS) {
    const line = el("div", "", "row");
    for (const letter of row) {
      const key = el("div", "", "key");
      for (const stroke of [letter.toUpperCase(), letter]) {
        const item = symbols.get(KEYS[stroke]);
        const button = el("button", item ? face(item) : "", className);
        button.type = "button";
        button.disabled = !item;
        if (item) {
          button.dataset.group = item.group;
          button.title = label(item);
          button.addEventListener("click", () => answer(item.name));
        }
        key.append(button);
      }
      key.append(el("div", letter, "letter"));
      line.append(key);
    }
    container.append(line);
  }
  container.append(el("small", "Top of each key: Shift"));
}

function buildPicker() {
  buildLayout($("picker"), (item) => item.sound, "sound");
  // Blends have no key, so their sounds are listed under the keyboard.
  for (const names of PICKER) {
    const blends = names.map((name) => symbols.get(name)).filter((item) => item?.group === "blend");
    if (!blends.length) continue;
    const line = el("div", "", "row blend-row");
    for (const item of blends) {
      const button = el("button", item.sound, "sound");
      button.type = "button";
      button.dataset.group = item.group;
      button.title = label(item);
      button.addEventListener("click", () => answer(item.name));
      line.append(button);
    }
    $("picker").append(line);
  }
}

const shuffle = (items) => items
  .map((item) => [Math.random(), item])
  .sort((a, b) => a[0] - b[0])
  .map(([, item]) => item);

// The write drill's answers for a blend: the right symbol and three that are easy to
// confuse with it (same first or last letter, or the same family in PICKER).
function showBlends() {
  const show = mode === "write" && card?.group === "blend";
  $("blends").hidden = !show;
  $("blends").replaceChildren();
  if (!show) return;
  const family = PICKER.find((names) => names.includes(card.name));
  const related = (item) => family.includes(item.name)
    || item.name[0] === card.name[0] || item.name.at(-1) === card.name.at(-1);
  const others = shuffle(deck().filter((s) => s.group === "blend" && s.path !== card.path));
  const wrong = [...others.filter(related), ...others.filter((s) => !related(s))].slice(0, 3);
  for (const item of shuffle([card, ...wrong])) {
    const button = el("button", char(item), "glyph");
    button.type = "button";
    button.addEventListener("click", () => answer(item.name));
    $("blends").append(button);
  }
}

// Only the ticked groups can be picked.
function showKeyboard() {
  const shown = showKeys[mode];
  $("picker").hidden = mode !== "read" || !shown || !card;
  $("keyboard").hidden = mode !== "write" || !shown;
  $("toggle-keys").textContent = shown ? "Hide keyboard" : "Show keyboard";
  $("cards").classList.toggle("wide", shown);
  const groups = [...document.querySelectorAll(".filters input:checked")].map((box) => box.value);
  for (const button of document.querySelectorAll("#picker button, #keyboard button")) {
    if (!button.dataset.group) continue;
    const off = !groups.includes(button.dataset.group);
    button.disabled = off;
    if (button.closest(".blend-row")) button.hidden = off;
  }
}

function setMode(value) {
  mode = value;
  for (const name of ["read", "write"]) $(`mode-${name}`).setAttribute("aria-pressed", name === mode);
  next();
}

const chords = shiftChords({ emit: answer });
document.addEventListener("keyup", chords.keyup);
window.addEventListener("blur", chords.cancel);

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (chords.keydown(event)) return;
  // Enter on a button or link reached with Tab still presses it.
  if (answered && event.key === "Enter" && !event.target.matches("a, button:not(#next)")) {
    event.preventDefault();
    next();
  } else if (Object.hasOwn(KEYS, event.key)) {
    event.preventDefault();
    answer(KEYS[event.key]);
  }
});

$("next").addEventListener("click", next);
$("mode-read").addEventListener("click", () => setMode("read"));
$("mode-write").addEventListener("click", () => setMode("write"));
document.querySelectorAll(".filters input").forEach((box) => box.addEventListener("change", next));
$("toggle-keys").addEventListener("click", () => {
  showKeys[mode] = !showKeys[mode];
  localStorage.setItem(KEYS_STORE, JSON.stringify(showKeys));
  $("toggle-keys").blur();
  showKeyboard();
  if (card) showInstruction();
});
$("reset").addEventListener("click", () => {
  if (!confirm("Forget which cards you know?")) return;
  progress = {};
  localStorage.removeItem(STORE);
});

fetch("data/symbols.json", { cache: "no-store" })
  .then((response) => response.json())
  .then((data) => {
    symbols = new Map(data.symbols.map((s) => [s.name, s]));
    buildLayout($("keyboard"), char, "glyph");
    buildPicker();
    setMode("read");
  })
  .catch((error) => {
    $("instruction").textContent = `Could not load symbols.json: ${error.message}`;
  });
