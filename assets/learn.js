/* What you know by heart. Every different line of a song is one thing to remember; a repeated chorus counts once.
 * A right answer moves a line one step up and brings it back later (1, 2, 4, 8, 16 days); a wrong one moves it two steps down
 * and brings it back today. Two steps is the most in one day, so 100% takes a few days. */
((root) => {
    'use strict';
    const WAIT = [0, 1, 2, 4, 8, 16], FULL = 4, ONE_DAY = 2;
    const day = (date = new Date()) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 864e5);
    const key = text => text.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
    /** Each different line once: { key, i (its first place) }. Very short cries such as «oh» are left out. */
    function lines(song) { const seen = new Set(); return song.lines.flatMap((line, i) => { const k = key(line.text); if (k.split(' ').length < 3 || seen.has(k)) return []; seen.add(k); return [{ key: k, i }]; }); }
    function grade(song, k, right, today = day()) {
        const all = song.memory ||= {}, m = all[k] ||= { box: 0, due: today, last: 0, base: 0 };
        if (m.last !== today) { m.base = m.box; m.last = today; }
        m.box = right ? Math.min(m.box + 1, m.base + ONE_DAY, WAIT.length - 1) : Math.max(0, m.box - 2); if (!right) m.base = Math.min(m.base, m.box);
        m.due = right ? today + WAIT[m.box] : today; return m;
    }
    const box = (song, k) => song.memory?.[k]?.box || 0;
    function percent(song) { const list = lines(song); return list.length ? Math.round(list.reduce((sum, line) => sum + Math.min(FULL, box(song, line.key)), 0) / (list.length * FULL) * 100) : 0; }

    const pick = (list, random) => list[Math.floor(random() * list.length)];
    const mix = (list, random) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
    const EASY = new Set("the a an and or but to of in on at for with from by as is are was were be been am i you he she it we they me him her us them my your his its our their this that these those so if oh no not do does did have has had will would can could just all what when where there then than i'm you're it's don't i'll i've can't".split(' '));
    const SPARE = ['forever', 'tonight', 'again', 'morning', 'river', 'summer', 'window', 'silence'];
    const bare = word => word.toLowerCase().replace(/[’‘`]/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    const ask = (song, k, kind, question, text, right, wrong, random) => { const options = mix([right, ...wrong], random); return { song, key: k, kind, question, text, options, right: options.indexOf(right) }; };
    function next(song, line, random) {
        if (!line.i) return null; const before = key(song.lines[line.i - 1].text); if (!before || before === line.key) return null;
        // Every line that ever follows the one shown would also be right.
        const alsoRight = new Set(song.lines.flatMap((entry, i) => i && key(song.lines[i - 1].text) === before ? [key(entry.text)] : [])), size = song.lines[line.i].text.length;
        const wrong = mix(lines(song).filter(other => !alsoRight.has(other.key) && other.key !== before), random).sort((a, b) => Math.round(Math.abs(song.lines[a.i].text.length - size) / 12) - Math.round(Math.abs(song.lines[b.i].text.length - size) / 12)).slice(0, 2);
        return wrong.length < 2 ? null : ask(song, line.key, 'next', 'What is the next line?', song.lines[line.i - 1].text, song.lines[line.i].text, wrong.map(other => song.lines[other.i].text), random);
    }
    function word(song, line, random) {
        const words = song.lines[line.i].text.split(' '), here = new Set(words.map(bare)), good = words.map((w, i) => [bare(w), i]).filter(([w]) => w.length > 2 && !EASY.has(w)), choice = good.length ? pick(good, random) : words.map((w, i) => [bare(w), i]).sort((a, b) => b[0].length - a[0].length)[0];
        const others = [...new Set(song.lines.flatMap(entry => entry.text.split(' ').map(bare)))].filter(w => w.length > 2 && !EASY.has(w) && !here.has(w)), wrong = mix(others, random).sort((a, b) => Math.abs(a.length - choice[0].length) - Math.abs(b.length - choice[0].length)).slice(0, 2);
        for (const w of SPARE) if (wrong.length < 2 && !here.has(w) && !wrong.includes(w)) wrong.push(w);
        return ask(song, line.key, 'word', 'Which word is missing?', words.map((w, i) => i === choice[1] ? w.replace(/[\p{L}\p{N}'’]+(?:-[\p{L}\p{N}'’]+)*/u, '_____') : w).join(' '), choice[0], wrong, random);
    }
    function meaning(song, random) {
        const told = song.breaks.filter(at => song.meaning?.[at]?.en); if (told.length < 3) return null; const at = pick(told, random), wrong = mix(told.filter(other => song.meaning[other].en !== song.meaning[at].en), random).slice(0, 2);
        return wrong.length < 2 ? null : ask(song, key(song.lines[at].text), 'meaning', 'What does this part mean?', song.lines.slice(at, at + 2).map(line => line.text).join(' / '), song.meaning[at].en, wrong.map(other => song.meaning[other].en), random);
    }
    const question = (song, line, n, random) => (n % 2 ? word(song, line, random) : next(song, line, random)) || word(song, line, random);
    const weakest = (song, random) => mix(lines(song), random).sort((a, b) => box(song, a.key) - box(song, b.key));
    /** One round about one song: its weakest lines, and one question about the meaning. */
    function quiz(song, count = 8, random = Math.random) { const list = weakest(song, random).slice(0, count).map((line, n) => question(song, line, n, random)), about = meaning(song, random); if (about) list.splice(Math.min(3, list.length), list.length >= count ? 1 : 0, about); return list; }
    const dueLines = (song, today = day()) => lines(song).filter(line => song.memory?.[line.key] && song.memory[line.key].due <= today);
    /** Two minutes a day: the lines that are due, the most forgotten first; then new lines. The songs take turns. */
    function daily(songs, count = 14, today = day(), random = Math.random) {
        const queues = mix(songs.filter(song => lines(song).length), random).map(song => { const due = mix(dueLines(song, today), random).sort((a, b) => box(song, a.key) - box(song, b.key)), fresh = lines(song).filter(line => !song.memory?.[line.key]); return { song, due, fresh }; }), out = [];
        for (const part of ['due', 'fresh']) while (out.length < count && queues.some(q => q[part].length)) for (const q of queues) if (q[part].length && out.length < count) out.push(question(q.song, q[part].shift(), out.length, random));
        return out;
    }
    /** «Finish the line»: up to 8 of the weakest timed lines, in the song's order, never two in a row. */
    function finish(song, count = 8, random = Math.random) { const out = []; for (const line of weakest(song, random)) { if (out.length === count) break; if (line.i && out.every(other => Math.abs(other.i - line.i) > 1)) out.push(line); } return out.sort((a, b) => a.i - b.i); }
    const given = text => { const n = text.split(' ').length; return Math.max(1, Math.min(n - 1, Math.round(n * .4))); };
    const api = { day, key, lines, grade, percent, quiz, daily, dueLines, finish, given, bare, EASY };
    if (typeof module !== 'undefined') module.exports = api;
    root.Learn = api;
})(globalThis);
