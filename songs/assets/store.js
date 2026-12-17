/* Songs, lyrics and memory stay in this browser (eng-songs-v1). */
((root) => {
    'use strict';
    const KEY = 'eng-songs-v1', empty = () => ({ version: 1, songs: [], days: [], prefs: {} });
    const valid = data => data?.version === 1 && Array.isArray(data.songs) && data.songs.every(song => typeof song.id === 'string' && typeof song.title === 'string' && Array.isArray(song.lines) && Array.isArray(song.breaks));
    let data; try { data = JSON.parse(localStorage.getItem(KEY)); } catch {} if (!valid(data)) data = empty();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } };
    root.Store = { get data() { return data; }, save, find: id => data.songs.find(song => song.id === id) || null, add: song => { data.songs.push(song); return save(); }, remove: id => { data.songs = data.songs.filter(song => song.id !== id); save(); } };
})(globalThis);
