# shorthand-app

Flashcards for my [shorthand](https://github.com/apayne97/shorthand): read a symbol and
pick its sound, or see a sound and type the symbol on a built-in keyboard.
Blends have no keys, so their symbols are clicked.

Clone both repos side by side, then run:

```sh
./serve.sh
```

and open http://127.0.0.1:4466/. [Gallery](http://127.0.0.1:4466/gallery.html) is a searchable list of every sign and the
common grammar words. [Sample text](http://127.0.0.1:4466/sample.html) shows a passage using every symbol beside
its English. After the alphabet changes, rebuild the font in the
`shorthand` repo and reload the page.
