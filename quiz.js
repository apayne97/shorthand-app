// Quiz on whole words or sentences: write them in shorthand, or read them back.

const $ = (id) => document.getElementById(id);
const symbols = new Map();
// Blends that stand for a beginning at the start of a longer word (see rules.md).
const BEGINNINGS = ["ks", "nt", "kt", "ts", "ds"];
const tally = { right: 0, total: 0 };
let questions = { words: [], sentences: [], beginnings: [] };
let question = null; // A list of {word, punctuation, spelling}.
let typed = []; // Words written so far, each a list of sign names.
let checked = false;

const chosen = (name) => document.querySelector(`input[name="${name}"]:checked`).value;

function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const chars = (names) => names.map((name) => String.fromCodePoint(parseInt(symbols.get(name).code, 16))).join("");
// Answers are graded by what is drawn, not by which signs were typed: "of course" is one sign
// that looks exactly like "v" then "k", and "pl" looks like "play/place".
// The "nt" blend and the "n't" ("not") sign differ only in length, so either one is accepted.
const SAME_SIGN = { "n't": "nt", not: "nt" };

// Every pen stroke of a word: its outline, and how far along the word it starts.
function strokes(names) {
  let at = 0;
  return names
    // The "ng" sign already says "ing", so an "ih" written in front of it changes nothing.
    .filter((name, i) => !(name === "ih" && names[i + 1] === "ng"))
    .flatMap((name) => {
      const { path, width } = symbols.get(SAME_SIGN[name] || name);
      const found = path.match(/M[^M]*/g).map((stroke) => {
        const numbers = stroke.match(/-?[\d.]+/g).map(Number);
        const left = Math.min(...numbers.filter((_, i) => i % 2 === 0));
        let i = 0;
        const outline = stroke.trim().replace(/-?[\d.]+/g, (n) => (i++ % 2 ? n : n - left));
        return { outline, left: at + left };
      });
      at += width;
      return found;
    });
}

// The same strokes in the same order, about equally spaced. Combined signs sit a little
// tighter than the same signs typed one by one, so the spacing is only compared roughly.
function looksLike(first, second) {
  const [a, b] = [strokes(first), strokes(second)];
  return a.length === b.length && a.every((stroke, i) => stroke.outline === b[i].outline
    && Math.abs((stroke.left - a[0].left) - (b[i].left - b[0].left)) < 100);
}
const plain = (word) => word.toLowerCase().replace(/[^a-z0-9@& ]/g, "");

// Match the answer's words to the question's in order (longest common subsequence).
// Returns which question words were matched and how many answer words were not.
function align(want, got, same) {
  const best = want.map(() => []);
  const score = (i, j) => (i < want.length && j < got.length ? best[i][j] : 0);
  for (let i = want.length - 1; i >= 0; i -= 1) {
    for (let j = got.length - 1; j >= 0; j -= 1) {
      best[i][j] = Math.max(same(want[i], got[j]) ? 1 + score(i + 1, j + 1) : 0, score(i + 1, j), score(i, j + 1));
    }
  }
  const hit = want.map(() => false);
  let used = 0;
  for (let i = 0, j = 0; i < want.length && j < got.length;) {
    if (same(want[i], got[j]) && best[i][j] === 1 + score(i + 1, j + 1)) {
      hit[i] = true;
      used += 1;
      i += 1;
      j += 1;
    } else if (score(i + 1, j) >= score(i, j + 1)) i += 1;
    else j += 1;
  }
  return { hit, extra: got.length - used };
}

function showTyped() {
  const words = typed.map(chars).join(" ");
  $("typed").textContent = words;
}

function add(name) {
  if (checked || chosen("mode") !== "write" || !symbols.has(name)) return;
  if (!typed.length) typed.push([]);
  typed.at(-1).push(name);
  showTyped();
}

function space() {
  if (typed.at(-1)?.length) typed.push([]);
  showTyped();
}

function erase() {
  if (typed.at(-1)?.length) typed.at(-1).pop();
  else typed.pop();
  showTyped();
}

function next() {
  const pool = questions[chosen("length")];
  const others = pool.filter((q) => q !== question);
  question = others[Math.floor(Math.random() * others.length)];
  typed = [];
  checked = false;
  const write = chosen("mode") === "write";
  $("instruction").textContent = write
    ? "Type this in shorthand. Space between words; hold Shift to spell a blend or ending."
    : "Type what this says in English.";
  $("prompt").replaceChildren(...(write
    ? [el("span", question.map((part) => part.word + part.punctuation).join(" "))]
    : question.filter((part) => part.spelling.length)
      .map((part) => el("span", chars(part.spelling), "glyph"))));
  $("typed").hidden = !write;
  $("english").hidden = write;
  $("english").value = "";
  $("english").readOnly = false;
  showTyped();
  for (const id of ["pending", "feedback", "result"]) $(id).textContent = "";
  $("feedback").className = "";
  $("check").textContent = "Check (Enter)";
  if (!write) $("english").focus();
}

