/* One line of a song on the screen: its icons, its words (or only their first letters, or only their beats), and the light that follows the singing.
 * Levels of help, from most to least: full → letters → pictures → beats. */
((root) => {
    'use strict';
    const LEVELS = ['full', 'letters', 'pictures', 'beats'], WORDS = root.PICTURE_WORDS || {};
    const el = (tag, className, ...kids) => { const node = document.createElement(tag); if (className) node.className = className; node.append(...kids); return node; };
    /** A word without its ending: «dreamed», «dreaming», «cities» and «lovin’» find «dream», «city» and «love». */
    function stems(w) {
        const out = [], cut = (n, more = '') => out.push(w.slice(0, -n) + more), twice = n => { const base = w.slice(0, -n); if (/([^aeiouls])\1$/.test(base)) out.push(base.slice(0, -1)); };
        if (/[^s]s$/.test(w)) { cut(1); if (/ies$/.test(w)) cut(3, 'y'); if (/(?:s|x|z|ch|sh)es$/.test(w)) cut(2); }
        if (/ed$/.test(w)) { cut(1); cut(2); twice(2); if (/ied$/.test(w)) cut(3, 'y'); }
        if (/ing$/.test(w)) { if (/[^aeiou][aeiou][^aeiouwxy]ing$/.test(w)) cut(3, 'e'); cut(3); cut(3, 'e'); twice(3); }
        return /^(being|united|jared|sacred)$/.test(w) ? [] : out.filter(base => base.length > 2);
    }
    /** The icon of a word, or null: first the word itself, then without «’s» or «’ll», then without its ending. */
    function pictureOf(word) {
        const has = x => Object.hasOwn(WORDS, x) ? WORDS[x] : null, w = Learn.bare(word), short = /in['’]\W*$/i.test(word) ? `${w}g` : w.replace(/'(s|ll|re|d|ve|m)$/, '');
        if (has(w) || has(short)) return has(w) || has(short); for (const base of stems(short)) if (has(base)) return has(base); return null;
    }
    /** Every word of a line: { text, beats, picture }. A picture comes once in a line; your own choice (line.pics) wins. */
    function wordsOf(line) { const used = new Set(), n = Learn.beats(line.text); return line.text.split(' ').map((text, i) => { const own = line.pics?.[i]; let picture = own == null || (own && !Object.hasOwn(root.SONG_ICONS, own)) ? pictureOf(text) : own; if (own == null && used.has(picture)) picture = null; if (picture) used.add(picture); return { text, beats: n[i], picture: picture || null }; }); }
    /** The icon library is ours and Phosphor's (icons.js), so this is never text from a song. */
    const card = name => { const box = el('span', 'pic'); box.setAttribute('aria-hidden', 'true'); box.innerHTML = `<svg viewBox="0 0 256 256">${root.SONG_ICONS[name]}</svg>`; return box; };
    const dots = n => el('span', 'dots', ...Array.from({ length: n }, () => document.createElement('i')));
    function initial(text) { const m = /^([^\p{L}\p{N}]*)([\p{L}\p{N}])(.*?)([^\p{L}\p{N}]*)$/u.exec(text); if (!m) return [text]; const rest = el('i', 'rest'); rest.style.width = `${Math.max(.35, m[3].length * .42)}em`; return m[3] ? [m[1] + m[2], rest, m[4]] : [text]; }
    /** The line as word units. A line with no picture keeps its first word, so there is always one thing to hold on to. */
    function units(line, level) {
        const words = wordsOf(line), bare = level === 'pictures' && !words.some(word => word.picture);
        return words.map((word, i) => {
            const said = level === 'full' || (bare && !i) ? el('span', 'word', word.text) : level === 'letters' ? el('span', 'word', ...initial(word.text)) : dots(word.beats);
            const unit = el('span', 'unit', ...(word.picture && level !== 'beats' ? [card(word.picture)] : []), said); unit.dataset.beats = word.beats; return unit;
        });
    }
    /** Lights the words up to now. The last word is held a little longer, as singers do. */
    function light(host, song, i, t, speed) {
        const line = song.lines[i], list = host.querySelectorAll('.on .unit'); if (!line || !list.length) return;
        const size = [...list].map((unit, n) => +unit.dataset.beats + (n === list.length - 1 ? .7 : 0)), all = size.reduce((a, b) => a + b, 0), at = (t - line.t) / Math.max(.4, Learn.over(song, i, speed) - line.t) * all; let sum = 0;
        list.forEach((unit, n) => { const sung = at >= sum, here = sung && at < sum + size[n]; unit.classList.toggle('sung', sung); unit.classList.toggle('here', here); unit.querySelectorAll('.dots i').forEach((dot, d) => dot.classList.toggle('lit', at >= sum + d)); sum += size[n]; });
    }
    /** Long lines get smaller until everything fits. */
    function fit(host) { for (const [k, p] of [[1, 1], [1, .78], [.9, .7], [.82, .66], [.74, .6], [.66, .56], [.56, .5]]) { host.style.setProperty('--k', k); host.style.setProperty('--p', p); if (host.scrollHeight <= host.clientHeight + 1 && host.scrollWidth <= host.clientWidth + 1) return; } }
    root.Stage = { LEVELS, pictureOf, wordsOf, units, light, fit, card, dots };
})(globalThis);
