# shorthand-app

Flashcards for my [shorthand](https://github.com/apayne97/shorthand): read a symbol and
pick its sound, or see a sound and type the symbol on a built-in keyboard. The keyboard can be hidden.
Blends are clicked, or typed by holding Shift, spelling the blend and letting go; endings
have short codes, listed in `keys.js`.

Clone both repos side by side, then run:

```sh
./serve.sh
```

and open http://127.0.0.1:4466/. [Gallery](http://127.0.0.1:4466/gallery.html) is a searchable list of every sign and the
common grammar words. [Quiz](http://127.0.0.1:4466/quiz.html) asks you to write or read whole words and sentences, with a set
for the beginnings. [Sample text](http://127.0.0.1:4466/sample.html) shows a passage using every symbol beside
its English. [Transcribe](http://127.0.0.1:4466/transcribe.html) is for typing a
handwritten page back in as signs and copying it out as symbol names. After the alphabet changes, rebuild the font in the
`shorthand` repo and reload the page.
