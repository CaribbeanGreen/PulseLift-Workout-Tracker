// Capture a still poster of the Human for each form guide (rebuild step 6b) into prototype/posters/.
// Run the local server first (python server.py 8766), then: node tools/capture-posters.mjs prototype/posters <temp chrome profile dir> [http://localhost:8766/]
// Add new guide ids to IDS. Needs Chrome at the path below and internet (Three.js loads from a CDN).
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';

const [, , OUT, PROFILE, BASE = 'http://localhost:8766/'] = process.argv;
const IDS = process.env.ONLY_POSES ? [] : ['db-bench-press', 'db-overhead-press', 'db-lateral-raise', 'db-bent-over-row', 'db-biceps-curl',
  'db-squat', 'db-romanian-deadlift', 'db-reverse-lunge'];
const SCRUB = 600; // 0..1000 through the rep: about the bottom/hardest point, where the heat glow shows
const PORT = 9334;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1100,760', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  '--no-first-run', '--no-default-browser-check', 'about:blank'
], { stdio: 'ignore' });

let target;
for (let i = 0; i < 40 && !target; i++) {
  await sleep(250);
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
}
if (!target) { chrome.kill(); throw new Error('no devtools target'); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let seq = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;

await send('Page.enable'); await send('Runtime.enable');
const sizes = {};
for (const id of IDS) {
  await send('Page.navigate', { url: `${BASE}prototype/index.html?exercise=${id}&embed=1&character=human` });
  let ready = false;
  for (let i = 0; i < 120 && !ready; i++) { await sleep(500); ready = await evalJs(`!!document.querySelector('#loader.hidden') && !!document.querySelector('#stage canvas')`).catch(() => false); }
  if (!ready) { console.log(id, 'did not load'); continue; }
  await evalJs(`(async () => {
    const live = document.getElementById('liveToggle'); if (live && live.checked) live.click();
    const play = document.getElementById('playBtn'); if (play.getAttribute('aria-label') === 'Pause') play.click();
    const s = document.getElementById('scrub'); s.value = '${SCRUB}'; s.dispatchEvent(new Event('input', { bubbles: true }));
    const st = document.createElement('style');
    st.textContent = '.stage-top,.stage-bottom,#labels,#toast,#mistakeBanner,.loader{display:none!important}';
    document.head.appendChild(st);
    await new Promise((r) => setTimeout(r, 1500));
  })()`);
  const rect = await evalJs(`(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
  const shot = await send('Page.captureScreenshot', { format: 'webp', quality: 80, clip: { ...rect, scale: 600 / rect.width } });
  const file = path.join(OUT, `${id}.webp`);
  writeFileSync(file, Buffer.from(shot.data, 'base64'));
  sizes[id] = `${Math.round(rect.width)}x${Math.round(rect.height)} -> ${Math.round(Buffer.from(shot.data, 'base64').length / 1024)} KB`;
}
// Retargeted old poses (rebuild step 6c) -> prototype/posters/pose-<pose id>.webp
const SKIP = new Set(['anatomical-mannequin']);
await send('Emulation.setDeviceMetricsOverride', { width: 600, height: 464, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${BASE}prototype/retarget.html?pose=goblet-squats&poster=1` });
await sleep(2500);
const poseIds = (await evalJs(`window.__retarget.ids`)).filter((id) => !SKIP.has(id) && (!process.env.POSES || process.env.POSES.split(',').includes(id)));
for (const id of poseIds) {
  await send('Page.navigate', { url: `${BASE}prototype/retarget.html?pose=${id}&poster=1` });
  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) { await sleep(300); ready = await evalJs(`document.body.dataset.ready === '1'`).catch(() => false); }
  if (!ready) { console.log(id, 'did not load'); continue; }
  const shot = await send('Page.captureScreenshot', { format: 'webp', quality: 80 });
  writeFileSync(path.join(OUT, `pose-${id}.webp`), Buffer.from(shot.data, 'base64'));
  sizes['pose-' + id] = `${Math.round(Buffer.from(shot.data, 'base64').length / 1024)} KB`;
}
console.log(sizes);
// List of posters for sw.js to precache (offline cards)
writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(readdirSync(OUT).filter((f) => f.endsWith('.webp')).sort(), null, 0) + '\n');
ws.close(); chrome.kill();
