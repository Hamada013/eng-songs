# Hamada apps for fun

The home page (`index.html`) shows each app's logo and opens it. A new app gets its own folder and one line in `index.html`.
Live: https://hamada013.github.io/eng-songs/

# Eng Songs (`songs/`)

A personal app for learning English songs by heart: sing along, understand each part, hide the words, answer a quiz, and two minutes a day.

- Paste a YouTube link. The names come from YouTube, the year and cover colour from iTunes, the timed lyrics from LRCLIB. A `.srt`, `.lrc` or plain text works too.
- Lyrics, memory and settings stay in the browser (`eng-songs-v1`). No lyrics in this repository. «Save a copy» moves everything to another device.
- Meanings: `songs/meanings/<YouTube id>.json` (our own words, never the lyrics), or pasted in the app: `{"parts":[{"part":1,"en":"…","ar":"…"}],"words":{"word":{"en":"…","ar":"…"}}}`. `"at": seconds` may be used in place of `"part"`.
- Memory: each different line climbs one step with a right answer and returns after 1, 2, 4, 8, 16 days. At most two steps a day.
- The video always plays in YouTube's own player; nothing is downloaded or placed over it.

After any change: `npm run build`. Test: `npm test` (stand-ins play YouTube and the lookups).
Fonts: Bricolage Grotesque and IBM Plex Sans Arabic, SIL Open Font License.
