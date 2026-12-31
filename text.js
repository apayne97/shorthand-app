// Practice sentences with the signs that write them, for the sample text and the quiz.

// One sentence per string. "word" is written with the sign of the same name;
// "word=a.b.c" is spelled from those signs. "_" stands for a space. "word=" is left out of the shorthand.
const TEXT = [
  "Of_course, we think the thing that she_did was correct.",
  "They are not there, and this is what you can do for me.",
  "He_will be with her, but=b.uh.t she_will be without him.",
  "I= am sure=sh.r it_is done.",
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
  "How=h.ow quick=k.wi.k can you choose=ch.oo.s to shout=sh.ow.t and sing=s.ng?",
  "Join=j.oy.n your=iy.oh.r voice=v.oy.s with three=thr.iy kids=k.ih.ds and two=t.oo cats=k.ae.ts.",
  "Stop=st.ah.p on=on the green=gr.iy.n street=str.iy.t and skip=sk.ih.p past=p.ae.st the screen=skr.iy.n.",
  "The proud=pr.ow.d gymnast=j.ih.mn.ae.st and the inmate=ih.nm.ey.t paint=p.ey.nt one=wu.n part=p.ah.rt of the tree=tr.iy.",
  "Bring=br.ng the black=bl.ae.k sand=s.ae.nd to the clean=kl.iy.n girl=g.rl.",
  "The horse=h.oh.rs will dance=d.ae.ns, then=th.eh.n sleep=sl.iy.p by=b.ay your=iy.oh.r friend=fr.eh.nd already=ah.lr.eh.d.iy.",
  "Cry=kr.ay for me if that delicious=d.l.ih.-cious kite=k.-ite wide=oo.-ide isn't active=ae.k.t.-ive.",
  "The romance=r.oh.-mance looked=l.uu.k.-ed like=l.ay.k one=wu.n million=m.ih.l.-ion/-ian books=b.uu.k.-s.",
  "This morning=m.oh.r.-ning is the moment=m.oh.-ment we cut=k.uh.t the nation's=n.ey.tion.-s debt=d.eh.t.",
  "He_doesn't like=l.ay.k his books=b.uu.k.-s, and she_doesn't.",
  "It's=ts done.",
  "Speak=sp.iy.k, drive=dr.ay.v and jump=j.uh.mp.",
  "We aren't=r.n't done.",
  "I= expect=ks.p.eh.kt the display=ds.pl.ey to contain=kt.ey.n it=ih.t.",
  "Can you explain=ks.pl.ey.n the internal=nt.n.l transfer=ts.f.r?",
  "Compare=kt.p.eh.r the complete=kt.pl.iy.t internet=nt.n.eh.t.",
  "They will discuss=ds.k.uh.s how=h.ow to translate=ts.l.ey.t it=ih.t.",
];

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
