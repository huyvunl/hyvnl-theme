# hyvnl-theme

**ink on paper**

- **ma** — the empty space is the design
- **kanso** — leave out what the page can do without
- **seijaku** — nothing moves until you touch it
- **shibui** — quiet, never loud

![The specimen page's opening screen: the theme name, the four ideas, and the stamp in the corner](specimen/screens/concept.png)

The shared look for my websites: one style file, ten starter pages, no scripts, nothing downloaded. (A site may bring its own small script for the editor's writing window; the theme gives only its look.)

There is also an experiment, the space look: a dark, moving night sky with its own fonts and one small script, in separate files that leave the ink-on-paper look untouched. See `GUIDE.md` section 13.

![Every piece in each state: menu with the current page underlined, the open fold-out, hover and focus, the lock closed and open, the corner title, the add link, the editor, selection and the stamp](specimen/screens/pieces.png)

![The nine starter pages: front, short page, list, longer reading, not found, and more](specimen/screens/pages.png)

![The front page on a phone: only the fold-out in the corner, one line in the middle, the stamp below](specimen/screens/phone.png)

## See it yourself

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/specimen/ for the whole theme on one page. To click through the starter pages, see `GUIDE.md` section 9.

## Use it

Read `GUIDE.md`. The style file is `site/theme.css`; `site/` is what a new site copies.

Free to use under the MIT licence (see `LICENSE`).