function check() {
  const write = chosen("mode") === "write";
  // A word with no signs (the dropped "I") may be written or left out.
  const want = question.map((part) => ({ ...part, optional: !part.spelling.length }));
  let got;
  let same;
  if (write) {
    got = typed.filter((word) => word.length);
    // "It's" and "its" are written like "it is", and the older "ih" then "ts" still counts.
    same = (part, word) => looksLike(part.optional ? ["ay"] : part.spelling, word)
      || (plain(part.word) === "its" && looksLike(["ih", "ts"], word));
  } else {
    got = $("english").value.split(/\s+/).map(plain).filter(Boolean);
    want.splice(0, want.length, ...want.flatMap((part) => part.word.split(" ").map((word) => ({ ...part, word }))));
    same = (part, word) => plain(part.word) === word;
  }
  if (!got.length) return;
  const { hit, extra } = align(want, got, same);
  const missed = want.filter((part, i) => !hit[i] && !part.optional).length;
  const right = !missed && !extra;
  checked = true;
  tally.total += 1;
  tally.right += right ? 1 : 0;
  $("english").readOnly = true;
  $("feedback").textContent = right ? "Correct" : `Not quite${extra ? `: ${extra} of your words did not match` : ""}`;
  if (!right && write && question.length === 1) {
    $("feedback").textContent = `Not quite: you typed ${got.map((word) => word.join(" + ")).join(", ")}; `
      + `expected ${question[0].spelling.join(" + ")}`;
  }
  $("feedback").className = right ? "good" : "bad";
  const words = el("div", "", "words");
  want.forEach((part, i) => {
    const node = el("figure", "", hit[i] || part.optional ? "" : "wrong");
    node.append(el("div", chars(part.spelling), "glyph"), el("figcaption", part.word));
    node.title = part.spelling.map((name) => keyFor(name) || name).join(" ");
    words.append(node);
  });
  $("result").replaceChildren(words);
  $("score").textContent = `${tally.right} / ${tally.total} this session`;
  $("check").textContent = "Next (Enter)";
}

const submit = () => (checked ? next() : check());

const chords = shiftChords({
  emit: add,
  onChange: (held) => { $("pending").textContent = held ? `Shift + ${held}` : ""; },
  onUnknown: (held) => { $("pending").textContent = `No blend or ending is typed ⇧${held}.`; },
});
document.addEventListener("keyup", chords.keyup);
window.addEventListener("blur", chords.cancel);

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || !question) return;
  // Enter on a link or button reached with Tab presses it.
  if (event.key === "Enter" && !event.target.matches("a, button")) {
    chords.keydown(event); // writes any chord still held
    event.preventDefault();
    if (!event.repeat) submit();
    return;
  }
  if (checked || chosen("mode") !== "write" || event.target.matches("a, button, input")) return;
  if (chords.keydown(event)) return;
  const name = SIGN_KEYS[event.key] || (Object.hasOwn(KEYS, event.key) ? KEYS[event.key] : null);
  if (name) add(name);
  else if (event.key === " ") space();
  else if (event.key === "Backspace") erase();
  else return;
  event.preventDefault();
});

$("check").addEventListener("click", () => {
  $("check").blur();
  submit();
});
for (const box of document.querySelectorAll(".filters input")) {
  box.addEventListener("change", () => {
    box.blur();
    next();
  });
}

fetch("data/symbols.json", { cache: "no-store" })
  .then((response) => response.json())
  .then((data) => {
    for (const symbol of data.symbols) symbols.set(symbol.name, symbol);
    // Leave out anything that names a sign which no longer exists.
    const sentences = TEXT.map((sentence) => sentence.split(" ").map(parse))
      .filter((parts) => parts.every((part) => part.spelling.every((name) => symbols.has(name))));
    const words = new Map();
    for (const part of sentences.flat()) {
      if (part.spelling.length) words.set(part.word.toLowerCase(), [{ ...part, punctuation: "" }]);
    }
    const beginnings = [...words.values()]
      .filter(([{ spelling }]) => spelling.length > 1 && BEGINNINGS.includes(spelling[0]));
    questions = { words: [...words.values()], sentences, beginnings };
    next();
  })
  .catch((error) => {
    $("instruction").textContent = `Could not load symbols.json: ${error.message}`;
  });
