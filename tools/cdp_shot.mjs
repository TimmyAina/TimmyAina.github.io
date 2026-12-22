// Standalone headless Chrome screenshotter via raw CDP (Node 22+; no deps)
// usage: node cdp_shot.mjs <url> <width> <height> <out.png> [fullPage 0|1]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , url, w = '1440', h = '900', out, full = '0'] = process.argv;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9400 + Math.floor(Math.random() * 200);
const profile = path.join(os.tmpdir(), 'chrome-cdp-' + port);
const args = [
  '--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--no-default-browser-check',
  '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${profile}`, 'about:blank'
];
const proc = spawn(CHROME, args, { stdio: 'ignore' });

async function waitForPage() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find(t => t.type === 'page');
      if (page) return page;
    } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('chrome did not start');
}

const page = await waitForPage();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let msgId = 0;
const pending = new Map();
const errors = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.text || 'exception');
  else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
};
await new Promise(r => (ws.onopen = r));
function send(method, params = {}) {
  return new Promise((res, rej) => {
    const id = ++msgId;
    pending.set(id, m => (m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const evalJS = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: +w < 600 });
await send('Page.navigate', { url });
await sleep(900);

// wait for intro to finish
for (let i = 0; i < 60; i++) {
  const cls = await evalJS("document.querySelector('#intro') ? document.querySelector('#intro').className : 'no-intro'");
  if (String(cls).includes('done') || String(cls) === 'no-intro') break;
  await sleep(250);
}
await sleep(900);
await evalJS("document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')); window.scrollTo(0, 0);");
await sleep(500);

const docH = await evalJS('document.documentElement.scrollHeight');
const docW = await evalJS('document.documentElement.scrollWidth');
const title = await evalJS('document.title');
console.log(JSON.stringify({ title, docW, docH, errors }));

let shot;
if (full === '1') {
  shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: +w, height: docH, scale: 1 } });
} else {
  shot = await send('Page.captureScreenshot', { format: 'png' });
}
fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
console.log('saved', out, fs.statSync(out).size);
ws.close();
proc.kill();
process.exit(0);
