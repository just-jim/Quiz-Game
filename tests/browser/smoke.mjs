// Browser checks of the basic flows: making, editing, playing and deleting a set, on a copy of the game with mocked sets only.
// Run: node tests/browser/smoke.mjs   (CHROME=/path/to/chrome to use another browser)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'quiz-smoke-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
let failed = 0;

// A free local port
const freePort = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

// The game's files in the scratch folder, with empty defaults so only the mocked sets exist
function copyGame() {
  for (const f of ['index.html', 'quiz-server.py', 'CHANGELOG.md']) fs.copyFileSync(path.join(ROOT, f), path.join(TMP, f));
  for (const d of ['themes', 'map', 'sounds']) fs.cpSync(path.join(ROOT, d), path.join(TMP, d), { recursive: true });
  fs.mkdirSync(path.join(TMP, 'question-sets'));
  fs.writeFileSync(path.join(TMP, 'question-sets', 'index.js'), 'window.QUIZ_SET_INDEX = [];\n');
  fs.writeFileSync(path.join(TMP, 'question-sets', 'settings.js'), 'window.QUIZ_SETTINGS = {"theme": "cozy-green"};\n');
  fs.mkdirSync(path.join(TMP, 'saved-questions'));
  fs.writeFileSync(path.join(TMP, 'saved-questions', 'questions.js'), 'window.QUIZ_SAVED = [];\n');
  fs.writeFileSync(path.join(TMP, 'saved-questions', 'extracted.js'), 'window.QUIZ_EXTRACTED = [];\n');
  fs.mkdirSync(path.join(TMP, 'default-data'));
  fs.writeFileSync(path.join(TMP, 'default-data', 'save.js'), 'window.QUIZ_SAVE = {"version": 1, "players": [], "teams": [], "games": []};\n');
}

// A mocked set: three plain categories of five questions
const mockSet = (name) => ({ name, categories: ['Alpha', 'Beta', 'Gamma'].map((c) => ({ name: c, qs: [0, 1, 2, 3, 4].map((r) => ({ q: `${c} question ${r}?`, a: `${c} answer ${r}` })) })) });

