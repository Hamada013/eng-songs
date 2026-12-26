/* A thin wrapper round YouTube's own embedded player (its controls, ads and logo are left alone, nothing covers it).
 * time() is smoothed, because YouTube only reports the time a few times a second. */
((root) => {
    'use strict';
    let api = null;
    function load() {
        return api ||= new Promise((resolve, reject) => {
            if (root.YT?.Player) { resolve(root.YT); return; }
            const script = document.createElement('script'), timer = setTimeout(() => fail(), 60000);
            const fail = () => { clearTimeout(timer); api = null; script.remove(); reject(Error('offline')); };
            root.onYouTubeIframeAPIReady = () => { clearTimeout(timer); resolve(root.YT); };
            script.src = 'https://www.youtube.com/iframe_api'; script.onerror = fail; document.head.append(script);
        });
    }
    async function create(host, song, on) {
        const YT = await load(); if (!host.isConnected) return null;
        const slot = document.createElement('div'); host.replaceChildren(slot);
        let player, seen = 0, at = 0, rate = 1, playing = false, dead = false, isReady = false, wanted = false, jump = null, first = null, begun = false;
        const ready = new Promise((resolve, reject) => {
            player = new YT.Player(slot, {
                host: 'https://www.youtube-nocookie.com', videoId: song.video, width: '100%', height: '100%',
                playerVars: { playsinline: 1, rel: 0, start: Math.floor(song.start || 0), iv_load_policy: 3 },
                events: {
                    onReady: () => { const frame = player.getIframe?.(); if (frame) frame.title = song.title; isReady = true; resolve(); if (wanted) self.play(); },
                    onStateChange: event => { if (dead) return; const was = playing; playing = event.data === 1; begun ||= playing; seen = player.getCurrentTime?.() || 0; at = performance.now(); if (was !== playing || event.data === 0) on.state?.(event.data === 0 ? 'ended' : playing ? 'playing' : 'paused'); },
                    onPlaybackRateChange: event => { rate = event.data || 1; on.rate?.(rate); },
                    onError: event => { on.error?.(event.data); reject(Error('video ' + event.data)); }
                }
            });
        });
        ready.catch(() => {});
        const self = {
            ready,
            time() {
                const now = player.getCurrentTime?.() || 0;
                // Just after a jump YouTube still reports the old place for a moment.
                if (jump) { if (performance.now() < jump.until && Math.abs(now - jump.from) < 1.2 && Math.abs(now - jump.from) < Math.abs(now - jump.to)) return jump.to; jump = null; }
                if (Math.abs(now - seen) > .001) { seen = now; at = performance.now(); } return playing ? seen + Math.min(.6, (performance.now() - at) / 1000) * rate : now; },
            duration: () => player.getDuration?.() || 0, playing: () => playing,
            // A tap before the video is ready is remembered (slow connections).
            play() { if (!isReady) wanted = true; else if (!begun && first != null) { player.loadVideoById({ videoId: song.video, startSeconds: first }); first = null; } else player.playVideo(); }, pause() { wanted = false; if (isReady) player.pauseVideo(); },
            seek(t) { t = Math.max(0, t); if (!begun) { first = t; return; } // the first start goes straight to its place
                const from = player.getCurrentTime?.() || 0; jump = Math.abs(from - t) > .3 ? { from, to: t, until: performance.now() + 4000 } : null; player.seekTo?.(t, true); seen = t; at = performance.now(); },
            speed(value) { rate = value; player.setPlaybackRate?.(value); },
            // The voice goes away while the time runs on, so you can sing alone in time.
            quiet(on) { if (on) player.mute?.(); else player.unMute?.(); },
            destroy() { dead = true; playing = false; try { player.destroy(); } catch {} }
        };
        return self;
    }
    root.SongPlayer = { create };
})(globalThis);
