// Type a handwritten page back in as signs and export it as symbol names.

const STORE = "shorthand-transcription";
const MARKS = [".", ",", "?", "!"];
// Switches between shorthand and ordinary letters, for acronyms and the like.
const PLAIN_KEY = "`";

const $ = (id) => document.getElementById(id);
const symbols = new Map();
// Tokens are {sign, unsure}, {plain}, {mark}, {space} or {newline}. The caret sits before tokens[caret].
const saved = JSON.parse(localStorage.getItem(STORE) || "{}");
let tokens = saved.tokens || [];
let caret = tokens.length;
let plain = false;

function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

const char = (item) => String.fromCodePoint(parseInt(item.code, 16));

// One line of text per line written. Signs in a word are joined by "+", words are
// separated by spaces, spaces inside a sign's name become "_" and "(?)" means unsure.
// "^" comes before a capitalized word; "_" opens and closes an underlined name or acronym.
// Ordinary letters are wrapped in braces, as in "{NASA}".
function serialize() {
  let text = "";
  let joined = false;
  let underlined = false;
  for (const [i, token] of tokens.entries()) {
    if (token.newline) {
      text += "\n";
      underlined = false;
      joined = false;
      continue;
    } else if (token.mark === "^" || (token.mark === "_" && !underlined)) {
      // These lead the sign that follows them.
      text += (joined ? "+" : "") + token.mark;
      underlined ||= token.mark === "_";
      joined = false;
      continue;
    } else if (token.mark === "_") {
      text += "_";
      underlined = false;
      continue;
    }
    if (token.plain) {
      // Neighboring letters share one pair of braces.
      if (tokens[i - 1]?.plain) text = `${text.slice(0, -1)}${token.plain}}`;
      else text += `${joined ? "+" : ""}{${token.plain}}`;
    } else if (token.space) text += " ";
    else if (token.mark) text += ` ${token.mark}`;
    else text += (joined ? "+" : "") + token.sign.replaceAll(" ", "_") + (token.unsure ? "(?)" : "");
    joined = Boolean(token.sign || token.plain);
  }
  return text;
}

function output() {
  const english = $("english").value.trim();
  return serialize() + (english ? `\n\nEnglish:\n${english}` : "") + "\n";
}

function store() {
  localStorage.setItem(STORE, JSON.stringify({ tokens, english: $("english").value }));
  $("output").value = output();
}

function render() {
  const lines = [el("div", "", "line")];
  const caretNode = el("span", "", "caret");
  let underlined = false;
  tokens.forEach((token, i) => {
    if (i === caret) lines.at(-1).append(caretNode);
    if (token.newline) {
      lines.push(el("div", "", "line"));
      underlined = false;
      return;
    }
    let node;
    if (token.space) node = el("span", " ", "token space");
    else if (token.mark) node = el("span", token.mark, "token mark");
    else if (token.plain) node = el("span", token.plain, "token plain");
    else {
      const item = symbols.get(token.sign);
      node = el("span", item ? char(item) : "�", "token glyph");
      node.title = token.sign;
      node.classList.toggle("unsure", Boolean(token.unsure));
    }
    if (token.mark === "_") underlined = !underlined;
    else node.classList.toggle("underlined", underlined);
    // Click the left or right half of a sign to put the caret on that side of it.
    node.addEventListener("click", (event) => {
      event.stopPropagation();
      const box = node.getBoundingClientRect();
      move(event.clientX > box.left + box.width / 2 ? i + 1 : i);
    });
    lines.at(-1).append(node);
  });
  if (caret === tokens.length) lines.at(-1).append(caretNode);
  lines.forEach((line) => line.addEventListener("click", (event) => {
    event.stopPropagation();
    move(lineEnd(lines.indexOf(line)));
  }));
  $("page").replaceChildren(...lines);
  caretNode.scrollIntoView({ block: "nearest" });
  const before = tokens[caret - 1];
  $("current").textContent = before?.sign ? `Before the cursor: ${before.sign}${before.unsure ? " (unsure)" : ""}` : "";
  store();
}

// Index of the newline that ends line number `n`, or the end of the text.
function lineEnd(n) {
  const breaks = tokens.flatMap((token, i) => (token.newline ? [i] : []));
  return breaks[n] ?? tokens.length;
}

function move(to) {
  caret = Math.max(0, Math.min(to, tokens.length));
  render();
}

function insert(token) {
  tokens.splice(caret, 0, token);
  $("status").textContent = "";
  move(caret + 1);
}

function remove(at) {
  if (at < 0 || at >= tokens.length) return;
  tokens.splice(at, 1);
  move(at);
}

function toggleUnsure() {
  const token = tokens[caret - 1];
  if (!token?.sign) return;
  token.unsure = !token.unsure;
  render();
}

function togglePlain() {
  plain = !plain;
  $("plain").setAttribute("aria-pressed", plain);
  $("page").classList.toggle("plain-mode", plain);
}

// Buttons give up focus so that Space and Enter keep writing instead of pressing them again.
function onClick(button, action) {
  button.type = "button";
  button.addEventListener("click", () => {
    button.blur();
    action();
  });
}

function buildKeyboard() {
  for (const row of ROWS) {
    const line = el("div", "", "row");
    for (const letter of row) {
      const key = el("div", "", "key");
      for (const stroke of [letter.toUpperCase(), letter]) {
        // Shift on a key with no sound of its own may still write a word.
        const item = symbols.get(KEYS[stroke] || (stroke !== letter && CHORDS[letter]));
        const button = el("button", item ? char(item) : "", "glyph");
        button.disabled = !item;
        if (item) {
          button.title = item.sound ? `${item.name} /${item.sound}/` : item.name;
          onClick(button, () => insert({ sign: item.name }));
        }
        key.append(button);
      }
      key.append(el("div", letter, "letter"));
      line.append(key);
    }
    $("keyboard").append(line);
  }
  $("keyboard").append(el("small", "Top of each key: Shift"));
}

