/* From a YouTube link to a song: names (YouTube), year and cover (iTunes), lyrics with times (LRCLIB), and its colours. */
((root) => {
    'use strict';
    const videoId = text => /(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})/.exec(text)?.[1] || (/^[\w-]{11}$/.test(text.trim()) ? text.trim() : null);
    const plain = text => String(text || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[’‘'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const main = artist => artist.split(/\s+(?:feat\.?|ft\.?|featuring)\s+/i)[0].trim();
    // «Adele - Hello (Official Music Video)» → two names; which one is the artist is settled later with iTunes.
    function names(title, channel = '') {
        const clean = title.replace(/[([][^)\]]*\b(official|video|audio|lyrics?|visuali[sz]er|remaster(ed)?|hd|hq|4k|live|explicit|mv|m\/v|with|color coded)\b[^)\]]*[)\]]/gi, '').replace(/\b(official (music )?(video|audio)|lyrics? video|with lyrics|lyrics)\b/gi, '').replace(/\s*\|.*$/, '').replace(/\s+/g, ' ').trim();
        const author = channel.replace(/\s*-\s*topic$/i, '').replace(/vevo$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
        const halves = clean.split(/\s+[-–—~]\s+|\s*:\s+/).map(part => part.replace(/^["“”']+|["“”']+$/g, '').trim()).filter(Boolean);
        if (halves.length < 2) { const quoted = /^(.+?)\s+["“](.+?)["”]/.exec(clean); if (quoted) return { artist: main(quoted[1]), title: quoted[2] }; return { artist: author, title: halves[0] || title }; }
        // The channel's name tells which half is the artist.
        const back = plain(author) && plain(halves[1]).includes(plain(author)) && !plain(halves[0]).includes(plain(author));
        return back ? { artist: main(halves[1]), title: halves[0] } : { artist: main(halves[0]), title: halves[1].replace(/\s+(?:feat\.?|ft\.?)\s+.*$/i, '') };
    }
    const json = async (url, wait = 12000) => { const answer = await fetch(url, { signal: AbortSignal.timeout?.(wait) }); if (!answer.ok) throw Error(answer.status); return answer.json(); };
    const same = (a, b) => { a = plain(a); b = plain(b); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); };
    async function video(id) { const link = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`); const info = await json(`https://www.youtube.com/oembed?format=json&url=${link}`).catch(() => json(`https://noembed.com/embed?url=${link}`)); if (!info.title) throw Error('video'); return names(info.title, info.author_name); }
    async function facts({ artist, title }) {
        const { results = [] } = await json(`https://itunes.apple.com/search?media=music&entity=song&limit=25&term=${encodeURIComponent(`${artist} ${title}`)}`);
        const fits = (a, t) => results.filter(song => same(song.artistName, a) && same(song.trackName.replace(/\s*[([].*$/, ''), t));
        let list = fits(artist, title), turned = false; if (!list.length) { list = fits(title, artist); turned = list.length > 0; }
        if (!list.length) return {};
        const best = list.find(song => plain(song.trackName) === plain(turned ? artist : title)) || list[0];
        return { artist: main(best.artistName), title: best.trackName.replace(/\s*[([](?:feat|with|remaster|\d{4}|live|album|single|radio)[^)\]]*[)\]]/gi, '').trim(), year: Math.min(...list.map(song => +String(song.releaseDate).slice(0, 4) || 9999)), art: best.artworkUrl100 || '', seconds: best.trackTimeMillis / 1000 };
    }
    /** null: there are none. An error: the service did not answer, so trying again can help. */
    async function lyrics({ artist, title, seconds }) {
        // The direct question is much faster than the search.
        const exact = await json(`https://lrclib.net/api/get?${new URLSearchParams({ track_name: title, artist_name: artist, ...(seconds ? { duration: Math.round(seconds) } : {}) })}`, 8000).catch(() => null);
        if (exact?.syncedLyrics && same(exact.artistName, artist) && same(exact.trackName, title)) return read(exact.syncedLyrics);
        const api = 'https://lrclib.net/api/search?'; let list = await json(`${api}${new URLSearchParams({ track_name: title, artist_name: artist })}`, 30000);
        if (!list.some(song => song.syncedLyrics)) list = list.concat(await json(`${api}${new URLSearchParams({ q: `${artist} ${title}` })}`, 30000).catch(() => []));
        list = list.filter(song => same(song.artistName, artist) && same(song.trackName, title) && (song.syncedLyrics || song.plainLyrics));
        const far = song => (song.syncedLyrics ? 0 : 1000) + (seconds ? Math.abs(song.duration - seconds) : 0), best = list.sort((a, b) => far(a) - far(b))[0];
        return best ? read(best.syncedLyrics || best.plainLyrics) : null;
    }

    // ---- Lyric files: LRC, SRT/VTT or plain text → { timed, lines: [{ t, end, text }], breaks: [index of each part's first line] } ----
    const clock = text => text.replace(',', '.').split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
    const tidy = text => text.replace(/<[^>]*>/g, '').replace(/[♪♫]/g, '').replace(/\s+/g, ' ').trim();
    const heading = text => /^[([].*[)\]]$/.test(text) && /verse|chorus|bridge|hook|intro|outro|refrain|instrumental|music/i.test(text);
    function read(text) {
        text = text.replace(/^﻿/, '').replace(/\r/g, ''); let rows = [];
        if (/-->/.test(text)) rows = text.split(/\n\s*\n/).flatMap(block => { const m = /([\d:.,]+)\s*-->\s*([\d:.,]+)[^\n]*\n([\s\S]+)/.exec(block); return m ? [{ t: clock(m[1]), end: clock(m[2]), text: tidy(m[3]) }] : []; });
        else if (/^\s*\[\d+:\d/m.test(text)) { const shift = -(Number(/\[offset:\s*([+-]?\d+)/i.exec(text)?.[1]) || 0) / 1000; rows = text.split('\n').flatMap(row => { const marks = [...row.matchAll(/\[(\d+:\d+(?:[.:]\d+)?)\]/g)], words = tidy(row.replace(/\[[^\]]*\]/g, '')); return marks.map(m => ({ t: Math.max(0, clock(m[1]) + shift), text: words })); }).sort((a, b) => a.t - b.t); }
        else rows = text.split('\n').map(row => ({ t: null, text: tidy(row) }));
        const lines = [], starts = new Set([0]);
        rows.forEach((row, i) => {
            if (!row.text || heading(row.text)) { if (lines.length) { starts.add(lines.length); const last = lines.at(-1); if (row.t != null && last.end == null) last.end = row.t; } return; }
            const line = { t: row.t, end: row.end ?? null, text: row.text }; if (lines.length && line.t != null && lines.at(-1).end == null) lines.at(-1).end = line.t; lines.push(line);
        });
        if (lines.length && lines.at(-1).t != null && lines.at(-1).end == null) lines.at(-1).end = lines.at(-1).t + 6;
        // A long silence also starts a new part.
        lines.forEach((line, i) => { if (i && line.t != null && line.t - sung(lines[i - 1]) > 5) starts.add(i); });
        return { timed: lines.length > 0 && lines.every(line => line.t != null), lines, breaks: split(lines.length, [...starts]) };
    }
    // About when the singing of a line is over (files only say when the next one starts).
    const sung = line => Math.min(line.end ?? Infinity, line.t + 1 + line.text.split(' ').length * .45);
    // Parts of 2 to 8 lines: a longer stretch is cut into fours, a single line joins the part before it.
    function split(count, starts) {
        starts = [...new Set(starts)].filter(at => at < count).sort((a, b) => a - b); const out = [];
        starts.forEach((from, n) => { const to = starts[n + 1] ?? count; if (to - from < 2 && out.length) return; if (to - from <= 8) { out.push(from); return; } for (let at = from; at < to; at += 4) if (to - at > 1 || at === from) out.push(at); });
        return out;
    }

    // ---- Two colours for each song, from its cover: background, words, highlight, words on the highlight ----
    // No yellow or amber anywhere: a yellow cover gets the stone set.
    const PALETTES = [
        { hue: 352, set: ['#7c1f2b', '#ffe9ec', '#ffb3c0', '#2b0a0f'] }, { hue: 20, set: ['#7a2f1d', '#ffece6', '#ffb7a3', '#2d1008'] }, { hue: 46, set: ['#e3e1dc', '#26231f', '#8c1c3c', '#ffffff'] }, { hue: 80, set: ['#c3d68c', '#1f2b14', '#6b1f3a', '#ffffff'] },
        { hue: 150, set: ['#1f5a45', '#e8f8ee', '#9ff0c0', '#0d2a1c'] }, { hue: 192, set: ['#1f4e5f', '#e6f6fb', '#8fe6f2', '#0c2730'] }, { hue: 205, set: ['#a9d3ee', '#0f2b40', '#8c2050', '#ffffff'] }, { hue: 226, set: ['#22408f', '#e6ecff', '#a9d2ff', '#0f1f4d'] },
        { hue: 266, set: ['#4a2c82', '#f0e6ff', '#d9bcff', '#1f1038'] }, { hue: 312, set: ['#6d1f56', '#ffe4f1', '#ffb0dc', '#2c0a22'] }, { hue: 336, set: ['#f3b4c6', '#45102d', '#8f0f3a', '#ffffff'] }, { hue: null, set: ['#23273f', '#e9ecff', '#ffa9b8', '#2a1016'] }
    ];
    const nearest = hue => { let best = 0, gap = 999; PALETTES.forEach((p, i) => { if (p.hue == null) return; const d = Math.min(Math.abs(p.hue - hue), 360 - Math.abs(p.hue - hue)); if (d < gap) { gap = d; best = i; } }); return best; };
    const byName = text => [...plain(text)].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTES.length;
    async function palette(art, name) {
        if (!art) return byName(name);
        try {
            const image = new Image(); image.crossOrigin = 'anonymous'; image.src = art; await image.decode();
            const c = document.createElement('canvas'), N = 24; c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, N, N);
            const { data } = g.getImageData(0, 0, N, N), bins = Array(24).fill(0); let colour = 0;
            for (let i = 0; i < data.length; i += 4) { const [r, gr, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255], hi = Math.max(r, gr, b), d = hi - Math.min(r, gr, b); if (d < .12) continue; const h = 60 * (hi === r ? ((gr - b) / d + 6) % 6 : hi === gr ? (b - r) / d + 2 : (r - gr) / d + 4); bins[Math.floor(h / 15) % 24] += d; colour += d; }
            return colour < N * N * .04 ? byName(name) : nearest(bins.indexOf(Math.max(...bins)) * 15 + 7);
        } catch { return byName(name); }
    }
    const api = { videoId, names, video, facts, lyrics, read, split, sung, plain, palette, PALETTES };
    if (typeof module !== 'undefined') module.exports = api;
    root.Lookup = api;
})(globalThis);
