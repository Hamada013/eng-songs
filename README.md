# Hamada apps for fun

The home page (`index.html`) is for every fun app, now and later: it shows each app's logo and opens it. A new app gets:

1. its own folder here, next to `songs/`, and one line in `index.html`;
2. its 192 px logo in `FILES` in `sw.js`, so the home page shows it without internet;
3. its folder in the `cp` line of `.github/workflows/pages.yml`, or it is never published.

Live: https://hamada013.github.io/eng-songs/

# Eng Songs (`songs/`)

A personal app for learning English songs by heart: sing along with an icon over the words, learn part by part, answer a quiz, and two minutes a day.

- Paste a YouTube link. The names come from YouTube, the year and cover colour from iTunes, the timed lyrics from LRCLIB. A `.srt`, `.lrc` or plain text works too.
- Lyrics, memory and settings stay in the browser (`eng-songs-v1`). No lyrics in this repository.
- Learn: parts of at most four lines, five steps each (listen, together, first letters, pictures, alone with the voice off), then you say which lines you missed.
- Icons: `scripts/icons.txt` lists the words of each icon and `scripts/own-icons.txt` the ones drawn here. After a change run `PHOSPHOR=<unpacked @phosphor-icons/core> node scripts/icons.cjs`. Endings (dreamed, dreaming, dreams) need no entry.
- Memory: each different line climbs one step with a right answer and returns after 1, 2, 4, 8, 16 days. At most two steps a day. Choosing an answer reaches step 2 at most; singing goes on.
- The video always plays in YouTube's own player; nothing is downloaded or placed over it.

After any change: `npm run build`. Test: `npm test` (stand-ins play YouTube and the lookups).
Font: Bricolage Grotesque, SIL Open Font License. Icons: Phosphor Icons, MIT licence (`songs/assets/LICENSE-phosphor.txt`).
