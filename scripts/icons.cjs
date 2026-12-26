// Makes songs/assets/icons.js: the icon library and which words show each icon.
//   PHOSPHOR=<unpacked @phosphor-icons/core> node scripts/icons.cjs     (Phosphor Icons, MIT licence: songs/assets/LICENSE-phosphor.txt)
const fs = require('node:fs'), path = require('node:path'), here = path.resolve(__dirname, '../songs'), source = process.env.PHOSPHOR;
const rows = name => fs.readFileSync(path.join(__dirname, name), 'utf8').split('\n').filter(row => row.trim() && row[0] !== '#').map(row => row.split(' | ').map(part => part.trim()));
const own = Object.fromEntries(rows('own-icons.txt').map(([name, ...parts]) => [name, parts.map(part => { const kind = part[0], rest = part.slice(2); if (kind === 'd' || kind === 'o') { const [x, y, r] = rest.split(' '); return `<circle cx="${x}" cy="${y}" r="${r}"${kind === 'o' ? ' fill="none" stroke="currentColor" stroke-width="16"' : ''}/>`; } return kind === 's' ? `<path d="${rest}" opacity=".2"/>` : `<path d="${rest}" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`; }).join('')]));
const icons = {}, words = {}; let missing = 0;
for (const [icon, list] of rows('icons.txt')) {
    let name = icon, body;
    if (icon[0] === '+') { name = icon.slice(1); body = own[name]; }
    else if (icon[0] === '=') { name = list.split(' ')[0]; body = `<circle cx="128" cy="128" r="88" fill="#${icon.slice(1)}" stroke="currentColor" stroke-width="12"/>`; }
    else { const file = `${source}/assets/duotone/${name}-duotone.svg`; if (fs.existsSync(file)) { const svg = fs.readFileSync(file, 'utf8'), inner = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg)[1].trim(); if (!/^(?:<(?:path|circle|rect|ellipse|polygon|polyline|line) [\w\s="'.,:#()-]*\/>\s*)+$/.test(inner)) throw Error('unexpected content in ' + name); body = inner; } }
    if (!body) { console.log('missing', icon); missing++; continue; } icons[name] = body;
    for (const word of list.split(' ').filter(Boolean)) { if (words[word] && words[word] !== name) console.log('word twice:', word, words[word], name); else words[word] = name; }
}
fs.writeFileSync(path.join(here, 'assets/icons.js'), `/* Made by scripts/icons.cjs. Icons: Phosphor (MIT, see LICENSE-phosphor.txt) and our own in the same style. */\n(root => { const ICONS = ${JSON.stringify(icons)}, WORDS = ${JSON.stringify(words)}; if (typeof module !== 'undefined') module.exports = { ICONS, WORDS }; root.SONG_ICONS = ICONS; root.PICTURE_WORDS = WORDS; })(globalThis);\n`);
fs.copyFileSync(`${source}/LICENSE`, path.join(here, 'assets/LICENSE-phosphor.txt'));
console.log(Object.keys(icons).length, 'icons', Object.keys(words).length, 'words', Math.round(fs.statSync(path.join(here, 'assets/icons.js')).size / 1024) + ' KB', missing ? missing + ' missing' : '');
