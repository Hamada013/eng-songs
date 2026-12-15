/* Songs, lyrics and memory stay in this browser (eng-songs-v1). A saved copy moves them to another device. */
((root) => {
    'use strict';
    const KEY = 'eng-songs-v1', empty = () => ({ version: 1, songs: [], days: [], prefs: {} });
    const valid = data => data?.version === 1 && Array.isArray(data.songs) && data.songs.every(song => typeof song.id === 'string' && typeof song.title === 'string' && Array.isArray(song.lines) && Array.isArray(song.breaks));
    let data; try { data = JSON.parse(localStorage.getItem(KEY)); } catch {} if (!valid(data)) data = empty();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } };
    /** Adds the copy's songs; a song that is already here keeps whichever memory is further on. */
    function merge(copy) {
        if (!valid(copy)) return -1; let added = 0;
        for (const song of copy.songs) { const mine = data.songs.find(entry => entry.id === song.id); if (!mine) { data.songs.push(song); added++; continue; } for (const [k, m] of Object.entries(song.memory || {})) if (!mine.memory?.[k] || mine.memory[k].last < m.last) (mine.memory ||= {})[k] = m; if (!Object.keys(mine.meaning || {}).length) { mine.meaning = song.meaning; mine.words = song.words; } }
        data.days = [...new Set([...data.days, ...(copy.days || [])])].sort((a, b) => a - b); save(); return added;
    }
    root.Store = { get data() { return data; }, save, merge, find: id => data.songs.find(song => song.id === id) || null, add: song => { data.songs.push(song); return save(); }, remove: id => { data.songs = data.songs.filter(song => song.id !== id); save(); } };
})(globalThis);
