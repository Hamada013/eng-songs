/* Eng Songs: shelf → one song (sing, learn, quiz) and two minutes a day. */
(() => {
    'use strict';
    const $ = (s, host = document) => host.querySelector(s), page = $('#page'), sheet = $('#sheet');
    const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
    const ICON = { back: svg('<path d="m14 6-6 6 6 6"/>'), next: svg('<path d="m10 6 6 6-6 6"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), close: svg('<path d="m6 6 12 12M18 6 6 18"/>'), more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500"/>'), play: svg('<path d="M8 5v14l11-7z" fill="currentColor"/>'), pause: svg('<path d="M8.500 6v12M15.500 6v12" stroke-width="4"/>'), loop: svg('<path d="M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5"/>'), ok: svg('<path d="m5 12 5 5 9-11"/>'), no: svg('<path d="M12 6v8M12 18h.01"/>'), wait: svg('<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>'),
        sing: svg('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'), learn: svg('<path d="M5 20v-5h5v-5h5V5h5"/>'), mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), quiz: svg('<path d="m5 12 5 5 9-11"/>') };
    const el = (tag, props = {}, ...kids) => { const node = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (v != null) k === 'html' ? node.innerHTML = v : k === 'on' ? node.onclick = v : k in node && k !== 'list' ? node[k] = v : node.setAttribute(k, v); node.append(...kids.flat(2).filter(kid => kid != null && kid !== false)); return node; };
    const round = (label, icon, on, extra = '') => el('button', { type: 'button', className: `round ${extra}`, 'aria-label': label, title: label, html: icon, on }), pill = (text, on, main) => el('button', { type: 'button', className: `pill${main ? ' main' : ''}`, textContent: text, on });
    let toastTimer; const toast = text => { const box = $('#toast'); box.textContent = text; box.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { box.hidden = true; }, 2800); };
    const save = () => { if (!Store.save()) toast('This device has no space left to save.'); };
    const paletteOf = song => Lookup.PALETTES[song?.palette]?.set, dress = (node, song) => { const set = song ? paletteOf(song) || Lookup.PALETTES[0].set : null; ['--c', '--i', '--hot', '--on'].forEach((name, n) => set ? node.style.setProperty(name, set[n]) : node.style.removeProperty(name)); return node; };
    function wear(song) { dress(document.documentElement, song); $('meta[name=theme-color]').content = song ? paletteOf(song)[0] : '#e8e6f2'; }
    const go = path => { location.hash = path; };

    // ---- Pages: #/  #/add  #/today  #/song/<id>/<tab> ----
    let leave = null; const tabOf = tab => ['sing', 'learn', 'quiz'].includes(tab) ? tab : tab === 'remember' ? 'learn' : 'sing';
    function route() {
        const [, name, id, tab] = location.hash.split('/'), song = name === 'song' && Store.find(id); if (sheet.open) sheet.close();
        if (song && open?.song === song) { showTab(tabOf(tab)); return; }
        leave?.(); leave = null; scrollTo(0, 0);
        if (song) openSong(song, tab); else if (name === 'add') addPage(); else if (name === 'today') todayPage(); else shelf();
    }
    addEventListener('hashchange', route);

    // ---- Shelf: today's practice, the last song, then the others ----
    const opened = song => song.opened || Date.parse(song.added) || 0;
    /** The video's own picture on the song's colour; without internet the colour and a note stay. */
    const cover = song => { const image = el('img', { src: `https://i.ytimg.com/vi/${song.video}/mqdefault.jpg`, alt: '', decoding: 'async' }); image.onerror = () => image.remove(); return el('span', { className: 'cover', html: ICON.sing }, image); };
    function songCard(song, last) {
        const know = Learn.percent(song), meter = el('span', { className: 'meter' }, el('i')); meter.firstChild.style.width = `${know}%`;
        return dress(el('button', { type: 'button', className: `card${last ? ' last' : ''}`, on: () => go(`/song/${song.id}/sing`) }, cover(song), el('span', { className: 'about' }, last && el('span', { className: 'again', textContent: 'Keep singing' }), el('b', { textContent: song.title }), song.artist && el('span', { className: 'by', textContent: song.artist }), el('span', { className: 'know' }, meter, el('span', { textContent: `${know}%`, 'aria-label': `${know}% by heart` })))), song);
    }
    function week() {
        const today = Learn.day(), days = new Set(Store.data.days), list = Array.from({ length: 7 }, (_, n) => today - 6 + n), count = list.filter(at => days.has(at)).length;
        return el('span', { className: 'week', role: 'img', 'aria-label': `Practised ${count} of the last 7 days` }, list.map(at => el('span', { className: `${days.has(at) ? 'did' : ''}${at === today ? ' now' : ''}` }, el('i', { html: days.has(at) ? ICON.ok : '' }), 'SMTWTFS'[(at + 4) % 7])));
    }
    function shelf() {
        wear(null); document.title = 'Eng Songs'; const songs = [...Store.data.songs].sort((a, b) => opened(b) - opened(a)), box = el('div', { className: 'shelf' }, el('div', { className: 'top' }, el('h1', { textContent: 'My songs' }), songs.length > 0 && round('Add a song', ICON.plus, () => go('/add'))));
        if (!songs.length) box.append(el('div', { className: 'empty' }, el('img', { src: 'assets/icons/icon-192.png', alt: '', width: 132, height: 132 }), el('h2', { textContent: 'Learn a song you love by heart' }), el('p', { textContent: 'Paste its YouTube link. The name and the lyrics come by themselves.' }), pill('Add my first song', () => go('/add'), true)));
        else {
            const due = songs.reduce((n, song) => n + Learn.dueLines(song).length, 0), done = Store.data.days.includes(Learn.day()), n = streak();
            box.append(el('button', { type: 'button', className: 'today', on: () => go('/today') }, el('span', {}, el('b', { textContent: 'Daily 2 minutes' }), done ? `Done today${n > 1 ? `, ${n} days in a row` : ''}` : due ? `${due} ${due === 1 ? 'line' : 'lines'} to bring back` : 'New lines to learn'), el('span', { className: 'round', html: done ? ICON.ok : ICON.play }), week()), songCard(songs[0], true));
            if (songs.length > 1) box.append(el('h2', { className: 'others', textContent: 'Other songs' }), el('div', { className: 'cards' }, songs.slice(1).map(song => songCard(song))));
        }
        page.replaceChildren(box);
    }
    function streak() { const days = new Set(Store.data.days); let at = Learn.day(), n = 0; if (!days.has(at)) at--; while (days.has(at)) { n++; at--; } return n; }
    const fileButton = (text, accept, take) => { const input = el('input', { type: 'file', accept }); input.onchange = async () => { const file = input.files[0]; input.value = ''; if (file) take(await file.text()); }; return el('label', { className: 'pill file' }, text, input); };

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
            const words = await Lookup.lyrics(draft).catch(() => 'slow'); if (mine !== run) return; if (words === 'slow') { draft.lyrics = 'slow'; draft.words = null; paint(); } else take(words);
        }
        function take(words) { if (!words?.lines.length) { draft.lyrics = 'no'; draft.words = null; } else { draft.words = words; draft.lyrics = words.timed ? 'ok' : 'plain'; } paint(); }
        function paint() {
            const tick = (state, text) => { const sign = ['plain', 'slow'].includes(state) ? 'no' : state, li = el('li', { html: ICON[sign] }, text); li.dataset.state = sign; return li; };
            const field = (name, text) => { const input = el('input', { type: 'text', value: draft[name] || '' }); input.oninput = () => { draft[name] = input.value.trim(); }; return el('label', {}, text, input); };
            const card = draft.title && dress(el('div', { className: 'found' }, el('b', { textContent: draft.title }), `${draft.artist}${draft.year ? `, ${draft.year}` : ''}`), draft.palette == null ? { palette: 5 } : draft);
            const fix = el('details', { open: draft.names === 'no' }, el('summary', { textContent: 'Wrong name? Fix it', style: 'min-height:44px;font-weight:700;cursor:pointer' }), el('div', { className: 'add', style: 'padding:0 0 6px' }, field('title', 'Song'), field('artist', 'Artist'), el('div', { className: 'row' }, pill('Look again', () => { if (!draft.title) return; draft.names = 'ok'; look(++run); }))));
            const own = ['no', 'plain'].includes(draft.lyrics) && el('div', { className: 'add', style: 'padding:0' }, el('p', { textContent: draft.lyrics === 'no' ? 'Add the lyrics yourself: a .srt or .lrc file, or paste the text.' : 'These lyrics have no times. You can set them by tapping along, or add a .srt or .lrc file.' }), lyricTools(take));
            result.replaceChildren(...[card, el('ul', { className: 'ticks', role: 'status' }, tick(draft.names, { wait: 'Reading the name…', ok: 'Artist and title', no: 'No name found. Write it below.' }[draft.names]), tick(draft.lyrics, { wait: 'Looking for the lyrics…', ok: `Lyrics with times, ${draft.words?.lines.length} lines`, plain: `Lyrics without times, ${draft.words?.lines.length} lines`, no: 'No lyrics found', slow: 'The lyrics service did not answer' }[draft.lyrics])), draft.lyrics === 'slow' && el('div', {}, pill('Try again', () => look(++run), true)), draft.names !== 'wait' && fix, own,
                draft.words && draft.title && el('div', {}, pill('Put it on the shelf', keep, true))].filter(Boolean));
        }
        function keep() {
            const id = `s${Date.now().toString(36)}`, { lines, breaks, timed } = draft.words;
            Store.add({ id, video: draft.video, title: draft.title, artist: draft.artist || '', year: draft.year || '', palette: draft.palette ?? 5, lines, breaks, timed, offset: 0, checked: false, memory: {}, added: new Date().toISOString() }); save(); go(`/song/${id}/sing`);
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
        song.opened = Date.now(); save(); wear(song); document.title = song.title; const panel = el('div', { className: 'panel' }), video = el('div', { className: 'video' }, el('div'), el('div', { className: 'note', hidden: true })), tabs = el('nav', { className: 'tabs', 'aria-label': 'Song' }, ['Sing', 'Learn', 'Quiz'].map(name => { const b = el('button', { type: 'button', html: ICON[name.toLowerCase()], on: () => location.replace(`#/song/${song.id}/${name.toLowerCase()}`) }, el('span', { textContent: name })); b.dataset.tab = name.toLowerCase(); return b; }));
        open = { song, player: null, panel, video, tab: null, at: -1, view: null, loop: null, speed: 1, level: 'full', game: null, state: 'idle', back: null, pace: song.timed ? Learn.pace(song) : .4 };
        page.replaceChildren(el('div', { className: 'song' }, el('header', { className: 'head' }, round('Back', ICON.back, () => open.back ? open.back() : go('/')), el('div', {}, el('b', { textContent: song.title }), el('span', { textContent: [song.artist, song.year].filter(Boolean).join(', ') })), round('Song settings', ICON.more, settings)), video, panel, tabs));
        const mine = open; leave = () => { clearInterval(mine.timer); mine.game?.stop?.(); mine.player?.destroy(); mine.gone = true; open = null; }; mine.timer = setInterval(tick, 60); startVideo(); showTab(tabOf(tab));
    }
    async function startVideo() {
        const mine = open, note = $('.note', mine.video), say = (text, button) => { note.replaceChildren(el('p', { textContent: text }), ...(button ? [button] : [])); note.hidden = false; }; say('The video is coming…');
        try {
            const player = await SongPlayer.create(mine.video.firstChild, mine.song, { state: state => { mine.state = state; if (open === mine) { paintPlay(); mine.game?.state?.(state); } }, rate: rate => { mine.speed = rate; if (open === mine) paintPlay(); }, error: () => say('YouTube does not let this video play inside other apps. Use another video of the same song.', pill('Change the video', settings)) });
            if (mine.gone || !player) { player?.destroy(); return; } mine.player = player; if (mine.wish != null) { player.seek(mine.wish); player.play(); } await player.ready; note.hidden = true;
        } catch (error) { if (!mine.gone && error.message === 'offline') say('The video needs the internet.', pill('Try again', startVideo)); }
    }
    const songTime = () => (open.player?.time() || 0) - open.song.offset, seek = (t, play = true) => { const at = Math.max(0, t + open.song.offset); if (!open.player) { open.wish = play ? at : null; return; } open.player.seek(at); if (play) open.player.play(); }; // a tap before the player exists is kept
    const lineAt = t => { let at = -1; open.song.lines.forEach((line, i) => { if (line.t <= t + .05) at = i; }); return at; };
    function showTab(tab) {
        if (open.tab === tab) return; if (open.tab) open.player?.pause(); quitGame(); open.tab = tab; open.loop = null; document.querySelectorAll('.tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
        open.video.hidden = tab !== 'sing'; open.panel.scrollTop = 0; ({ sing: singTab, learn: learnTab, quiz: quizTab })[tab]();
    }
    /** Leaves a running game: the voice comes back and the way back is the shelf again. */
    function quitGame() { open.game?.stop?.(); open.game = null; open.wish = null; goBack(null); }
    /** Inside a game or a part the tabs make room, and the arrow goes back to the parts. */
    function goBack(to) { open.back = to; open.panel.parentElement?.classList.toggle('inside', !!to); }
    function tick() {
        if (!open?.player) return; if (open.game?.tick) { open.game.tick(songTime()); return; }
        if (open.tab !== 'sing' || !open.song.timed || open.state !== 'playing') return; let t = songTime();
        if (open.loop) { const [from, to] = open.loop.lines, end = Learn.over(open.song, to - 1, open.pace) + .3, start = open.song.lines[from].t; if (t >= end || t < start - 3) { seek(start - .6); t = start; } }
        follow(t, open.level);
    }
    /** Shows the line of this moment. In a long silence the next line already comes, with a count of 3, 2, 1. */
    function follow(t, level, first = 0, last = open.song.lines.length) {
        const { song } = open, at = lineAt(t), next = song.lines[at + 1], free = at < 0 || t > Learn.over(song, at, open.pace) + .3, ready = next && at + 1 < last && free && next.t - t > .25 && (at < 0 || next.t - Learn.over(song, at, open.pace) > 1.6);
        const i = Math.max(first, Math.min(last - 1, ready ? at + 1 : at)), count = ready && i === at + 1 ? Math.min(4, Math.ceil(next.t - t)) : 0;
        open.at = Math.max(first, at); if (open.view !== `${i}${level}${last}`) { open.view = `${i}${level}${last}`; paintLines(i, level, last); }
        const box = $('.count', open.panel); if (box && box.dataset.n !== `${count}`) { box.dataset.n = count; box.setAttribute('aria-hidden', 'true'); box.replaceChildren(...(count ? count > 3 ? [el('span', { html: ICON.sing })] : Array.from({ length: count }, () => el('i')) : [])); }
        Stage.light(open.panel, song, i, count ? song.lines[i].t - 1 : t, open.pace);
    }

    // ---- Sing: the whole song, with as much help as you want ----
    const HELP = { full: ['Words', 'All the words'], letters: ['Letters', 'First letters only'], pictures: ['Pictures', 'Pictures only'], beats: ['Beats', 'Only the beats'] };
    function singTab() {
        const { song } = open; if (!song.timed) { tapTimes(); return; }
        const match = !song.checked && el('div', { className: 'match' }); if (match) askMatch(match);
        open.panel.replaceChildren(el('div', { className: 'sing' }, el('div', { className: 'count' }), el('div', { className: 'lines' }), match, el('div', { className: 'ctl' }, round('Repeat', ICON.loop, loop, 'again'), round('Play', ICON.play, playPause, 'go'), round('Speed', '1×', faster, 'speed'), el('button', { type: 'button', className: 'pill help', on: () => { open.level = Stage.LEVELS[(Stage.LEVELS.indexOf(open.level) + 1) % 4]; open.view = null; toast(HELP[open.level][1]); paintPlay(); follow(songTime(), open.level); } }))));
        open.view = null; paintPlay(); follow(songTime(), open.level);
    }
    const playPause = () => open.state === 'playing' ? open.player?.pause() : open.player?.play(), faster = () => { open.speed = SPEEDS[(SPEEDS.indexOf(open.speed) + 1) % SPEEDS.length]; open.player?.speed(open.speed); paintPlay(); };
    /** New song: one question. Only «No» opens the buttons that move the words. */
    function askMatch(box) {
        const done = () => { open.song.checked = true; save(); box.remove(); open.view = null; follow(songTime(), open.level); };
        box.replaceChildren(el('p', { textContent: 'Do the words come with the music?' }), el('div', { className: 'row center' }, pill('No', () => { box.replaceChildren(el('div', { className: 'row center' }, pill('First line starts now', startsNow, true)), el('div', { className: 'row center' }, pill('Too early', () => nudge(.5)), pill('Too late', () => nudge(-.5)), pill('Done', done))); open.view = null; follow(songTime(), open.level); }), pill('Yes', done, true)));
    }
    function nudge(by) { open.song.offset = Math.round((open.song.offset + by) * 10) / 10; save(); toast(`Words moved ${Math.abs(open.song.offset)} s ${open.song.offset < 0 ? 'earlier' : 'later'}.`); }
    /** Videos often have a longer beginning than the song: one press at the first sung word sets all the lines. */
    function startsNow() { if (open.state !== 'playing') { toast('Play the video first.'); return; } open.song.offset = Math.round((open.player.time() - .2 - open.song.lines[0].t) * 10) / 10; save(); toast('All lines moved to match.'); }
    /** Repeat: off → this line → this part → off. */
    function loop() {
        const at = Math.max(0, open.at), part = partsOf(open.song).find(([from, to]) => at >= from && at < to);
        open.loop = !open.loop ? { name: 'Line', lines: [at, at + 1] } : open.loop.name === 'Line' && part[1] - part[0] > 1 ? { name: 'Part', lines: part } : null;
        if (open.loop) { toast(open.loop.name === 'Line' ? 'Repeating this line' : 'Repeating this part'); seek(open.song.lines[open.loop.lines[0]].t - .6); } else toast('Repeat is off'); paintPlay();
    }
    function paintPlay() {
        const get = name => $(`.ctl .${name}`, open.panel), play = get('go'), again = get('again'), speed = get('speed'), help = get('help'), on = open.state === 'playing';
        if (play) { play.innerHTML = on ? ICON.pause : ICON.play; play.setAttribute('aria-label', on ? 'Pause' : 'Play'); }
        if (again) { again.setAttribute('aria-pressed', !!open.loop); again.innerHTML = open.loop?.name || ICON.loop; again.setAttribute('aria-label', open.loop ? `Repeat: ${open.loop.name}` : 'Repeat'); }
        if (speed) { speed.textContent = `${open.speed}×`.replace('0.', '.'); speed.setAttribute('aria-label', `Speed ${open.speed}`); } if (help) { help.textContent = HELP[open.level][0]; help.setAttribute('aria-label', `Help: ${HELP[open.level][1]}. Tap for less.`); }
    }
    /** One line big, the next one small under it, so you can read ahead. */
    function paintLines(i, level, last) {
        const host = $('.lines', open.panel); if (!host) return; const { song } = open, line = song.lines[i], next = i + 1 < last && song.lines[i + 1], lead = open.game?.from != null && i < open.game.from;
        const jump = (n, ...kids) => el('button', { type: 'button', className: n === i ? 'on' : 'then', on: () => { if (open.game) { if (level === 'beats') toast('Sing it from memory.'); return; } if (open.loop?.name === 'Line') open.loop.lines = [n, n + 1]; seek(song.lines[n].t - .1); open.view = null; } }, kids);
        const on = jump(i, Stage.units(line, lead ? 'full' : level)); on.setAttribute('aria-label', level === 'full' || lead ? line.text : 'This line is hidden'); if (lead) on.classList.add('lead');
        const after = next && level === 'full' ? next.text : next && level === 'letters' ? Stage.units({ ...next, pics: next.text.split(' ').map(() => '') }, 'letters') : next && level === 'pictures' ? Stage.wordsOf(next).filter(word => word.picture).map(word => Stage.card(word.picture)) : null;
        host.replaceChildren(on, ...(after?.length ? [jump(i + 1, after)] : [])); Stage.fit(host);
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

    const partsOf = song => song.breaks.map((from, n) => [from, song.breaks[n + 1] ?? song.lines.length]);

    // ---- Learn: the song in small parts, five steps each. The help gets smaller until you sing alone. ----
    const STEPS = [['Listen', 'Hum the tune', 'full'], ['Together', 'Sing with the voice', 'full'], ['Letters', 'Sing. The first letters help', 'letters'], ['Pictures', 'Sing from the pictures', 'pictures'], ['Alone', 'The voice stops. Keep singing', 'beats']];
    function learnTab() {
        quitGame(); open.player?.pause(); open.video.hidden = true; const { song } = open, list = Learn.chunks(song), now = Learn.nextChunk(song);
        if (!song.timed) { open.panel.replaceChildren(el('div', { className: 'learn' }, el('div', { className: 'quiz' }, el('p', { className: 'text', textContent: 'This needs lyrics with times.' }), pill('Set the times', () => go(`/song/${song.id}/sing`), true)))); return; }
        const row = (chunk, n) => {
            const know = Learn.strength(song, chunk), cards = [...new Set(song.lines.slice(chunk.from, chunk.to).flatMap(line => Stage.wordsOf(line).map(word => word.picture)).filter(Boolean))].slice(0, 5), meter = el('span', { className: 'meter' }, el('i')); meter.firstChild.style.width = `${know}%`;
            return el('button', { type: 'button', className: `part${n === now ? ' now' : ''}`, on: () => runPart(n), 'aria-label': `Part ${n + 1}: ${song.lines[chunk.from].text}. ${know}% by heart` }, el('span', { className: 'num', textContent: n + 1 }), el('span', { className: 'what' }, el('span', { className: 'cards-in' }, cards.map(Stage.card)), el('b', { textContent: song.lines[chunk.from].text }), el('span', { className: 'know' }, meter, el('span', { textContent: `${know}%` }))));
        };
        const all = Learn.percent(song); open.panel.replaceChildren(el('div', { className: 'learn' }, el('div', { className: 'story' }, list.map(row)), el('div', { className: 'row center' }, pill('Finish the line', () => { goBack(learnTab); open.video.hidden = false; const host = el('div', { className: 'learn' }); open.panel.replaceChildren(host); open.panel.scrollTop = 0; finishGame(host); }), pill('Whole song, no words', () => { open.level = 'beats'; location.replace(`#/song/${song.id}/sing`); })), chart(song, all)));
        const mark = $('.part.now', open.panel); if (mark && now) mark.scrollIntoView({ block: 'center' });
    }
    /** «By heart», day by day: one line, with the 80% mark. */
    function chart(song, now) {
        const log = song.log?.length ? song.log : null; if (!log) return null; const W = 320, H = 132, L = 34, R = 52, T = 12, B = 24, first = log[0][0], span = Math.max(1, log.at(-1)[0] - first), x = d => log.length < 2 ? (L + W - R) / 2 : L + (d - first) / span * (W - L - R), y = v => T + (100 - v) / 100 * (H - T - B), date = d => new Date(d * 864e5).toLocaleDateString('en', { day: 'numeric', month: 'short', timeZone: 'UTC' });
        const points = log.map(([d, v]) => `${x(d).toFixed(1)},${y(v).toFixed(1)}`).join(' '), end = log.at(-1);
        const box = el('figure', { className: 'chart' }, el('figcaption', { textContent: 'By heart, day by day' }), el('div', { html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${now}% by heart now">${[0, 100].map(v => `<path class="grid" d="M${L} ${y(v)}H${W - R}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<path class="goal" d="M${L} ${y(80)}H${W - R}"/><text x="${L - 6}" y="${y(80) + 4}" text-anchor="end">80</text>${log.length > 1 ? `<polyline points="${points}"/>` : ''}${log.map(([d, v]) => `<circle cx="${x(d)}" cy="${y(v)}" r="4"><title>${date(d)}: ${v}%</title></circle>`).join('')}<text class="last" x="${x(end[0]) + 9}" y="${y(end[1]) + 5}">${end[1]}%</text><text x="${x(first)}" y="${H - 6}" text-anchor="${log.length < 2 ? 'middle' : 'start'}">${date(first)}</text>${log.length > 1 ? `<text x="${x(end[0])}" y="${H - 6}" text-anchor="end">${date(end[0])}</text>` : ''}</svg>` }));
        box.append(el('div', { className: 'sr' }, el('table', {}, log.map(([d, v]) => el('tr', {}, el('td', { textContent: date(d) }), el('td', { textContent: `${v}%` })))))); return box;
    }
    function runPart(n) {
        const { song } = open, list = Learn.chunks(song), chunk = list[n], { from, to } = chunk, lines = song.lines; goBack(learnTab); open.video.hidden = false; open.panel.scrollTop = 0;
        let step = 0, sound = null, recorder = null, stream = null, phase = 'rest';
        // The line before comes first, so the parts join up in your memory; the first part starts in the music.
        const near = from && lines[from].t - lines[from - 1].t < 9, first = near ? from - 1 : from, start = near ? lines[first].t - .2 : Math.max(0, lines[from].t - 3.2), end = Math.min(Learn.over(song, to - 1, open.pace) + .7, lines[to]?.t ?? Infinity);
        const wipe = () => { if (sound) URL.revokeObjectURL(sound); sound = null; }, silence = () => { try { if (recorder?.state === 'recording') recorder.stop(); } catch {} };
        open.game = {
            from, stop() { silence(); stream?.getTracks().forEach(track => track.stop()); stream = null; wipe(); open.player?.quiet(false); },
            state() { paintPlay(); },
            tick(t) {
                if (phase !== 'play' || open.state !== 'playing') return; if (t < start - 2) return;
                if (step === 4 && t >= lines[from].t - .12) { if (!this.off) { this.off = true; open.player.quiet(true); if (recorder?.state === 'inactive') { wipe(); recorder.start(); } } }
                if (t >= end) { phase = 'rest'; open.player.pause(); this.off = false; open.player.quiet(false); silence(); if (step === 4) check(); else rest(); return; }
                follow(t, STEPS[step][2], first, to);
            }
        };
        const host = el('div', { className: 'sing run' }); open.panel.replaceChildren(host); show(0);
        function begin() { phase = 'play'; open.game.off = false; open.player?.quiet(false); open.view = null; $('.lines', open.panel)?.classList.remove('rested'); seek(start); follow(start, STEPS[step][2], first, to); }
        function show(at) {
            step = at; phase = 'rest'; const [name, say] = STEPS[at], next = pill(at === 4 ? 'Check' : 'Next', () => at === 4 ? check() : show(at + 1), true); next.classList.add('on-next');
            host.replaceChildren(el('ol', { className: 'steps', 'aria-label': `Step ${at + 1} of 5: ${name}` }, STEPS.map(([title], i) => el('li', { className: i < at ? 'done' : i === at ? 'now' : '', textContent: title }))), el('p', { className: 'say', textContent: say }), el('div', { className: 'count' }), el('div', { className: 'lines' }),
                el('div', { className: 'ctl' }, round('Again', ICON.loop, begin), round('Play', ICON.play, () => { const t = songTime(); if (open.state === 'playing') open.player.pause(); else if (phase === 'rest' || t < start - 2 || t >= end) begin(); else open.player?.play(); }, 'go'), round('Speed', '1×', faster, 'speed'), at === 4 && mic(), next)); paintPlay(); begin();
        }
        /** The step is over: its words stay, so you can look before going on. */
        function rest() { open.view = null; paintPlay(); $('.on-next', host)?.focus({ preventScroll: true }); }
        function mic() {
            const b = round('Record my voice', ICON.mic, async () => { if (stream) { stream.getTracks().forEach(track => track.stop()); stream = recorder = null; b.setAttribute('aria-pressed', false); return; }
                try { const mine = await navigator.mediaDevices.getUserMedia({ audio: true }); if (!open || !b.isConnected) { mine.getTracks().forEach(track => track.stop()); return; } stream = mine; recorder = new MediaRecorder(mine); const bits = []; recorder.ondataavailable = event => bits.push(event.data); recorder.onstop = () => { if (!bits.length) return; wipe(); sound = URL.createObjectURL(new Blob(bits.splice(0), { type: recorder?.mimeType || 'audio/mp4' })); $('.hear', open?.panel)?.removeAttribute('hidden'); }; b.setAttribute('aria-pressed', true); toast('Your voice will be recorded when the singer stops.'); begin(); } catch { toast('The microphone is not allowed.'); } });
            b.setAttribute('aria-pressed', !!stream); return b;
        }
        /** You judge: every line counts as known unless you tap it. */
        function check() {
            phase = 'rest'; open.player?.pause(); open.player?.quiet(false); silence(); const shown = [...new Map(lines.slice(from, to).map(line => [Learn.key(line.text), line])).entries()], missed = new Set(); let audio = null;
            const hear = pill('Hear me', () => { audio?.pause(); audio = new Audio(sound); audio.play().catch(() => {}); }); hear.classList.add('hear'); hear.hidden = !sound;
            host.replaceChildren(el('p', { className: 'say', textContent: 'Tap a line you missed' }), el('div', { className: 'check' }, shown.map(([k, line]) => { const b = el('button', { type: 'button', className: 'opt', textContent: line.text, 'aria-pressed': 'false' }); b.onclick = () => { const bad = !missed.has(k); if (bad) missed.add(k); else missed.delete(k); b.classList.toggle('no', bad); b.setAttribute('aria-pressed', bad); }; return b; })),
                el('div', { className: 'ctl' }, pill('Hear the song', () => { audio?.pause(); seek(lines[from].t - .2); open.game.hear = true; const watch = setInterval(() => { if (!open?.game?.hear || songTime() >= end) { clearInterval(watch); if (open?.game?.hear) { open.player.pause(); open.game.hear = false; } } }, 100); }), hear, pill('Done', () => { audio?.pause(); open.game.hear = false; open.player?.pause(); finish(shown.map(([k]) => k), missed); }, true)));
        }
        function finish(keys, missed) {
            chunk.keys.forEach(k => Learn.grade(song, k, !missed.has(k))); markDay(); save(); const right = keys.length - missed.size, more = n + 1 < list.length;
            host.replaceChildren(el('div', { className: 'quiz' }, bars(keys.map(k => !missed.has(k)), keys.length), el('p', { className: 'big', textContent: `${right} of ${keys.length}` }), el('p', { textContent: missed.size ? 'The missed lines come back today.' : 'These lines come back tomorrow, so they stay.' }), el('div', { className: 'row' }, pill('Once more', () => { open.panel.replaceChildren(host); show(2); }, missed.size > 0), more && pill('Next part', () => { open.game.stop(); runPart(n + 1); }, !missed.size), pill('All parts', learnTab, !more && !missed.size))));
        }
    }
    function markDay() { const today = Learn.day(); if (!Store.data.days.includes(today)) Store.data.days.push(today); }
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
            function end() { open.game = null; open.player?.pause(); box.replaceChildren(bars(marks, targets.length), el('p', { className: 'big', textContent: `${marks.filter(Boolean).length} of ${marks.length}` }), el('p', { textContent: `You know ${Learn.percent(song)}% of this song by heart.` }), el('div', { className: 'row' }, pill('Play again', start), pill('All parts', learnTab, true))); }
        }
    }

    // ---- Questions: one round, wrong answers come back at the end ----
    function ask(host, questions, { done, over, before }) {
        const queue = questions.map(q => ({ q, first: true })), marks = []; let n = 0; step();
        function step() {
            const item = queue.shift(); if (!item || over?.()) { done(marks); return; } const { q, first } = item, at = first ? n++ : -1; before?.(q); if (q.kind === 'sing') { singIt(q, first, at); return; }
            const next = pill('Next', step, true), options = q.options.map((text, i) => { const b = el('button', { type: 'button', className: 'opt', textContent: text, lang: 'en' }); b.onclick = () => choose(i); return b; }), bar = bars(marks, questions.length); next.hidden = true;
            host.replaceChildren(bar, el('h2', { textContent: first ? q.question : `Once more. ${q.question}` }), el('p', { className: 'text', textContent: q.text }), ...options, next); host.scrollIntoView?.({ block: 'nearest' });
            function choose(i) { if (!next.hidden) return; const right = i === q.right; options[q.right].classList.add('yes'); options[q.right].insertAdjacentHTML('afterbegin', ICON.ok); if (!right) { options[i].classList.add('no'); options[i].insertAdjacentHTML('afterbegin', ICON.close); queue.push({ q, first: false }); } if (first) { marks[at] = right; Learn.grade(q.song, q.key, right, undefined, Learn.CHOOSING); save(); bar.children[at].className = right ? 'ok' : 'bad'; } next.hidden = false; next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' }); }
        }
        /** No choices: sing it, look, and say if you knew it. */
        function singIt(q, first, at) {
            const answer = el('p', { className: 'text answer', textContent: q.start ? `${q.start} …` : '…' }), help = pill('First letters', () => { answer.replaceChildren(...Stage.units({ text: q.answer, pics: q.answer.split(' ').map(() => '') }, 'letters')); help.hidden = true; }), look = pill('Show me', () => { const line = q.song.lines.find(entry => Learn.key(entry.text) === q.key); answer.replaceChildren(...Stage.units(line, 'full')); row.replaceChildren(pill('Not yet', () => mark(false)), pill('I knew it', () => mark(true), true)); }, true), row = el('div', { className: 'row' }, help, look);
            const mark = right => { if (first) { marks[at] = right; Learn.grade(q.song, q.key, right); save(); } if (!right) queue.push({ q, first: false }); step(); };
            host.replaceChildren(bars(marks, questions.length), el('h2', { textContent: first ? q.question : `Once more. ${q.question}` }), el('p', { className: 'text', textContent: q.text }), answer, row);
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
            clearInterval(timer); const answered = marks.filter(mark => mark != null); if (answered.length) markDay(); save(); const n = streak(); name.textContent = 'Daily 2 minutes';
            box.replaceChildren(el('p', { className: 'big', textContent: `${answered.filter(Boolean).length} of ${answered.length}` }), el('p', { className: 'text', textContent: n > 1 ? `Done. ${n} days in a row.` : 'Done for today.' }), pill('My songs', () => go('/'), true)); } });
    }

    // ---- Song settings, and small windows ----
    function show(title, ...content) { const x = round('Close', ICON.close, () => sheet.close(), 'x'); sheet.replaceChildren(el('h2', { textContent: title }), x, ...content); if (!sheet.open) sheet.showModal(); }
    sheet.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });
    function settings() {
        const { song } = open, name = (key, text) => { const input = el('input', { type: 'text', value: song[key] || '' }); input.onchange = () => { if (key === 'title' && !input.value.trim()) { input.value = song.title; return; } song[key] = input.value.trim(); save(); $('.head b').textContent = song.title; $('.head span').textContent = [song.artist, song.year].filter(Boolean).join(', '); }; return el('label', {}, text, input); }, link = el('input', { type: 'url', placeholder: 'https://youtu.be/…' });
        const again = () => { const id = song.id, tab = open.tab; leave(); leave = null; sheet.close(); openSong(Store.find(id), tab); }, bin = pill('Delete this song', () => { if (!bin.dataset.sure) { bin.dataset.sure = 1; bin.textContent = 'Press again to delete it and its memory'; return; } Store.remove(song.id); sheet.close(); go('/'); });
        show('Song settings', el('div', { className: 'row' }, pill('Change this line', () => editLine(Math.max(0, open.at))), song.timed && pill('Match words to music', () => { song.checked = false; save(); sheet.close(); open.tab = null; showTab('sing'); location.replace(`#/song/${song.id}/sing`); })), el('hr'), name('title', 'Song'), name('artist', 'Artist'), name('year', 'Year'), el('hr'),
            el('label', {}, 'Another video of this song', link), el('div', { className: 'row' }, pill('Change the video', () => { const id = Lookup.videoId(link.value); if (!id) { toast('This is not a YouTube link.'); return; } song.video = id; song.checked = false; song.offset = 0; save(); again(); })), el('hr'),
            el('details', {}, el('summary', { textContent: 'Other lyrics', style: 'min-height:44px;font-weight:700;cursor:pointer' }), lyricTools(words => { Object.assign(song, words, { offset: 0, checked: false }); save(); again(); })), el('hr'), el('div', { className: 'row' }, bin));
    }

    /** Correct the words of a line, or choose your own picture for a word: what you choose yourself is remembered best. */
    function editLine(i) {
        const { song } = open, line = song.lines[i], input = el('input', { type: 'text', value: line.text }), words = el('div', { className: 'chips' }), picker = el('div', { hidden: true }); let pics = Stage.wordsOf(line).map(word => word.picture || ''), at = -1;
        const now = () => ({ text: input.value.trim().replace(/\s+/g, ' ') || line.text, pics });
        function paint() { words.replaceChildren(...now().text.split(' ').map((text, n) => { const b = el('button', { type: 'button', className: 'chip', 'aria-pressed': n === at, 'aria-label': `Picture for ${text}`, on: () => { at = n; paint(); pick(Learn.bare(text)); } }, pics[n] ? Stage.card(pics[n]) : el('span', { className: 'none', html: ICON.plus }), el('span', { textContent: text })); return b; })); }
        function pick(word) {
            const names = Object.keys(SONG_ICONS), find = el('input', { type: 'text', placeholder: 'rain, love, road…', 'aria-label': 'Find a picture' }), grid = el('div', { className: 'grid' });
            const list = () => { const q = Learn.bare(find.value || ''), hits = q ? [...new Set(Object.entries(PICTURE_WORDS).filter(([w]) => w.startsWith(q)).map(([, name]) => name))] : [...new Set([Stage.pictureOf(word), ...names])].filter(Boolean); grid.replaceChildren(...['', ...hits].map(name => el('button', { type: 'button', 'aria-label': name || 'No picture', title: name || 'No picture', on: () => { pics[at] = name; paint(); } }, name ? Stage.card(name) : el('span', { className: 'none', html: ICON.close })))); };
            find.oninput = list; picker.replaceChildren(find, grid); picker.hidden = false; list();
        }
        input.oninput = () => { const text = now().text.split(' '); pics = text.map((w, n) => pics[n] ?? Stage.pictureOf(w) ?? ''); at = -1; picker.hidden = true; paint(); };
        const turn = by => { const to = i + by; if (song.lines[to]) editLine(to); }; paint();
        show(`Line ${i + 1} of ${song.lines.length}`, input, words, picker, el('div', { className: 'row' }, round('Line before', ICON.back, () => turn(-1)), round('Next line', ICON.next, () => turn(1)), pill('Save', () => { const { text } = now(), old = Learn.key(line.text); song.lines.forEach(entry => { if (Learn.key(entry.text) === old) entry.pics = [...pics]; }); Learn.rename(song, i, text); save(); open.view = null; if (open.tab === 'sing' && song.timed) follow(songTime(), open.level); else if (open.tab === 'learn' && !open.game) learnTab(); toast('Saved.'); sheet.close(); }, true)));
    }

    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.storage?.persist?.().catch?.(() => {}); route();
})();
