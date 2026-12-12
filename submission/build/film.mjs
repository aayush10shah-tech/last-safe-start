// Records the demo: real app footage timed to work/timeline.json, with title cards drawn in the page.
// Needs `npm run preview` (port 4181). Frames come from Chrome's screencast: writes work/frames/*.jpg,
// work/frames.txt (ffmpeg concat list, starting at the first scene) and ../screenshots/*.png.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
const base = process.env.BASE ?? 'http://localhost:4181/';
const tl = JSON.parse(readFileSync('work/timeline.json', 'utf8'));
const S = Object.fromEntries(tl.scenes.map((s) => [s.scene, s]));
const W = 1600, H = 900;
rmSync('work/frames', { recursive: true, force: true }); mkdirSync('work/frames', { recursive: true }); mkdirSync('../screenshots', { recursive: true });

const b = await chromium.launch({ channel: 'chrome' });
const c = await b.newContext({ viewport: { width: W, height: H }, colorScheme: 'light' });
const p = await c.newPage();
const cdp = await c.newCDPSession(p);
const frames = []; // [wall-clock seconds, file]
cdp.on('Page.screencastFrame', (f) => {
  const file = `frames/${String(frames.length).padStart(5, '0')}.jpg`;
  writeFileSync(`work/${file}`, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp, file]);
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await p.goto(base); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(600);
await p.addStyleTag({ content: `
  .hl { outline: 5px solid #d10000 !important; outline-offset: 3px; }
  #card { position: fixed; inset: 0; z-index: 9; background: #ffd200; color: #111; font-family: 'Barlow Condensed', sans-serif; display: flex; flex-direction: column; }
  #card .top { background: #111; color: #ffd200; font-weight: 800; font-size: 34px; letter-spacing: .04em; padding: 18px 64px; text-transform: uppercase; }
  #card .body { flex: 1; padding: 56px 64px; display: flex; flex-direction: column; justify-content: center; gap: 26px; }
  #card h1 { margin: 0; font-size: 150px; line-height: .9; font-weight: 800; text-transform: uppercase; }
  #card .sub { font-size: 54px; font-weight: 600; }
  #card .row { display: flex; gap: 28px; align-items: baseline; font-size: 54px; font-weight: 600; border-bottom: 3px solid #111; padding-bottom: 14px; opacity: 0; transition: opacity .4s; }
  #card .row.on { opacity: 1; }
  #card .row b { font-weight: 800; min-width: 60px; }
  #card .small { font-family: 'Atkinson Hyperlegible', sans-serif; font-size: 30px; }
  #card .foot { font-family: 'Atkinson Hyperlegible', sans-serif; font-size: 26px; padding: 0 64px 36px; }` });

const card = (top, html, foot = '') => p.evaluate(([t, h, f]) => {
  document.getElementById('card')?.remove();
  const d = document.createElement('div'); d.id = 'card';
  d.innerHTML = `<div class="top">${t}</div><div class="body">${h}</div><div class="foot">${f}</div>`; document.body.append(d);
}, [top, html, foot]);
const noCard = () => p.evaluate(() => document.getElementById('card')?.remove());
const reveal = (i) => p.evaluate((k) => document.querySelectorAll('#card .row')[k]?.classList.add('on'), i);
const hl = (sel) => p.evaluate((q) => { document.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl')); if (q) document.querySelectorAll(q).forEach((e) => e.classList.add('hl')); }, sel);
const rows = (items) => items.map(([n, t]) => `<div class="row"><b>${n}</b><span>${t}</span></div>`).join('');
const shot = (name) => p.screenshot({ path: `../screenshots/${name}.png` });

let t0 = 0;
const at = async (t) => { const w = t0 + t * 1000 - performance.now(); if (w > 0) await p.waitForTimeout(w); };
const line = (scene, i) => S[scene].lines[i].start;

await card('BUILD 4 ALL · December 2026', `<h1>Last Safe Start</h1><div class="sub">When do I actually have to start?</div>`, 'Aayush Shah');
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H });
await p.waitForTimeout(400);
t0 = performance.now(); const wall0 = Date.now() / 1000;

// problem
await at(S.problem.start);
await card('The problem', rows([['1', 'Planners show when work is due.'], ['2', 'A due date doesn’t say when to start.'], ['3', 'That depends on everything else due that week.']]));
for (let i = 0; i < 3; i++) { await at(line('problem', i)); await reveal(i); }

// board
await at(S.board.start); await noCard();
await at(line('board', 0)); await hl('.task:not(.head)');
await at(line('board', 1)); await hl('.week');
await at(line('board', 2)); await hl('td.when'); await shot('01-board');
await at(line('board', 3)); await hl('tbody tr:nth-child(1), tbody tr:nth-child(2)');
await at(line('board', 3) + 2.6); await hl('tbody tr:last-child');

// tonight
await at(S.tonight.start); await hl('ol.tonight');
await at(S.tonight.start + 3); await hl('.days'); await shot('02-tonight-and-days');

// surprise
await at(S.surprise.start); await hl(null);
await p.click('text=+ Add assignment');
const row = p.locator('.task:not(.head)').last();
await row.locator('input').nth(0).pressSequentially('Bio test review', { delay: 55 });
const d2 = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 2); return d.toLocaleDateString('en-CA'); });
await row.locator('input').nth(1).fill(d2);
await row.locator('input').nth(2).press('Control+a');
await row.locator('input').nth(2).pressSequentially('1.5', { delay: 120 });
await row.locator('input').nth(2).blur();
await at(line('surprise', 1)); await hl('.alert'); await shot('03-no-plan-fits');

