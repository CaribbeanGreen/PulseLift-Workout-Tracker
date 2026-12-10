// Render retarget.html contact sheets (start, middle, end of each movement) to PNG, to check new movements by eye.
// Server on port 8765 first. usage: node tools/render-sheets.mjs <temp chrome profile dir> <out prefix> <three|side|front> id1,id2,... [more groups]
// About 4 ids per group fit one sheet. The server sometimes drops a request: rerun a group that reports NO SHEET.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const [, , PROFILE, OUT, VIEW, ...GROUPS] = process.argv;
const PORT = 9351;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1300,1000', '--enable-unsafe-swiftshader', '--no-first-run', 'about:blank'
], { stdio: 'ignore' });
let target;
for (let i = 0; i < 40 && !target; i++) {
  await sleep(250);
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; const txt = (d.exception?.description || d.text || '').slice(0, 200); if (!/sheet done/.test(txt)) errors.push(txt); }
};
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await send('Network.setBypassServiceWorker', { bypass: true });
await send('Network.setCacheDisabled', { cacheDisabled: true });
let n = 0;
for (const g of GROUPS) {
  const url = `http://127.0.0.1:8765/prototype/retarget.html?sheet=1&phases=1&plates=0&ids=${g}${VIEW && VIEW !== 'three' ? '&view=' + VIEW : ''}`;
  await send('Page.navigate', { url });
  let data = null;
  for (let i = 0; i < 80 && !data; i++) { await sleep(500); data = await js(`(() => { const c = [...document.querySelectorAll('canvas')].pop(); return c && c.width > 1000 && c.style.width === '100%' ? c.toDataURL('image/png') : null; })()`); }
  const file = `${OUT}-${VIEW}-${++n}.png`;
  if (data) { writeFileSync(file, Buffer.from(data.split(',')[1], 'base64')); console.log('saved', file); } else console.log('NO SHEET for', g);
}
console.log('errors:', JSON.stringify(errors.slice(0, 6)));
ws.close(); chrome.kill(); process.exit(0);
