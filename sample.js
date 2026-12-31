// A practice text in shorthand beside its English, using every symbol.

// One sentence per string. "word" is written with the sign of the same name;
// "word=a.b.c" is spelled from those signs. "_" stands for a space. "word=" is left out of the shorthand.
const TEXT = [
  "Of_course, we think the thing that she_did was correct.",
  "They are not there, and this is what you can do for me.",
  "He_will be with her, but=b.uh.t she_will be without him.",
  "I= am sure=sh.uu.r it_is done.",
  "If he_didn't go=g.oh, she_didn't either=iy.th.r.",
  "We don't know=n.oh what he_did, and he does not.",
  "It=ih.t doesn't=don't matter=m.ae.t.r, I= can't and won't.",
  "He_won't, she_won't, and they wouldn't.",
  "Would you go=g.oh? It=ih.t would_be good=g.uu.d.",
  "She has_to try=tr.ay again against another player=pl.ey.r.",
  "He has been=b.ih.n there, hasn't he?",
  "I= have_to say=s.ey, we haven't, but=b.uh.t they have.",
  "The plan=pl.ae.n is_to place=play/place the new=n.oo info between the abbreviations=abbrev..-s.",
  "The red=r.eh.d team=t.iy.m versus the blue=bl.oo, forward in=n one=wu.n minute.",
  "Each=iy.ch hour, day, month and we outscale the year.",
  "Did you? I= didn't. No, not on Monday=m.uh.n.day.",
  "Yes=iy.eh.s, my=m.ay father=f.ah.th.r will put=p.uu.t five=f.ay.v wet=oo.eh.t dresses=d.r.eh.s.-s in=n the zoo=z.oo.",
  "How=h.ow quick=k.wi.k can you choose=ch.oo.s to shout=sh.ow.t and sing=s.ih.ng?",
  "Join=j.oy.n your=iy.oh.r voice=v.oy.s with three=thr.iy kids=k.ih.ds and two=t.oo cats=k.ae.ts.",
  "Stop=st.ah.p on=on the green=gr.iy.n street=str.iy.t and skip=sk.ih.p past=p.ae.st the screen=skr.iy.n.",
  "The proud=pr.ow.d gymnast=j.ih.mn.ae.st and the inmate=ih.nm.ey.t paint=p.ey.nt one=wu.n part=p.ah.rt of the tree=tr.iy.",
  "Bring=br.ih.ng the black=bl.ae.k sand=s.ae.nd to the clean=kl.iy.n girl=g.rl.",
  "The horse=h.oh.rs will dance=d.ae.ns, then=th.eh.n sleep=sl.iy.p by=b.ay your=iy.oh.r friend=fr.eh.nd already=ah.lr.eh.d.iy.",
  "Cry=kr.ay for me if that delicious=d.l.ih.-cious kite=k.-ite wide=oo.-ide isn't active=ae.k.t.-ive.",
  "The romance=r.oh.-mance looked=l.uu.k.-ed like=l.ay.k one=wu.n million=m.ih.l.-ion/-ian books=b.uu.k.-s.",
  "This morning=m.oh.r.-ning is the moment=m.oh.-ment we cut=k.uh.t the nation's=n.ey.tion.-s debt=d.eh.t.",
  "He_doesn't like=l.ay.k his books=b.uu.k.-s, and she_doesn't.",
  "It's done.",
  "Speak=sp.iy.k, drive=dr.ay.v and jump=j.uh.mp.",
  "We aren't=r.n't done.",
];

const $ = (id) => document.getElementById(id);

function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

// Split "word=a.b.c," into the English, its punctuation and the signs that write it.
function parse(token) {
  const equals = token.indexOf("=");
  const punctuation = token.match(/[,?!]$|(?<!abbrev)\.$/)?.[0] || "";
  const body = token.slice(0, token.length - punctuation.length);
  const word = (equals < 0 ? body : body.slice(0, equals)).replaceAll("_", " ");
  const spelling = equals < 0 ? [word.toLowerCase()] : body.slice(equals + 1)
    // A full stop separates signs, except the one that ends "abbrev.".
    .split(/(?<!abbrev)\.|(?<=abbrev\.)\./)
    .filter(Boolean)
    .map((name) => name.replaceAll("_", " "));
  return { word, punctuation, spelling };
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