// fix
await at(S.fix.start);
const sun = p.locator('.week label', { hasText: 'Sun' }).locator('input');
await hl('.week label:last-child input'); await sun.press('Control+a'); await sun.pressSequentially('4.5', { delay: 110 }); await sun.blur();
await at(line('fix', 1)); await hl('.spare-line'); await shot('04-zero-spare');

// skip
await at(S.skip.start); await hl('label.check');
await at(S.skip.start + 1.6); await p.click('label.check'); await p.waitForTimeout(300); await hl('.alert'); await shot('05-skip-today');

// how
await at(S.how.start);
await card('How it works', rows([
  ['1', 'Each day, free time goes to the work due soonest: <i>earliest deadline first</i>.'],
  ['2', 'One person, work splits across days: on time whenever any plan can be. Fails → no plan exists.'],
  ['3', 'Last safe start = try later and later start days, keep the last that still works.'],
  ['4', 'React · TypeScript · Vitest tests · no server, list stays in your browser'],
]));
for (let i = 0; i < 4; i++) { await at(line('how', i)); await reveal(i); }

// impact
await at(S.impact.start);
await card('Who it’s for', rows([['→', 'Any student juggling several deadlines.'], ['✓', 'Free · no account · nothing uploaded.'], ['!', 'Only as good as your hour estimates: add a buffer.']]),
  'aayush10shah-tech.github.io/last-safe-start &nbsp;·&nbsp; Made by Aayush Shah with the assistance of Claude Code');
for (let i = 0; i < 3; i++) { await at(line('impact', i)); await reveal(i); }
await at(tl.duration + 0.6);
await cdp.send('Page.stopScreencast');
// Concat list: each frame lasts until the next one; frames before the first scene are dropped.
const end = wall0 + tl.duration + 0.6;
const keep = frames.filter((f, i) => i === frames.length - 1 || frames[i + 1][0] > wall0);
let list = '';
keep.forEach(([t, file], i) => { const a = Math.max(t, wall0), z = i + 1 < keep.length ? keep[i + 1][0] : end; if (z > a) list += `file '${file}'\nduration ${(z - a).toFixed(4)}\n`; });
list += `file '${keep[keep.length - 1][1]}'\n`;
writeFileSync('work/frames.txt', list);
console.log('frames', frames.length, 'kept', keep.length);
await c.close();

// Phone screenshot for the gallery.
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mp = await m.newPage(); await mp.goto(base); await mp.waitForTimeout(700); await mp.screenshot({ path: '../screenshots/06-phone.png' });
await b.close();
