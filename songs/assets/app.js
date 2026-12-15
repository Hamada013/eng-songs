/* Eng Songs: shelf → one song (sing, meaning, remember, quiz) and two minutes a day. */
(() => {
    'use strict';
    const $ = (s, host = document) => host.querySelector(s), page = $('#page'), sheet = $('#sheet');
    const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
    const ICON = { back: svg('<path d="m14 6-6 6 6 6"/>'), next: svg('<path d="m10 6 6 6-6 6"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), close: svg('<path d="m6 6 12 12M18 6 6 18"/>'), more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>'), play: svg('<path d="M8 5v14l11-7z" fill="currentColor"/>'), pause: svg('<path d="M8.500 6v12M15.500 6v12" stroke-width="4"/>'), loop: svg('<path d="M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5"/>'), ok: svg('<path d="m5 12 5 5 9-11"/>'), no: svg('<path d="M12 6v8M12 18h.01"/>'), wait: svg('<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>'),
        sing: svg('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'), meaning: svg('<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12.500h5"/>'), remember: svg('<path d="M3 12c3-4.500 6-6 9-6s6 1.500 9 6c-3 4.500-6 6-9 6s-6-1.500-9-6z"/><circle cx="12" cy="12" r="2.500"/>'), quiz: svg('<path d="m5 12 5 5 9-11"/>') };
    const el = (tag, props = {}, ...kids) => { const node = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (v != null) k === 'html' ? node.innerHTML = v : k === 'on' ? node.onclick = v : k in node && k !== 'list' ? node[k] = v : node.setAttribute(k, v); node.append(...kids.flat().filter(kid => kid != null && kid !== false)); return node; };
    const round = (label, icon, on, extra = '') => el('button', { type: 'button', className: `round ${extra}`, 'aria-label': label, title: label, html: icon, on }), pill = (text, on, main) => el('button', { type: 'button', className: `pill${main ? ' main' : ''}`, textContent: text, on });
    let toastTimer; const toast = text => { const box = $('#toast'); box.textContent = text; box.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { box.hidden = true; }, 2800); };
    const save = () => { if (!Store.save()) toast('This device has no space left to save.'); };
    const paletteOf = song => Lookup.PALETTES[song?.palette]?.set, dress = (node, song) => { const set = song ? paletteOf(song) || Lookup.PALETTES[0].set : null; ['--c', '--i', '--hot', '--on'].forEach((name, n) => set ? node.style.setProperty(name, set[n]) : node.style.removeProperty(name)); return node; };
    function wear(song) { dress(document.documentElement, song); $('meta[name=theme-color]').content = song ? paletteOf(song)[0] : '#e8e6f2'; }
    const go = path => { location.hash = path; };

    // ---- Pages: #/  #/add  #/today  #/song/<id>/<tab> ----
    let leave = null;
    function route() {
        const [, name, id, tab] = location.hash.split('/'), song = name === 'song' && Store.find(id); if (sheet.open) sheet.close();
        if (song && open?.song === song) { showTab(['sing', 'meaning', 'remember', 'quiz'].includes(tab) ? tab : 'sing'); return; }
        leave?.(); leave = null; scrollTo(0, 0);
        if (song) openSong(song, tab); else if (name === 'add') addPage(); else if (name === 'today') todayPage(); else shelf();
    }
    addEventListener('hashchange', route);

    // ---- Shelf ----
    function shelf() {
        wear(null); document.title = 'Eng Songs'; const songs = Store.data.songs, box = el('div', { className: 'shelf' }, el('div', { className: 'top' }, el('h1', { textContent: 'My songs' }), round('Add a song', ICON.plus, () => go('/add'))));
        if (!songs.length) box.append(el('div', { className: 'empty' }, el('p', { textContent: 'Paste the YouTube link of a song you love. The artist, the year and the lyrics come by themselves.' }), pill('Add my first song', () => go('/add'), true)));
        else {
            const due = songs.reduce((n, song) => n + Learn.dueLines(song).length, 0), done = Store.data.days.includes(Learn.day()), n = streak();
            box.append(el('button', { type: 'button', className: 'today', on: () => go('/today') }, el('span', {}, el('b', { textContent: 'Daily 2 minutes' }), done ? `Done today${n > 1 ? `, ${n} days in a row` : ''}` : due ? `${due} ${due === 1 ? 'line' : 'lines'} to bring back` : 'New lines to learn'), el('span', { className: 'round', html: done ? ICON.ok : ICON.play })));
            const order = name => Lookup.plain(name).replace(/^the /, ''), artists = new Map(); for (const song of songs) { const k = order(song.artist); if (!artists.has(k)) artists.set(k, []); artists.get(k).push(song); }
            for (const k of [...artists.keys()].sort()) { const list = artists.get(k).sort((a, b) => order(a.title).localeCompare(order(b.title))); box.append(el('h2', { className: 'artist', textContent: list[0].artist || 'Other songs' }), ...list.map(song => { const know = Learn.percent(song), b = dress(el('button', { type: 'button', className: 'spine', on: () => go(`/song/${song.id}/sing`) }, el('b', { textContent: song.title }), el('span', { textContent: `${know}%`, 'aria-label': `${know}% by heart` })), song); b.style.setProperty('--know', `${know}%`); return b; })); }
        }
        box.append(el('div', { className: 'copy' }, el('p', { textContent: 'Songs stay on this device. Use a copy to move them to another one.' }), el('div', { className: 'row' }, songs.length > 0 && pill('Save a copy', saveCopy), fileButton('Open a copy', '.json,application/json', openCopy), el('a', { className: 'pill', href: '../', textContent: 'Hamada apps for fun' }))));
        page.replaceChildren(box);
    }
    function streak() { const days = new Set(Store.data.days); let at = Learn.day(), n = 0; if (!days.has(at)) at--; while (days.has(at)) { n++; at--; } return n; }
    const fileButton = (text, accept, take) => { const input = el('input', { type: 'file', accept }); input.onchange = async () => { const file = input.files[0]; input.value = ''; if (file) take(await file.text()); }; return el('label', { className: 'pill file' }, text, input); };
    function saveCopy() { const link = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(Store.data)], { type: 'application/json' })), download: `eng-songs-${new Date().toISOString().slice(0, 10)}.json` }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 5000); }
    function openCopy(text) { let copy = null; try { copy = JSON.parse(text); } catch {} const n = Store.merge(copy); toast(n < 0 ? 'This file is not an Eng Songs copy.' : n ? `${n} ${n === 1 ? 'song' : 'songs'} added.` : 'Everything in the copy is already here.'); shelf(); }

    // ---- Add a song ----
    function addPage() {
        wear(null); document.title = 'Add a song'; let draft = null, run = 0;
        const link = el('input', { type: 'url', placeholder: 'https://youtu.be/…', autocomplete: 'off', inputMode: 'url' }), result = el('div', { className: 'add', style: 'padding:0' }), form = el('form', {}, el('label', {}, 'YouTube link', link), el('div', { className: 'row', style: 'margin-top:12px' }, el('button', { type: 'submit', className: 'pill main', textContent: 'Find the song' })));
        form.noValidate = true; form.onsubmit = event => { event.preventDefault(); find(); };
        link.oninput = () => { if (Lookup.videoId(link.value) && Lookup.videoId(link.value) !== draft?.video) find(); };
        page.replaceChildren(el('div', { className: 'add' }, el('header', {}, round('Back', ICON.back, () => go('/')), el('h1', { textContent: 'Add a song' })), form, result)); link.focus();
        async function find() {
            const video = Lookup.videoId(link.value); if (!video) { toast('This is not a YouTube link.'); return; }
            const here = Store.data.songs.find(song => song.video === video); if (here) { toast('This song is already on your shelf.'); go(`/song/${here.id}/sing`); return; }
            draft = { video, names: 'wait', lyrics: 'wait' }; const mine = ++run; paint();
            try { Object.assign(draft, await Lookup.video(video), { names: 'ok' }); } catch { draft.names = 'no'; draft.title ||= ''; draft.artist ||= ''; } if (mine !== run) return; paint(); if (draft.names === 'ok') await look(mine); else { draft.lyrics = 'no'; paint(); }
        }
        async function look(mine) {
            draft.lyrics = 'wait'; paint(); const found = await Lookup.facts(draft).catch(() => ({})); if (mine !== run) return; Object.assign(draft, { year: '', art: '' }, found); draft.palette = await Lookup.palette(draft.art, draft.artist + draft.title); if (mine !== run) return; paint();
            const words = await Lookup.lyrics(draft).catch(() => null); if (mine !== run) return; take(words);
        }
        function take(words) { if (!words?.lines.length) { draft.lyrics = 'no'; draft.words = null; } else { draft.words = words; draft.lyrics = words.timed ? 'ok' : 'plain'; } paint(); }
        function paint() {
            const tick = (state, text) => { const li = el('li', { html: ICON[state === 'plain' ? 'no' : state] }, text); li.dataset.state = state === 'plain' ? 'no' : state; return li; };
            const field = (name, text) => { const input = el('input', { type: 'text', value: draft[name] || '' }); input.oninput = () => { draft[name] = input.value.trim(); }; return el('label', {}, text, input); };
            const card = draft.title && dress(el('div', { className: 'found' }, el('b', { textContent: draft.title }), `${draft.artist}${draft.year ? `, ${draft.year}` : ''}`), draft.palette == null ? { palette: 5 } : draft);
            const fix = el('details', { open: draft.names === 'no' }, el('summary', { textContent: 'Wrong name? Fix it', style: 'min-height:44px;font-weight:700;cursor:pointer' }), el('div', { className: 'add', style: 'padding:0 0 6px' }, field('title', 'Song'), field('artist', 'Artist'), el('div', { className: 'row' }, pill('Look again', () => { if (!draft.title) return; draft.names = 'ok'; look(++run); }))));
            const own = ['no', 'plain'].includes(draft.lyrics) && el('div', { className: 'add', style: 'padding:0' }, el('p', { textContent: draft.lyrics === 'no' ? 'Add the lyrics yourself: a .srt or .lrc file, or paste the text.' : 'These lyrics have no times. You can set them by tapping along, or add a .srt or .lrc file.' }), lyricTools(take));
            result.replaceChildren(...[card, el('ul', { className: 'ticks', role: 'status' }, tick(draft.names, { wait: 'Reading the name…', ok: 'Artist and title', no: 'No name found. Write it below.' }[draft.names]), tick(draft.lyrics, { wait: 'Looking for the lyrics…', ok: `Lyrics with times, ${draft.words?.lines.length} lines`, plain: `Lyrics without times, ${draft.words?.lines.length} lines`, no: 'No lyrics found' }[draft.lyrics])), draft.names !== 'wait' && fix, own,
                draft.words && draft.title && el('div', {}, pill('Put it on the shelf', keep, true))].filter(Boolean));
        }
        function keep() {
            const id = `s${Date.now().toString(36)}`, { lines, breaks, timed } = draft.words;
            Store.add({ id, video: draft.video, title: draft.title, artist: draft.artist || '', year: draft.year || '', palette: draft.palette ?? 5, lines, breaks, timed, offset: 0, checked: false, meaning: {}, words: {}, memory: {}, added: new Date().toISOString() }); save(); go(`/song/${id}/sing`);
        }
    }
    function lyricTools(take) {
        const text = el('textarea', { placeholder: 'Paste the lyrics here', 'aria-label': 'Lyrics' }), use = value => { const words = Lookup.read(value); if (!words.lines.length) { toast('No lines found.'); return; } take(words); };
        return el('div', { className: 'add', style: 'padding:0' }, el('div', { className: 'row' }, fileButton('Choose a file', '.srt,.lrc,.vtt,.txt,text/plain', use)), text, el('div', { className: 'row' }, pill('Use this text', () => use(text.value))));
    }

    // ---- One song ----
    let open = null; // { song, player, tab, timer, at (line), loop, speed, game }
    const SPEEDS = [1, .75, .5];
    function openSong(song, tab) {
        wear(song); document.title = song.title; const panel = el('div', { className: 'panel' }), video = el('div', { className: 'video' }, el('div'), el('div', { className: 'note', hidden: true })), tabs = el('nav', { className: 'tabs', 'aria-label': 'Song' }, ['Sing', 'Meaning', 'Remember', 'Quiz'].map(name => { const b = el('button', { type: 'button', html: ICON[name.toLowerCase()], on: () => location.replace(`#/song/${song.id}/${name.toLowerCase()}`) }, el('span', { textContent: name })); b.dataset.tab = name.toLowerCase(); return b; }));
        open = { song, player: null, panel, video, tab: null, at: -1, loop: null, speed: 1, game: null, state: 'idle' };
        page.replaceChildren(el('div', { className: 'song' }, el('header', { className: 'head' }, round('My songs', ICON.back, () => go('/')), el('div', {}, el('b', { textContent: song.title }), el('span', { textContent: [song.artist, song.year].filter(Boolean).join(', ') })), round('Song settings', ICON.more, settings)), video, panel, tabs));
        const mine = open; leave = () => { clearInterval(mine.timer); mine.player?.destroy(); mine.gone = true; open = null; }; mine.timer = setInterval(tick, 60); startVideo(); showTab(tab || 'sing'); fetchMeaning(song);
    }
    async function startVideo() {
        const mine = open, note = $('.note', mine.video), say = (text, button) => { note.replaceChildren(el('p', { textContent: text }), ...(button ? [button] : [])); note.hidden = false; }; say('The video is coming…');
        try {
            const player = await SongPlayer.create(mine.video.firstChild, mine.song, { state: state => { mine.state = state; if (open === mine) { paintPlay(); mine.game?.state?.(state); } }, rate: rate => { mine.speed = rate; if (open === mine) paintPlay(); }, error: () => say('YouTube does not let this video play inside other apps. Use another video of the same song.', pill('Change the video', settings)) });
            if (mine.gone || !player) { player?.destroy(); return; } mine.player = player; await player.ready; note.hidden = true;
        } catch (error) { if (!mine.gone && error.message === 'offline') say('The video needs the internet.', pill('Try again', startVideo)); }
    }
    const songTime = () => (open.player?.time() || 0) - open.song.offset, seek = (t, play = true) => { open.player?.seek(Math.max(0, t + open.song.offset)); if (play) open.player?.play(); };
    const lineAt = t => { let at = -1; open.song.lines.forEach((line, i) => { if (line.t <= t + .05) at = i; }); return at; };
    function showTab(tab) {
        if (open.tab === tab) return; if (open.tab) open.player?.pause(); open.tab = tab; open.game = null; open.loop = null; document.querySelectorAll('.tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
        open.video.hidden = tab !== 'sing'; open.panel.scrollTop = 0; ({ sing: singTab, meaning: meaningTab, remember: rememberTab, quiz: quizTab })[tab]();
    }
    function tick() {
        if (!open?.player) return; if (open.game?.tick) { open.game.tick(songTime()); return; }
        if (open.tab !== 'sing' || !open.song.timed || open.state !== 'playing') return; let t = songTime();
        if (open.loop != null) { const line = open.song.lines[open.loop]; if (t >= line.end || t < line.t - 1.5) { seek(line.t - .1); t = line.t; } }
        const at = lineAt(t); if (at !== open.at) { open.at = at; paintLines(); } light(t);
    }

    // ---- Sing ----
    function singTab() {
        const { song } = open; if (!song.timed) { tapTimes(); return; }
        open.at = lineAt(songTime()); const match = !song.checked && el('div', { className: 'match' }, el('p', { textContent: 'Do the words come with the music?' }), el('div', { className: 'row center' }, pill('First line starts now', startsNow)), el('div', { className: 'row center', style: 'margin-top:8px' }, pill('Too early', () => nudge(.5)), pill('Too late', () => nudge(-.5)), pill('Yes', () => { song.checked = true; save(); match.remove(); }, true)));
        open.panel.replaceChildren(el('div', { className: 'sing' }, el('div', { className: 'lines' }), match, el('div', { className: 'ctl' }, round('Repeat this line', ICON.loop, loop), round('Play', ICON.play, () => open.state === 'playing' ? open.player?.pause() : open.player?.play(), 'go'), round('Speed', '1×', () => { const next = SPEEDS[(SPEEDS.indexOf(open.speed) + 1) % SPEEDS.length]; open.speed = next; open.player?.speed(next); paintPlay(); })))); paintLines(); paintPlay();
    }
    function nudge(by) { open.song.offset = Math.round((open.song.offset + by) * 10) / 10; save(); toast(`Words moved ${Math.abs(open.song.offset)} s ${open.song.offset < 0 ? 'earlier' : 'later'}.`); }
    /** Videos often have a longer beginning than the song: one press at the first sung word sets all the lines. */
    function startsNow() { if (open.state !== 'playing') { toast('Play the video first.'); return; } open.song.offset = Math.round((open.player.time() - .2 - open.song.lines[0].t) * 10) / 10; save(); toast('All lines moved to match.'); }
    function loop() { const on = open.loop == null; open.loop = on ? Math.max(0, open.at) : null; if (on) seek(open.song.lines[open.loop].t - .1); paintPlay(); }
    function paintPlay() { const [again, play, speed] = document.querySelectorAll('.ctl .round'); if (!play) return; const on = open.state === 'playing'; play.innerHTML = on ? ICON.pause : ICON.play; play.setAttribute('aria-label', on ? 'Pause' : 'Play'); again.setAttribute('aria-pressed', open.loop != null); speed.textContent = `${open.speed}×`.replace('0.', '.'); speed.setAttribute('aria-label', `Speed ${open.speed}`); }
    function paintLines() {
        const host = $('.lines', open.panel); if (!host) return; const from = Math.max(0, open.at - 1);
        host.replaceChildren(...open.song.lines.slice(from, from + 4).map((line, n) => { const i = from + n, on = i === open.at, b = el('button', { type: 'button', className: on ? 'on' : '', on: () => { if (open.loop != null) open.loop = i; seek(line.t - .1); open.at = i; paintLines(); } }); if (on) b.append(...line.text.split(' ').flatMap(w => [el('span', { textContent: w }), ' '])); else b.textContent = line.text; return b; }));
    }
    function light(t) {
        const line = open.song.lines[open.at], words = document.querySelectorAll('.lines .on span'); if (!line || !words.length) return;
        // Word times are a guess: the line's singing time shared out by the length of the words.
        const size = [...words].map(w => w.textContent.length + 2), all = size.reduce((a, b) => a + b, 0), part = (t - line.t) / Math.max(.4, Lookup.sung(line) - line.t); let sum = 0; words.forEach((w, i) => { w.classList.toggle('now', sum / all <= part); sum += size[i]; });
    }
    /** Lyrics without times: press once at the start of each line while the song plays. */
    function tapTimes() {
        const { song } = open, times = []; const view = el('div', { className: 'tap' }), now = pill('This line starts now', () => { if (open.state !== 'playing') { toast('Play the video first.'); return; } times.push(Math.max(0, songTime() - .2)); paint(); }, true), back = pill('Undo', () => { times.pop(); seek((times.at(-1) ?? 0) - 1); paint(); });
        function paint() {
            if (times.length === song.lines.length) { song.lines.forEach((line, i) => { line.t = times[i]; line.end = times[i + 1] ?? times[i] + 6; }); song.timed = song.checked = true; save(); toast('The times are set.'); singTab(); seek(0); return; }
            const at = times.length; view.replaceChildren(el('p', { className: 'then', textContent: at ? song.lines[at - 1].text : 'Play the video. Press the button each time a line starts.' }), el('p', { textContent: song.lines[at].text }), el('p', { className: 'then', textContent: song.lines[at + 1]?.text || '' })); back.hidden = !at; now.textContent = `This line starts now (${at + 1} of ${song.lines.length})`;
        }
        open.panel.replaceChildren(el('div', { className: 'learn' }, view, el('div', { className: 'row center' }, back, now))); paint();
    }

    // ---- Meaning ----
    const partsOf = song => song.breaks.map((from, n) => [from, song.breaks[n + 1] ?? song.lines.length]);
    async function fetchMeaning(song) { if (Object.keys(song.meaning).length) return; try { const answer = await fetch(`meanings/${song.video}.json`); if (answer.ok && useMeaning(song, await answer.json()) && open?.song === song && open.tab === 'meaning') meaningTab(); } catch {} }
    /** { parts: [{ part: 1 or at: seconds, en, ar }], words: { word: { en, ar } } } */
    function useMeaning(song, told) {
        const text = value => typeof value === 'string' ? value.trim().slice(0, 1200) : ''; let n = 0; if (!Array.isArray(told?.parts)) return 0;
        for (const part of told.parts) { const at = Number.isFinite(part.at) ? partsOf(song).filter(([from]) => song.lines[from].t <= part.at + .5).at(-1)?.[0] : song.breaks[part.part - 1]; if (at == null || !text(part.en) && !text(part.ar)) continue; song.meaning[at] = { en: text(part.en) || text(part.ar), ar: text(part.ar) || text(part.en) }; n++; }
        for (const [w, m] of Object.entries(told.words || {})) if (m && typeof m === 'object') song.words[Learn.bare(w)] = { en: text(m.en), ar: text(m.ar) };
        if (n) save(); return n;
    }
    function meaningTab() {
        const { song } = open, prefs = Store.data.prefs, ar = prefs.lang === 'ar', told = Object.keys(song.meaning).length, language = told > 0 && el('div', { className: 'lang' }, ['en', 'ar'].map(code => { const b = pill(code === 'en' ? 'English' : 'عربي', () => { prefs.lang = code; save(); const top = open.panel.scrollTop; meaningTab(); open.panel.scrollTop = top; }); b.setAttribute('aria-pressed', (code === 'ar') === ar); return b; }));
        const none = !told && el('div', { className: 'none' }, el('p', { textContent: 'No meaning for this song yet. Copy the question, send it to Claude, then paste the answer here.' }), el('div', { className: 'row' }, pill('Copy the question', copyQuestion, true), pill('Paste the answer', pasteAnswer)));
        open.panel.replaceChildren(el('div', { className: 'read' }, language, none, el('p', { textContent: 'Tap any word to see what it means.', style: 'padding-top:8px' }), ...partsOf(song).map(([from, to]) => { const m = song.meaning[from]; return el('section', { className: 'part' }, ...song.lines.slice(from, to).map(line => el('p', {}, ...line.text.split(' ').flatMap(w => { const known = song.words[Learn.bare(w)], node = el(known ? 'button' : 'span', { className: 'w', textContent: w, on: () => word(w) }); if (known) node.type = 'button'; return [node, ' ']; }))), m && el('p', { className: 'say', lang: ar ? 'ar' : 'en', textContent: ar ? m.ar : m.en })); })));
    }
    async function copyQuestion() {
        const { song } = open, text = `I am learning English (my first language is Arabic) with the song "${song.title}" by ${song.artist}. For each numbered part below, explain in your own simple words what it means: "en" in easy English, "ar" in clear Arabic, 1 to 3 sentences each, including feelings, slang and hidden meaning. Then explain up to 15 difficult words or expressions (single words). Do not repeat the lyrics. Answer only with JSON, exactly like this:\n{"parts":[{"part":1,"en":"…","ar":"…"}],"words":{"word":{"en":"…","ar":"…"}}}\n\n` + partsOf(song).map(([from, to], n) => `Part ${n + 1}:\n${song.lines.slice(from, to).map(line => line.text).join('\n')}`).join('\n\n');
        try { await navigator.clipboard.writeText(text); toast('Copied. Paste it to Claude.'); } catch { show('Copy this question', el('textarea', { value: text, readOnly: true })); }
    }
    function pasteAnswer() {
        const { song } = open, box = el('textarea', { 'aria-label': 'Answer' }); show('Paste the answer', box, el('div', { className: 'row' }, pill('Use it', () => { let told = null; try { told = JSON.parse(box.value.slice(box.value.indexOf('{'), box.value.lastIndexOf('}') + 1)); } catch {} if (!useMeaning(song, told)) { toast('I could not read this answer. Copy all of it, from { to }.'); return; } sheet.close(); toast('The meaning is added.'); if (open?.tab === 'meaning') meaningTab(); }, true))); box.focus();
    }
    async function word(raw) {
        const { song } = open, w = Learn.bare(raw); if (!w) return; const known = song.words[w], en = el('p', { textContent: known?.en || 'Looking…' }), ar = el('p', { lang: 'ar', textContent: known?.ar || '' }); show(w, en, ar); if (known?.en && known.ar) return;
        const [dictionary, arabic] = await Promise.allSettled([known?.en ? null : fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`).then(a => a.ok ? a.json() : null), fetch(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q: w, langpair: 'en|ar' })}`).then(a => a.ok ? a.json() : null)]);
        const senses = dictionary.value?.[0]?.meanings?.slice(0, 3).map(m => `${m.partOfSpeech}: ${m.definitions[0].definition}`), right = arabic.value?.responseStatus === 200 ? arabic.value.responseData.translatedText : '';
        if (!known?.en) en.replaceChildren(...(senses?.length ? senses.map(text => el('span', { textContent: text, style: 'display:block;margin-bottom:6px' })) : ['No meaning found for this word.'])); if (!known?.ar && /[؀-ۿ]/.test(right)) ar.textContent = right;
    }

    // ---- Remember: hide words, or finish the line with the music ----
    function rememberTab(mode = 'hide', part = 0) {
        open.game = null; open.player?.pause(); const { song } = open, seg = el('div', { className: 'seg' }, [['hide', 'Hide words'], ['finish', 'Finish the line']].map(([id, text]) => { const b = pill(text, () => rememberTab(id)); b.setAttribute('aria-pressed', id === mode); return b; })), host = el('div', { className: 'learn' }, seg); open.panel.replaceChildren(host); open.video.hidden = mode !== 'finish';
        if (mode === 'finish') { finishGame(host); return; }
        const parts = partsOf(song), [from, to] = parts[part], lines = song.lines.slice(from, to), words = lines.flatMap((line, l) => line.text.split(' ').map(w => ({ w, l })));
        // A fixed mixed order, so moving the slider only adds gaps.
        const order = words.map((x, i) => [((i + 1) * 2654435761 % 4294967296), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]), view = el('div', { className: 'fade' }), slider = el('input', { type: 'range', min: 0, max: 100, step: 10, value: open.hide ?? 40, id: 'hide' }), shown = el('output'), alone = el('div', { className: 'row center' }, pill('Not yet', () => mark(false)), pill('I sang it alone', () => mark(true), true));
        function paint() { const v = open.hide = +slider.value, gone = new Set(order.slice(0, Math.round(words.length * v / 100))); shown.textContent = `${v}%`; alone.hidden = v < 100; view.replaceChildren(...lines.map((_, l) => el('p', {}, ...words.flatMap((x, i) => x.l !== l ? [] : [gone.has(i) ? gap(x.w) : x.w, ' '])))); }
        function mark(right) { const keys = new Set(Learn.lines(song).map(line => line.key)); for (const k of new Set(lines.map(line => Learn.key(line.text)))) if (keys.has(k)) Learn.grade(song, k, right); save(); toast(right ? `${Learn.percent(song)}% by heart.` : 'These lines come back today.'); if (right && part + 1 < parts.length) rememberTab('hide', part + 1); else { slider.value = 60; paint(); } }
        slider.oninput = paint; const turn = by => rememberTab('hide', part + by), prev = round('Part before', ICON.back, () => turn(-1)), next = round('Next part', ICON.next, () => turn(1)); prev.disabled = !part; next.disabled = part + 1 === parts.length; [prev, next].forEach(b => { b.style.opacity = b.disabled ? .3 : 1; });
        host.append(el('div', { className: 'page' }, prev, `Part ${part + 1} of ${parts.length}`, next), view, alone, el('div', { className: 'slide' }, el('label', { htmlFor: 'hide' }, 'Hidden words', shown), slider)); paint();
    }
    const gap = w => { const b = el('button', { type: 'button', className: 'gone', textContent: w, 'aria-label': 'Hidden word, tap to peek' }); b.onclick = () => { const on = b.classList.toggle('peek'); b.setAttribute('aria-label', on ? w : 'Hidden word, tap to peek'); }; return b; };
    const bars = (list, total) => el('div', { className: 'score', 'aria-hidden': 'true' }, Array.from({ length: total }, (_, i) => el('i', { className: list[i] == null ? '' : list[i] ? 'ok' : 'bad' })));
    function finishGame(host) {
        const { song } = open, box = el('div', { className: 'quiz' }); host.append(box); if (!song.timed) { box.append(el('p', { className: 'text', textContent: 'This needs lyrics with times.' }), pill('Set the times', () => go(`/song/${song.id}/sing`), true)); return; }
        box.append(el('p', { className: 'text', textContent: 'The music stops. You sing the rest.' }), pill('Start', start, true));
        function start() { const targets = Learn.finish(song), marks = []; if (!targets.length) { toast('This song is too short for this game.'); return; } turn(0);
            function turn(n) {
                if (n === targets.length) { end(); return; } const at = targets[n].i, line = song.lines[at], before = song.lines[at - 1], words = line.text.split(' '), keep = Learn.given(line.text); let phase = 'lead';
                const ask = el('p', { className: 'text', textContent: before.text }), top = el('h2', { textContent: 'Listen…' }), buttons = el('div', { className: 'row center' }); box.replaceChildren(bars(marks, targets.length), top, ask, buttons); seek(Math.max(before.t - .1, line.t - 9));
                open.game = { tick(t) { if (phase === 'lead' && open.state === 'playing' && t >= line.t - .12 && t < line.t + 3) stop(); if (phase === 'show' && open.state === 'playing' && t >= line.end) { open.player.pause(); phase = 'done'; } } };
                // For a blocked or silent video the line can still be shown.
                buttons.append(pill('Skip the music', stop));
                function stop() { if (phase !== 'lead') return; phase = 'ask'; open.player?.pause(); top.textContent = 'Your turn. Sing the rest.'; ask.replaceChildren(...words.flatMap((w, i) => [i < keep ? w : gap(w), ' '])); buttons.replaceChildren(pill('Show me', showIt, true)); }
                function showIt() { phase = 'show'; ask.textContent = line.text; seek(line.t - .1); top.textContent = 'Did you know it?'; const mark = right => { marks[n] = right; Learn.grade(song, targets[n].key, right); save(); turn(n + 1); }; buttons.replaceChildren(pill('Not yet', () => mark(false)), pill('I knew it', () => mark(true), true)); }
            }
            function end() { open.game = null; open.player?.pause(); box.replaceChildren(bars(marks, targets.length), el('p', { className: 'big', textContent: `${marks.filter(Boolean).length} of ${marks.length}` }), el('p', { textContent: `You know ${Learn.percent(song)}% of this song by heart.` }), pill('Play again', start, true)); }
        }
    }

    // ---- Questions: one round, wrong answers come back at the end ----
    function ask(host, questions, { done, over, before }) {
        const queue = questions.map(q => ({ q, first: true })), marks = []; let n = 0; step();
        function step() {
            const item = queue.shift(); if (!item || over?.()) { done(marks); return; } const { q, first } = item, at = first ? n++ : -1; before?.(q);
            const next = pill('Next', step, true), options = q.options.map((text, i) => { const b = el('button', { type: 'button', className: 'opt', textContent: text, lang: 'en' }); b.onclick = () => choose(i); return b; }), bar = bars(marks, questions.length); next.hidden = true;
            host.replaceChildren(bar, el('h2', { textContent: first ? q.question : `Once more. ${q.question}` }), el('p', { className: 'text', textContent: q.text }), ...options, next); host.scrollIntoView?.({ block: 'nearest' });
            function choose(i) { if (!next.hidden) return; const right = i === q.right; options[q.right].classList.add('yes'); options[q.right].insertAdjacentHTML('afterbegin', ICON.ok); if (!right) { options[i].classList.add('no'); options[i].insertAdjacentHTML('afterbegin', ICON.close); queue.push({ q, first: false }); } if (first) { marks[at] = right; Learn.grade(q.song, q.key, right); save(); bar.children[at].className = right ? 'ok' : 'bad'; } next.hidden = false; next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' }); }
        }
    }
    function quizTab() {
        const { song } = open, box = el('div', { className: 'quiz' }), start = () => { const list = Learn.quiz(song); if (!list.length) { box.replaceChildren(el('p', { textContent: 'This song has no lines to ask about.' })); return; } ask(box, list, { done: marks => box.replaceChildren(bars(marks, marks.length), el('p', { className: 'big', textContent: `${marks.filter(Boolean).length} of ${marks.length}` }), el('p', { textContent: `You know ${Learn.percent(song)}% of this song by heart. 100% takes a few days: each line must come back and still be there.` }), pill('Another round', start, true)) }); };
        open.panel.replaceChildren(el('div', { className: 'learn' }, box)); start();
    }

    // ---- Daily 2 minutes ----
    function todayPage() {
        const songs = Store.data.songs, list = Learn.daily(songs); document.title = 'Daily 2 minutes'; if (!list.length) { go('/'); return; }
        const LENGTH = 120, began = performance.now(), time = el('i'), name = el('b'), box = el('div', { className: 'quiz' }), left = () => LENGTH - (performance.now() - began) / 1000, timer = setInterval(() => { time.style.transform = `scaleX(${Math.max(0, left() / LENGTH)})`; }, 250); leave = () => clearInterval(timer);
        page.replaceChildren(el('div', { className: 'daily' }, el('div', { className: 'time', 'aria-hidden': 'true' }, time), el('header', { className: 'head' }, round('My songs', ICON.back, () => go('/')), el('div', {}, name)), el('div', { className: 'learn', style: 'flex:1;min-height:0' }, box)));
        ask(box, list, { over: () => left() <= 0, before: q => { wear(q.song); name.textContent = [q.song.title, q.song.artist].filter(Boolean).join(', '); }, done: marks => {
            clearInterval(timer); const answered = marks.filter(mark => mark != null), today = Learn.day(); if (answered.length && !Store.data.days.includes(today)) Store.data.days.push(today); save(); const n = streak(); name.textContent = 'Daily 2 minutes';
            box.replaceChildren(el('p', { className: 'big', textContent: `${answered.filter(Boolean).length} of ${answered.length}` }), el('p', { className: 'text', textContent: n > 1 ? `Done. ${n} days in a row.` : 'Done for today.' }), pill('My songs', () => go('/'), true)); } });
    }

    // ---- Song settings, and small windows ----
    function show(title, ...content) { const x = round('Close', ICON.close, () => sheet.close(), 'x'); sheet.replaceChildren(el('h2', { textContent: title }), x, ...content); if (!sheet.open) sheet.showModal(); }
    sheet.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });
    function settings() {
        const { song } = open, name = (key, text) => { const input = el('input', { type: 'text', value: song[key] || '' }); input.onchange = () => { if (key === 'title' && !input.value.trim()) { input.value = song.title; return; } song[key] = input.value.trim(); save(); $('.head b').textContent = song.title; $('.head span').textContent = [song.artist, song.year].filter(Boolean).join(', '); }; return el('label', {}, text, input); }, link = el('input', { type: 'url', placeholder: 'https://youtu.be/…' });
        const again = () => { const id = song.id, tab = open.tab; leave(); leave = null; sheet.close(); openSong(Store.find(id), tab); }, bin = pill('Delete this song', () => { if (!bin.dataset.sure) { bin.dataset.sure = 1; bin.textContent = 'Press again to delete it and its memory'; return; } Store.remove(song.id); sheet.close(); go('/'); });
        show('Song settings', song.timed && el('div', { className: 'row' }, pill('Match words to music', () => { song.checked = false; save(); sheet.close(); open.tab = null; showTab('sing'); location.replace(`#/song/${song.id}/sing`); })), song.timed && el('hr'), name('title', 'Song'), name('artist', 'Artist'), name('year', 'Year'), el('hr'),
            el('label', {}, 'Another video of this song', link), el('div', { className: 'row' }, pill('Change the video', () => { const id = Lookup.videoId(link.value); if (!id) { toast('This is not a YouTube link.'); return; } song.video = id; song.checked = false; song.offset = 0; save(); again(); })), el('hr'),
            el('details', {}, el('summary', { textContent: 'Other lyrics', style: 'min-height:44px;font-weight:700;cursor:pointer' }), lyricTools(words => { Object.assign(song, words, { meaning: {}, offset: 0, checked: false }); save(); again(); })), el('hr'), el('div', { className: 'row' }, bin));
    }

    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.storage?.persist?.().catch?.(() => {}); route();
})();