function buildPalette() {
  const keyed = new Set(Object.values(KEYS));
  const titles = { consonant: "Consonants without a key", vowel: "Vowels without a key", blend: "Blends", ending: "Endings", word: "Word signs" };
  for (const [group, title] of Object.entries(titles)) {
    const items = [...symbols.values()].filter((s) => s.group === group && !keyed.has(s.name));
    if (!items.length) continue;
    const section = el("section", "");
    const grid = el("div", "", "grid");
    for (const item of items) {
      const button = el("button", "");
      const typed = keyFor(item.name) || Object.keys(SIGN_KEYS).find((key) => SIGN_KEYS[key] === item.name);
      const caption = item.sound ? `${item.name} /${item.sound}/` : item.name;
      button.append(el("span", char(item), "glyph"), el("small", typed ? `${caption} ${typed}` : caption));
      button.dataset.search = `${item.name} ${item.sound || ""} ${item.example || ""}`.toLowerCase();
      onClick(button, () => insert({ sign: item.name }));
      grid.append(button);
    }
    section.append(el("h2", title), grid);
    $("palette").append(section);
  }
}

function search() {
  const wanted = $("search").value.trim().toLowerCase();
  for (const section of document.querySelectorAll("#palette section")) {
    let shown = 0;
    for (const button of section.querySelectorAll("button")) {
      button.hidden = !` ${button.dataset.search}`.includes(` ${wanted}`);
      shown += !button.hidden;
    }
    section.hidden = !shown;
  }
}

const chords = shiftChords({
  emit: (name) => insert({ sign: name }),
  onChange: (held) => {
    if (held) $("status").textContent = `Shift + ${held}${CHORDS[held] ? ` → ${[CHORDS[held]].flat().join(" + ")}` : ""}`;
    else $("status").textContent = "";
  },
  onUnknown: (held) => { $("status").textContent = `No blend or ending is typed ⇧${held}.`; },
});
document.addEventListener("keyup", chords.keyup);
window.addEventListener("blur", chords.cancel);

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target.matches("input, textarea")) return;
  // Space and Enter press a button or link reached with Tab.
  if ((event.key === " " || event.key === "Enter") && event.target.matches("a, button")) return;
  if (event.key === PLAIN_KEY) {
    chords.keydown(event); // writes any chord still held
    event.preventDefault();
    if (!event.repeat) togglePlain();
    return;
  }
  if (!plain && chords.keydown(event)) return;
  const actions = {
    " ": () => insert({ space: true }),
    Enter: () => insert({ newline: true }),
    Backspace: () => remove(caret - 1),
    Delete: () => remove(caret),
    ArrowLeft: () => move(caret - 1),
    ArrowRight: () => move(caret + 1),
    "*": toggleUnsure,
    "^": () => insert({ mark: "^" }),
    _: () => insert({ mark: "_" }),
  };
  let action = actions[event.key];
  if (MARKS.includes(event.key) || /^[0-9]$/.test(event.key)) action = () => insert({ mark: event.key });
  if (Object.hasOwn(SIGN_KEYS, event.key)) action = () => insert({ sign: SIGN_KEYS[event.key] });
  if (Object.hasOwn(KEYS, event.key)) action = () => insert({ sign: KEYS[event.key] });
  // With plain letters on, every printing key writes itself.
  if (plain && event.key.length === 1 && event.key !== " ") action = () => insert({ plain: event.key });
  if (!action) return;
  event.preventDefault();
  action();
});

const KEYBOARD_STORE = "shorthand-keyboard-transcribe";
function showKeyboard(shown) {
  $("keyboard").hidden = !shown;
  $("toggle-keys").textContent = shown ? "Hide keyboard" : "Show keyboard";
}
showKeyboard(localStorage.getItem(KEYBOARD_STORE) !== "hidden");
onClick($("toggle-keys"), () => {
  const shown = $("keyboard").hidden;
  localStorage.setItem(KEYBOARD_STORE, shown ? "shown" : "hidden");
  showKeyboard(shown);
});

onClick($("plain"), togglePlain);
onClick($("space"), () => insert({ space: true }));
onClick($("newline"), () => insert({ newline: true }));
onClick($("delete"), () => remove(caret - 1));
onClick($("unsure"), toggleUnsure);
onClick($("capital"), () => insert({ mark: "^" }));
onClick($("underline"), () => insert({ mark: "_" }));
onClick($("copy"), async () => {
  try {
    await navigator.clipboard.writeText(output());
    $("status").textContent = "Copied.";
  } catch {
    $("output").select();
    $("status").textContent = "Could not copy. The text is selected below: press Cmd+C.";
  }
});
onClick($("save"), () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([output()], { type: "text/plain" }));
  link.download = "shorthand-transcription.txt";
  link.click();
  URL.revokeObjectURL(link.href);
  $("status").textContent = "Saved to your downloads folder.";
});
onClick($("clear"), () => {
  if (!confirm("Delete the whole transcription?")) return;
  tokens = [];
  $("english").value = "";
  move(0);
});
$("page").addEventListener("click", () => move(tokens.length));
$("search").addEventListener("input", search);
$("english").addEventListener("input", store);
$("english").value = saved.english || "";

fetch("data/symbols.json", { cache: "no-store" })
  .then((response) => response.json())
  .then((data) => {
    for (const symbol of data.symbols) symbols.set(symbol.name, symbol);
    buildKeyboard();
    buildPalette();
    render();
  })
  .catch((error) => {
    $("status").textContent = `Could not load symbols.json: ${error.message}`;
  });
