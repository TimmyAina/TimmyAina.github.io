// Standalone headless Chrome layout measurer via raw CDP (Node 22+, no deps)
// usage: node cdp_measure.mjs <url> <width> <height>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [, , url, w = '1440', h = '900'] = process.argv;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = 9600 + Math.floor(Math.random() * 200);
const profile = path.join(os.tmpdir(), 'chrome-cdp-' + port);
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--disable-gpu', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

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
  throw new Error('no chrome');
}
const page = await waitForPage();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
await new Promise(r => (ws.onopen = r));
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, m => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const evalJS = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.value;

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: +w < 600 });
await send('Page.navigate', { url });
await sleep(900);
for (let i = 0; i < 60; i++) {
  const cls = await evalJS("document.querySelector('#intro') ? document.querySelector('#intro').className : 'no'");
  if (String(cls).includes('done') || cls === 'no') break;
  await sleep(250);
}
await sleep(700);
await evalJS("document.querySelectorAll('.reveal').forEach(e => e.classList.add('in'))");
await sleep(300);

const expr = `JSON.stringify((() => {
  const b = s => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y + window.scrollY), Math.round(r.width), Math.round(r.height)]; };
  const o = {};
  ['#about','#about .sec-head','.about-grid','.principles','#flagships','#flagships .sec-head','.flagship','.arch-tabs','.deploy-grid','.deploy-grid .card','#matrix','.matrix-grid','.matrix-grid .card','#contact','.cta-title','.cta-row','.chip','.footer','.footer-inner'].forEach(s => o[s] = b(s));
  o.cards = document.querySelectorAll('.deploy-grid .card').length + ' / ' + document.querySelectorAll('.matrix-grid .card').length;
  const clipped = [];
  document.querySelectorAll('.card,.flagship,.sec-head,.cta-title,.chip,.principle,.monitor-list a,.sec-title,.about-quote,.pc-status,.portrait-foot,.hero-metrics,.hero-copy,.monitor').forEach(el => { if (el.scrollHeight > el.clientHeight + 2) clipped.push([String(el.className).slice(0, 26), el.scrollHeight, el.clientHeight]); });
  o.clipped = clipped;
  const overflow = [];
  document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > innerWidth + 2 || r.left < -2)) { const cs = getComputedStyle(el); if (cs.position !== 'fixed') overflow.push([String(el.className).toString().slice(0, 30) || el.tagName, Math.round(r.left), Math.round(r.right)]); } });
  o.overflow = overflow.slice(0, 15);
  o.docH = document.documentElement.scrollHeight; o.docW = document.documentElement.scrollWidth; o.vw = innerWidth;
  return o;
})())`;
const raw = await evalJS(expr);
console.log(JSON.stringify(JSON.parse(raw), null, 1));
ws.close(); proc.kill(); process.exit(0);
