// The QWERTY layout shared by the flashcards and the transcription page.

// Physical key -> symbol name. Capitals are Shift + the key.
const KEYS = {
  k: "k", g: "g", r: "r", l: "l", n: "n", m: "m", t: "t", d: "d", p: "p", b: "b",
  f: "f", v: "v", j: "j", s: "s", h: "h", z: "z", c: "ch", S: "sh", T: "th", N: "ng",
  a: "ae", A: "ah", e: "eh", E: "iy", i: "ih", I: "ay", o: "oh", O: "oy",
  u: "uh", U: "uu", w: "oo", W: "wi", q: "wu", x: "ow", y: "ey",
};
// Characters that type a word sign.
const SIGN_KEYS = { "@": "@", "&": "and" };
const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

// Blends and endings: hold Shift, type the letters in order, then let go of Shift.
// Blends are spelled by their names; endings and word signs have short codes.
const CHORDS = {
  ...Object.fromEntries(("st str sk skr ts ds tion pr br kr gr fr thr pl bl kl sl "
    + "nd nt ns mn nm rt rs rl lr sp dr mp ks kst ld kt").split(" ").map((name) => [name, name])),
  mt: "-ment", mc: "-mance", iv: "-ive", in: "-ion/-ian", nn: "-ning", cs: "-cious",
  it: "-ite", id: "-ide", h: "have", hv: "have", ht: "have to", hn: "haven't", to: "to", tt: "that", tts: "this", hs: "his", hm: "him", hr: "her", thy: "they", ty: "they", ed: "-ed", ss: "-s",
  d: "did", dd: "didn't", dn: "don't", l: "won't",
  // Word signs. A doubled last letter usually means the negative.
  tn: "thing", tr: "there", trr: "tr", tk: "think", bt: "but", btw: "between",
  hd: "he did", hdd: "he didn't", sd: "she did", sdd: "she didn't",
  hl: "he will", hll: "he won't", shl: "she will", shll: "she won't",
  dz: "does", hdz: "he doesn't", sdz: "she doesn't", dne: "done",
  wd: "would", wdd: "wouldn't", wdb: "would be", kn: "can't", isn: "isn't",
  its: "it's", tis: "it is", wz: "was", wt: "what", we: "we", me: "me",
  wth: "with", wo: "without", fo: "for", fw: "forward", ag: "again", agt: "against",
  an: "another", vk: "of course", vs: "versus", cr: "correct", nf: "info", ab: "abbrev.",
  os: "outscale", hu: "hour", mth: "month", yr: "year",
  wi: "wai",
  te: "-ty", pe: "-py", le: "-ly",
  nq: "n't", of: "of", if: "if", plc: "play/place",
  // A list writes several signs: the "ew" of "few" is the iy dot then oo.
  ew: ["iy", "oo"],
};

// How to type a sign by name: "t" or "⇧t" for a key, "⇧st" for a chord, "" if it has neither.
function keyFor(name) {
  const letter = Object.keys(KEYS).find((k) => KEYS[k] === name);
  if (letter) return letter === letter.toLowerCase() ? letter : `⇧${letter.toLowerCase()}`;
  const chord = Object.keys(CHORDS).find((c) => CHORDS[c] === name);
  return chord ? `⇧${chord}` : "";
}

// Collects the letters typed while Shift is down. `emit` gets each sign's name,
// `onChange` the letters held so far and `onUnknown` letters that spell nothing.
function shiftChords({ emit, onChange = () => {}, onUnknown = () => {} }) {
  let held = "";

  // Split the letters into signs from the left, taking the longest chord each
  // time and otherwise the Shift sign on one key, so that one press of Shift can
  // write several signs. Returns null if some letter fits neither.
  function split(letters) {
    const names = [];
    for (let at = 0; at < letters.length;) {
      let end = letters.length;
      while (end > at && !Object.hasOwn(CHORDS, letters.slice(at, end))) end -= 1;
      const name = end > at ? CHORDS[letters.slice(at, end)] : KEYS[letters[at].toUpperCase()];
      if (!name) return null;
      names.push(...[name].flat());
      at = Math.max(end, at + 1);
    }
    return names;
  }

  function flush() {
    const letters = held;
    if (!letters) return;
    held = "";
    onChange(held);
    const names = split(letters);
    if (names) names.forEach(emit);
    else onUnknown(letters);
  }

  return {
    // True if the key was taken as part of a chord.
    keydown(event) {
      if (event.shiftKey && /^[a-z]$/i.test(event.key)) {
        event.preventDefault();
        if (!event.repeat) {
          held += event.key.toLowerCase();
          onChange(held);
        }
        return true;
      }
      // Any other key, such as Space or "?", ends the chord before it.
      if (event.key !== "Shift") flush();
      return false;
    },
    keyup(event) {
      if (event.key === "Shift") flush();
    },
    cancel() {
      held = "";
      onChange(held);
    },
  };
}
