// Lists every file of Eng Songs for offline use: node scripts/build.cjs (after any change, before publishing).
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), root = path.resolve(__dirname, '../songs');
const walk = dir => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
const files = ['index.html', 'manifest.webmanifest', ...walk('assets').filter(f => !/\.(txt|svg)$/.test(f))].sort(), hash = crypto.createHash('sha256');
for (const file of [...files, 'sw.js']) hash.update(file).update(fs.readFileSync(path.join(root, file)));
fs.writeFileSync(path.join(root, 'release.js'), `self.ENG_RELEASE=${JSON.stringify({ version: hash.digest('hex').slice(0, 16), files })};\n`); console.log(files.length + ' offline files');