// The page in a headless browser, driven over its debugging connection
async function openBrowser(url) {
  const port = await freePort();
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(TMP, 'chrome')}`, '--no-first-run', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  procs.push(chrome);
  let tabs;
  for (let i = 0; i < 50 && !tabs; i++) { await sleep(200); tabs = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).catch(() => null); }
  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const waiting = {}, errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting[m.id]) { waiting[m.id](m); delete waiting[m.id]; }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; waiting[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result.result.value;
  };
  await send('Page.navigate', { url });
  // Waits for a condition in the page
  const until = async (expr, what, ms = 10000) => {
    for (let t = 0; t < ms; t += 100) { if (await ev(expr).catch(() => false)) return; await sleep(100); }
    throw new Error(`Timed out waiting for ${what}`);
  };
  return { ev, until, errors };
}

async function check(name, fn) {
  try { await fn(); console.log(`ok   ${name}`); } catch (err) { failed += 1; console.log(`FAIL ${name}\n     ${err.message.split('\n')[0]}`); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

try {
  copyGame();
  const port = await freePort();
  const helper = spawn('python3', ['quiz-server.py', '--port', String(port), '--no-browser'], { cwd: TMP, env: { PATH: '/usr/bin:/bin', HOME: TMP }, stdio: 'ignore' });
  procs.push(helper);
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { await sleep(200); if (await fetch(`${base}/api/status`, { headers: { 'X-Quiz': '1' } }).then((r) => r.ok).catch(() => false)) break; }
  const api = (method, p, body) => fetch(`${base}/api/${p}`, { method, headers: { 'Content-Type': 'application/json', 'X-Quiz': '1' }, body: body && JSON.stringify(body) }).then((r) => r.json());
  const setIds = async () => (await api('GET', 'sets')).sets.filter((s) => !s.draft).map((s) => s.id);
  const page = await openBrowser(`${base}/`);
  const { ev, until } = page;
  await until(`typeof handlers === 'object' && !!document.querySelector('.setup')`, 'the main menu');

  let sid = null;
  await check('a set is made and saved', async () => {
    await ev(`importSet(${JSON.stringify(JSON.stringify(mockSet('Smoke Set')))}); 1`);
    await until(`!!ED && ED.step === 'save'`, 'the editor');
    await ev(`handlers['ed-save'](); 1`);
    for (let i = 0; i < 50 && !sid; i++) { await sleep(200); sid = (await setIds())[0] || null; }
    expect(sid, 'the set was not saved');
    const set = await api('GET', `sets/${sid}`);
    expect(set.name === 'Smoke Set' && set.categories.length === 3, 'the saved set is not the one made');
  });

  await check('a question of the set is edited and saved', async () => {
    await until(`!ED || !ED.busy`, 'the save to finish');
    await ev(`(async () => { ED = null; qaModal = 0; await handlers['set-edit']({ dataset: { id: ${JSON.stringify(sid)} } }); })()`);
    await until(`!!ED && ED.editId === ${JSON.stringify(sid)} && ED.cats.length === 3`, 'the set in the editor');
    await ev(`ED.step = 'questions'; ED.tab = 0; render(); handlers['ed-edit']({ dataset: { c: '0', r: '0' } }); 1`);
    await until(`!!document.querySelector('.ed-panel [data-panel="q"]')`, 'the edit window');
    await ev(`document.querySelector('.ed-panel [data-panel="q"]').value = 'An edited question?'; handlers['ed-apply'](); 1`);
    expect(await ev(`!ED.panel && ED.cats[0].qs[0].q === 'An edited question?'`), 'the edit was not kept');
    await ev(`handlers['ed-save'](); 1`);
    let q = null;
    for (let i = 0; i < 50 && q !== 'An edited question?'; i++) { await sleep(200); q = (await api('GET', `sets/${sid}`)).categories[0].qs[0].q; }
    expect(q === 'An edited question?', `the saved question is "${q}"`);
  });

  await check('a game is played: a question is scored and the board marks it', async () => {
    await until(`!ED || !ED.busy`, 'the save to finish');
    await ev(`ED = null; qaModal = 0; SETS = null; render(); handlers['sets-open'](); 1`);
    await until(`!!document.querySelector('.set-use')`, 'the set in the list');
    await ev(`(() => { const b = document.querySelector('[data-act="ed-play"][data-id=${JSON.stringify(sid)}]'); if (b) b.click(); })()`);
    await until(`!!ACTIVE && ACTIVE.id === ${JSON.stringify(sid)}`, 'the set to be in use');
    await ev(`SETS = null; qaModal = 0; render(); if (!allPlaced() && handlers.shuffle) handlers.shuffle(); 1`);
    await until(`!!document.querySelector('[data-act="start"]') && !document.querySelector('[data-act="start"]').disabled`, 'Start game');
    await ev(`document.querySelector('[data-act="start"]').click(); 1`);
    await until(`S.phase === 'board' && !!document.querySelector('.cell[data-act="open"]')`, 'the board');
    const cell = await ev(`document.querySelector('.cell[data-act="open"]').dataset.id`);
    await ev(`document.querySelector('.cell[data-act="open"][data-id="${cell}"]').click(); 1`);
    // The question's primary button leads on until the scoring
    for (let i = 0; i < 8 && !(await ev(`!!document.querySelector('#overlay [data-act="mark"][data-i="0"][data-r="right"]')`)); i++) {
      // A power-up square celebrates on the board first
      await ev(`(() => { const b = document.querySelector('[data-act="show-q"]') || [...document.querySelectorAll('#overlay .btn.primary')].pop(); if (b) b.click(); })()`);
      await sleep(300);
    }
    const where = await ev(`JSON.stringify({ step: S.current && S.current.step, buttons: [...document.querySelectorAll('#overlay button')].map((x) => x.dataset.act) })`);
    expect(await ev(`!!document.querySelector('#overlay [data-act="mark"][data-i="0"][data-r="right"]')`), `no scoring: ${where}`);
    await ev(`document.querySelector('#overlay [data-act="mark"][data-i="0"][data-r="right"]').click(); 1`);
    await ev(`document.querySelector('#overlay [data-act="done"]').click(); 1`);
    await until(`!S.current || S.current.step === 'reveal' || document.querySelector('#overlay').classList.contains('hidden')`, 'the question to close');
    expect(await ev(`S.teams[0].score`) === 200 || (await ev(`S.teams[0].score`)) > 0, 'the team got no points');
    expect(await ev(`!!document.querySelector('.cell.done')`), 'the board did not mark the question');
    await ev(`handlers['exit-game'](); 1`);
    expect(await ev(`S.phase`) === 'setup', 'the game did not end');
  });

  await check('a set is deleted', async () => {
    await ev(`S.paused = false; render(); handlers['sets-open'](); 1`);
    await until(`!!document.querySelector('[data-act="set-delete"][data-id=${JSON.stringify(sid)}]')`, 'the delete button');
    await ev(`document.querySelector('[data-act="set-delete"][data-id=${JSON.stringify(sid)}]').click(); 1`);
    await until(`!!document.querySelector('[data-act="set-delete-yes"]')`, 'the delete confirmation');
    await ev(`document.querySelector('[data-act="set-delete-yes"]').click(); 1`);
    let ids = [sid];
    for (let i = 0; i < 50 && ids.includes(sid); i++) { await sleep(200); ids = await setIds(); }
    expect(!ids.includes(sid), 'the set is still listed');
  });

  await check('no page errors', async () => { expect(!page.errors.length, page.errors[0] || ''); });
} catch (err) {
  failed += 1;
  console.log(`FAIL setup\n     ${err.message}`);
} finally {
  procs.forEach((p) => p.kill());
  await sleep(300);
  fs.rmSync(TMP, { recursive: true, force: true });
}
console.log(failed ? `\n${failed} failed` : '\nAll passed');
process.exit(failed ? 1 : 0);
