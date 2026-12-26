/* What you know by heart. Every different line of a song is one thing to remember; a repeated chorus counts once.
 * A right answer moves a line one step up and brings it back later (1, 2, 4, 8, 16 days); a wrong one moves it two steps down
 * and brings it back today. Two steps is the most in one day, so 100% takes a few days.
 * Choosing a right answer from three only shows that you recognise a line, so it lifts it to step 2 at most; the rest is earned by singing it. */
((root) => {
    'use strict';
    const WAIT = [0, 1, 2, 4, 8, 16], FULL = 4, ONE_DAY = 2, CHOOSING = 2;
    const day = (date = new Date()) => Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 864e5);
    const key = text => text.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
    /** Each different line once: { key, i (its first place) }. Very short cries such as «oh» are left out. */
    function lines(song) { const seen = new Set(); return song.lines.flatMap((line, i) => { const k = key(line.text); if (k.split(' ').length < 3 || seen.has(k)) return []; seen.add(k); return [{ key: k, i }]; }); }
    function grade(song, k, right, today = day(), top = WAIT.length - 1) {
        const all = song.memory ||= {}, m = all[k] ||= { box: 0, due: today, last: 0, base: 0 };
        if (m.last !== today) { m.base = m.box; m.last = today; }
        m.box = right ? Math.max(m.box, Math.min(m.box + 1, m.base + ONE_DAY, top)) : Math.max(0, m.box - 2); if (!right) m.base = Math.min(m.base, m.box);
        m.due = right ? today + WAIT[m.box] : today;
        // «By heart» at the end of each day, for the chart.
        const log = song.log ||= [], now = percent(song); if (log.at(-1)?.[0] === today) log.at(-1)[1] = now; else log.push([today, now]); return m;
    }
    const box = (song, k) => song.memory?.[k]?.box || 0;
    function percent(song) { const list = lines(song); return list.length ? Math.round(list.reduce((sum, line) => sum + Math.min(FULL, box(song, line.key)), 0) / (list.length * FULL) * 100) : 0; }

    /** New words for one line: what you know of it moves along, and its repeats change too. */
    function rename(song, i, text) { const old = key(song.lines[i].text), now = key(text); song.lines.forEach(line => { if (key(line.text) === old) line.text = text; }); if (old !== now && song.memory?.[old]) { song.memory[now] ||= song.memory[old]; delete song.memory[old]; } }

    // ---- The beat: syllables, how fast this song sings them, and when a line is over ----
    /** About how many syllables an English word has (it only sets the dots and how long a word stays lit). */
    function syllables(word) {
        const w = bare(word).replace(/'(s|ll|re|d|ve|m)$/, '').replace(/^some(?=.)/, 'som'); if (!/[a-z]/.test(w)) return 1;
        let n = (w.replace(/(?:[^laeiouy]es|[^tdaeiouy]ed|[^laeiouy]e)$/, m => /[cgszx]es$|shes$|ches$/.test(w) ? m : m[0]).replace(/^y/, '').match(/[aeiouy]+/g) || []).length;
        if (/[^aeiouy]ia|io(?!n|us)|[aeiouy]ing$|^(?:lion|quiet|creat|cruel|poe[mt]|ruin|idea|area|theat)|[^aeiouq]uous/.test(w) && !/tial|cial/.test(w)) n++; if (/n't$/.test(w) && /(did|could|would|should|is|was|does|had|has)n't$/.test(w)) n++;
        return Math.max(1, n);
    }
    const beats = text => text.split(' ').map(syllables), total = text => beats(text).reduce((a, b) => a + b, 0);
    /** Seconds for one syllable in this song: the middle one of its lines that run into the next. */
    function pace(song) { const list = song.lines.flatMap((line, i) => { const next = song.lines[i + 1], n = total(line.text), s = next && line.t != null ? (next.t - line.t) / n : 0; return n > 2 && s > .1 && s < 1.2 ? [s] : []; }).sort((a, b) => a - b); return list.length ? list[Math.floor(list.length / 2)] : .4; }
    /** When the singing of a line is over (files only say when the next one starts). */
    const over = (song, i, speed = pace(song)) => { const line = song.lines[i]; return Math.min(line.end ?? Infinity, line.t + .5 + total(line.text) * speed * 1.15); };

    // ---- The song in small steps: two to four lines at a time, a repeated chorus only once ----
    function chunks(song) {
        const seen = new Set(), good = new Set(lines(song).map(line => line.key)), out = [];
        song.breaks.forEach((from, n) => {
            const to = song.breaks[n + 1] ?? song.lines.length, size = to - from, cuts = Math.ceil(size / 4);
            for (let c = 0; c < cuts; c++) { const a = from + Math.ceil(size * c / cuts), b = from + Math.ceil(size * (c + 1) / cuts), keys = [...new Set(song.lines.slice(a, b).map(line => key(line.text)))].filter(k => good.has(k)); if (keys.some(k => !seen.has(k))) out.push({ from: a, to: b, keys }); keys.forEach(k => seen.add(k)); }
        });
        return out;
    }
    const strength = (song, chunk) => Math.round(chunk.keys.reduce((sum, k) => sum + Math.min(FULL, box(song, k)), 0) / (chunk.keys.length * FULL) * 100);
    /** The part to learn now: the first with a line you have never sung right, then the first with a line that is due. */
    const nextChunk = (song, today = day()) => { const list = chunks(song), fresh = list.findIndex(c => c.keys.some(k => !box(song, k))); return fresh >= 0 ? fresh : list.findIndex(c => c.keys.some(k => song.memory[k].due <= today)); };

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
    /** A line you can already choose: now sing it, from the line before it. */
    function recall(song, line) {
        const text = song.lines[line.i].text; if (!line.i) return { song, key: line.key, kind: 'sing', question: 'How does this song start?', text: song.title, start: '', answer: text };
        const before = key(song.lines[line.i - 1].text), many = new Set(song.lines.flatMap((entry, i) => i && key(song.lines[i - 1].text) === before ? [key(entry.text)] : [])).size > 1;
        return { song, key: line.key, kind: 'sing', question: 'Sing the next line', text: song.lines[line.i - 1].text, start: many || before === line.key ? text.split(' ').slice(0, 2).join(' ') : '', answer: text };
    }
    const question = (song, line, n, random) => box(song, line.key) >= CHOOSING ? recall(song, line) : (n % 2 ? word(song, line, random) : next(song, line, random)) || word(song, line, random);
    const weakest = (song, random) => mix(lines(song), random).sort((a, b) => box(song, a.key) - box(song, b.key));
    /** One round about one song: its weakest lines. */
    function quiz(song, count = 8, random = Math.random) { return weakest(song, random).slice(0, count).map((line, n) => question(song, line, n, random)); }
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
    const api = { day, key, lines, grade, percent, quiz, daily, dueLines, finish, given, bare, EASY, CHOOSING, rename, syllables, beats, pace, over, chunks, strength, nextChunk };
    if (typeof module !== 'undefined') module.exports = api;
    root.Learn = api;
})(globalThis);
