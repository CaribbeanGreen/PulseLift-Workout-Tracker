// Builds the folder that goes online: only the app itself, nothing personal or internal.
//   node tools/build-site.mjs [output folder, default _site]
// Run by .github/workflows/pages.yml. To try the online version on this PC:
//   python -m http.server 8790 --bind 127.0.0.1 --directory _site   ->   http://pulselift.localhost:8790
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(process.argv[2] || join(ROOT, '_site'));
const MARKER = '.pulselift-site'; // proves an existing folder was made by this script before it is emptied

const INCLUDE = ['index.html', 'style.css', 'manifest.json', 'icon.svg', 'sw.js', 'js', 'vendor', 'prototype'];
const EXCLUDE = ['js/data/local-history.js', 'prototype/models/zzz'];
const STRIP = ['index.html', 'sw.js']; // lines marked "local-only" are removed from these

const slash = (p) => p.replaceAll('\\', '/');
if (existsSync(OUT)) {
  if (readdirSync(OUT).length && !existsSync(join(OUT, MARKER))) throw new Error(`${OUT} is not empty and was not made by this script`);
  rmSync(OUT, { recursive: true });
}
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, MARKER), '');

for (const item of INCLUDE) {
  cpSync(join(ROOT, item), join(OUT, item), {
    recursive: true,
    filter: (src) => !EXCLUDE.includes(slash(relative(ROOT, src)))
  });
}
for (const file of STRIP) {
  const lines = readFileSync(join(OUT, file), 'utf8').split('\n');
  writeFileSync(join(OUT, file), lines.filter((l) => !l.includes('local-only')).join('\n'));
}

// Last check: stop the deploy if anything that must stay off the internet got in.
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p); else files.push(slash(relative(OUT, p)));
  }
})(OUT);
const banned = files.filter((f) => /zzz|\.pmx$|backup.*\.json$|\.py$|HANDOFF|local-history/i.test(f));
for (const f of files.filter((f) => /\.(js|html)$/.test(f) && !f.startsWith('vendor/'))) {
  if (/getInitialTwoDaysHistory\(\) \{|local-history\.js/.test(readFileSync(join(OUT, f), 'utf8'))) banned.push(f + ' (personal history)');
}
if (banned.length) throw new Error('Must not go online: ' + banned.join(', '));
const mb = files.reduce((n, f) => n + statSync(join(OUT, f)).size, 0) / 1048576;
console.log(`${files.length} files, ${mb.toFixed(1)} MB -> ${OUT}`);
