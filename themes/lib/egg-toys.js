// The easter egg page's ecosystem: hidden games behind creatures in the scene, and toys to play with.
// Each theme's page gets 5 of the games and 10 of the toys, always the same ones for that theme. Finishing its 5 games wins its artifact.
// window.QUIZ_EGG_GAMES: { id: { icon, name, how } } · window.QUIZ_EGG_PICK(themeId) → { games: [5 ids], toys: [10 ids] }
// window.QUIZ_EGG_TOYS(page, kit): kit = { theme, colors, symbols, drop, words, lures, artifact: { icon, name }, ground: [back, front], props, tone, bell,
//   has(id), unlock(id) → true when new, strings: [elements] }; secrets are game:<theme>:<game> and artifact:<theme>
(() => {
  const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637, 3136, 3520, 4186];
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rand = (a, b, r = Math.random) => a + r() * (b - a);
  const int = (a, b, r = Math.random) => Math.floor(rand(a, b + 1, r));
  const pick = (list, r = Math.random) => list[Math.floor(r() * list.length)];
  const shuffle = (list, r = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const btn = (html, cls = '') => el('button', `btn eg-b ${cls}`, html);

  // Games: build(body, ctx, win) fills the game's window; win() once it is solved
  const GAMES = {};
  const game = (id, icon, name, how, build) => { GAMES[id] = { id, icon, name, how, build }; };
  // Toys: build(ctx, box) adds something to play with; box is a corner spot for the toys that need one
  const TOYS = {};
  const toy = (id, needsBox, build) => { TOYS[id] = { id, box: needsBox, build }; };

  // ---- Games ----

  game('bubbles', '🫧', 'Bubble wrap', 'Pop every bubble', (b, c, win) => {
    const g = el('div', 'eg-bubbles'); b.appendChild(g);
    let down = false;
    const fill = () => { g.innerHTML = '<i></i>'.repeat(20); };
    const pop = (x) => { if (!x || x.classList.contains('popped')) return; x.classList.add('popped'); c.beep(rand(900, 1500), 0.06, 'square', 0.05); if (![...g.children].some((y) => !y.classList.contains('popped'))) { win(); setTimeout(() => { if (c.alive()) fill(); }, 1500); } };
    fill();
    g.addEventListener('pointerdown', (e) => { down = true; if (g.hasPointerCapture && g.hasPointerCapture(e.pointerId)) g.releasePointerCapture(e.pointerId); pop(e.target.closest('i')); });
    g.addEventListener('pointerover', (e) => { if (down) pop(e.target.closest('i')); });
    addEventListener('pointerup', () => { down = false; });
  });

  game('memory', '🧠', 'Memory', 'Find all six pairs', (b, c, win) => {
    const g = el('div', 'eg-memory'); b.appendChild(g);
    let open = [], lock = false;
    const deal = () => { open = []; lock = false; g.innerHTML = shuffle([...c.symbols.slice(0, 6), ...c.symbols.slice(0, 6)]).map((s) => `<button class="eg-mcard" data-s="${s}"><span class="b">?</span><span class="f">${s}</span></button>`).join(''); };
    g.addEventListener('click', (e) => {
      const x = e.target.closest('.eg-mcard'); if (!x || lock || x.classList.contains('up')) return;
      x.classList.add('up'); open.push(x); c.beep(660, 0.08);
      if (open.length < 2) return;
      const [p, q] = open;
      if (p.dataset.s === q.dataset.s) { p.classList.add('match'); q.classList.add('match'); open = []; c.ding(1175); if (g.querySelectorAll('.match').length === 12) { win(); setTimeout(() => { if (c.alive()) deal(); }, 2000); } }
      else { lock = true; setTimeout(() => { p.classList.remove('up'); q.classList.remove('up'); open = []; lock = false; }, 750); }
    });
    deal();
  });

  game('echo', '🎶', 'Echo', 'Repeat five lights in a row', (b, c, win) => {
    const tones = [392, 523, 659, 784];
    const pads = el('div', 'eg-echo', tones.map((_, i) => `<button style="--c:${c.colors[i % c.colors.length]}" data-i="${i}"></button>`).join(''));
    const info = el('p', 'eg-note', 'Press ▶ and repeat the lights.'), go = btn('▶ Start');
    b.append(pads, info, go);
    let seq = [], at = 0, listen = false;
    const flash = (i, t = 0) => setTimeout(() => { if (!c.alive()) return; const p = pads.children[i]; p.classList.add('lit'); c.ding(tones[i], 0.35); setTimeout(() => p.classList.remove('lit'), 320); }, t);
    const show = () => { listen = false; info.textContent = `Watch… (${seq.length} of 5)`; seq.forEach((i, k) => flash(i, 500 + k * 520)); setTimeout(() => { listen = true; at = 0; info.textContent = 'Your turn'; }, 500 + seq.length * 520); };
    go.addEventListener('click', () => { seq = [int(0, 3)]; go.textContent = '↻ Again'; show(); });
    pads.addEventListener('click', (e) => {
      const x = e.target.closest('button'); if (!x) return;
      const i = +x.dataset.i; flash(i);
      if (!listen) return;
      if (i !== seq[at]) { listen = false; info.textContent = 'Oops! Press ↻ to try again.'; c.buzz(); return; }
      at += 1; if (at < seq.length) return;
      if (seq.length >= 5) { listen = false; info.textContent = 'Perfect echo!'; win(); return; }
      seq.push(int(0, 3)); listen = false; setTimeout(show, 400);
    });
  });

  game('catch', '🧺', 'Catch', 'Catch 12 falling things in 30 seconds', (b, c, win) => {
    const go = btn('▶ Play');
    b.append(el('p', 'eg-note', `Move the basket and catch 12 ${c.drop}.`), go);
    go.addEventListener('click', () => {
      const f = el('div', 'eg-catch', '<div class="eg-hud"><b>0</b> / 12 · <span>30</span>s</div><div class="eg-basket">🧺</div><button class="btn eg-quit">✕</button>');
      c.page.appendChild(f);
      const basket = f.querySelector('.eg-basket'), score = f.querySelector('.eg-hud b'), left = f.querySelector('.eg-hud span');
      let bx = innerWidth / 2, got = 0, last = 0, items = [], run = true; const end = Date.now() + 30000;
      const move = (e) => { bx = e.clientX; };
      f.addEventListener('pointermove', move); f.addEventListener('pointerdown', move);
      f.querySelector('.eg-quit').addEventListener('click', () => { run = false; f.remove(); });
      const stop = (ok) => { run = false; f.insertAdjacentHTML('beforeend', `<div class="eg-over"><b>${ok ? 'You did it!' : 'Time!'}</b><span>${got} caught</span></div>`); if (ok) win(); setTimeout(() => f.remove(), 1600); };
      const loop = (now) => {
        if (!run || !f.isConnected) return;
        if (now - last > 600) { last = now; const it = el('i', 'eg-drop', c.drop); const x = rand(40, innerWidth - 40); it.style.left = `${x}px`; f.appendChild(it); items.push({ it, x, y: -40, v: rand(3, 6) }); }
        basket.style.left = `${bx}px`;
        const by = innerHeight - 70;
        items = items.filter((o) => { o.y += o.v; o.it.style.transform = `translate(-50%, ${o.y}px)`; if (o.y > by - 30 && o.y < by + 10 && Math.abs(o.x - bx) < 55) { o.it.remove(); got += 1; score.textContent = got; c.beep(880 + got * 40, 0.12); return false; } if (o.y > innerHeight) { o.it.remove(); return false; } return true; });
        const t = Math.max(0, Math.ceil((end - Date.now()) / 1000)); left.textContent = t;
        if (got >= 12) { stop(true); return; }
        if (t <= 0) { stop(false); return; }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    });
  });

  game('chimes', '🎐', 'Wind chimes', 'Ring every hanging string', (b, c, win) => {
    const info = el('p', 'eg-note'); b.append(el('p', 'eg-note', 'Every string on this page rings its own note. Ring them all.'), info);
    const rung = new Set(), n = c.strings.length;
    const show = () => { info.innerHTML = `<b>${rung.size}</b> of ${n} rung`; };
    show();
    c.strings.forEach((s, i) => s.addEventListener('pointerdown', () => { rung.add(i); show(); if (rung.size === n) win(); }));
  });

  game('lightsout', '💡', 'Lights out', 'Switch every light off', (b, c, win) => {
    const g = el('div', 'eg-grid g4'); b.append(el('p', 'eg-note', 'A light flips its neighbours too.'), g);
    const N = 4; let on = [];
    const press = (i, quiet) => { const x = i % N, y = Math.floor(i / N); [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = x + dx, d = y + dy; if (a >= 0 && a < N && d >= 0 && d < N) on[d * N + a] = !on[d * N + a]; }); if (!quiet) c.beep(500 + i * 30, 0.06); };
    const draw = () => { g.innerHTML = on.map((v, i) => `<button class="eg-cell${v ? ' lit' : ''}" data-i="${i}" style="--c:${c.colors[0]}"></button>`).join(''); };
    const deal = () => { on = Array(N * N).fill(false); for (let k = 0; k < 6; k++) press(int(0, N * N - 1), true); if (!on.some(Boolean)) press(5, true); draw(); };
    g.addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; press(+x.dataset.i); draw(); if (!on.some(Boolean)) { win(); setTimeout(() => { if (c.alive()) deal(); }, 1500); } });
    deal();
  });

  game('slide', '🧩', 'Slide puzzle', 'Put the tiles in order', (b, c, win) => {
    const g = el('div', 'eg-grid g3'); b.appendChild(g);
    let t = [];
    const draw = () => { g.innerHTML = t.map((v, i) => v ? `<button class="eg-tile" data-i="${i}">${v}</button>` : '<span class="eg-tile empty"></span>').join(''); };
    const near = (i) => { const z = t.indexOf(0), x = i % 3, y = Math.floor(i / 3), zx = z % 3, zy = Math.floor(z / 3); return Math.abs(x - zx) + Math.abs(y - zy) === 1; };
    const move = (i) => { const z = t.indexOf(0); [t[i], t[z]] = [t[z], t[i]]; };
    const deal = () => { t = [1, 2, 3, 4, 5, 6, 7, 8, 0]; for (let k = 0; k < 60; k++) { const opts = t.map((_, i) => i).filter(near); move(pick(opts)); } if (t.join() === '1,2,3,4,5,6,7,8,0') move(7); draw(); };
    g.addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (!x || !near(+x.dataset.i)) return; move(+x.dataset.i); c.beep(420, 0.05); draw(); if (t.join() === '1,2,3,4,5,6,7,8,0') win(); });
    deal();
  });

  game('whack', '🔨', 'Whack', 'Bop 8 of them in 20 seconds', (b, c, win) => {
    const g = el('div', 'eg-grid g3 eg-holes'), info = el('p', 'eg-note', 'Bop them as they pop up!'), go = btn('▶ Start');
    g.innerHTML = '<button class="eg-hole"></button>'.repeat(9);
    b.append(g, info, go);
    let run = false;
    go.addEventListener('click', () => {
      if (run) return; run = true; let hits = 0; const end = Date.now() + 20000;
      const tick = () => {
        if (!c.alive() || !run) return;
        [...g.children].forEach((h) => { h.textContent = ''; h.classList.remove('up'); });
        const left = Math.ceil((end - Date.now()) / 1000);
        if (left <= 0) { run = false; info.textContent = `Time! ${hits} bopped.`; return; }
        const h = pick([...g.children]); h.textContent = pick(c.symbols); h.classList.add('up');
        info.textContent = `${hits} of 8 · ${left}s`;
        setTimeout(tick, rand(550, 850));
      };
      g.onclick = (e) => { const h = e.target.closest('.eg-hole.up'); if (!h || !run) return; h.classList.remove('up'); h.textContent = '💥'; hits += 1; c.beep(300 + hits * 60, 0.08, 'square', 0.05); info.textContent = `${hits} of 8`; if (hits >= 8) { run = false; info.textContent = 'Bopped them all!'; win(); } };
      tick();
    });
  });

  game('reaction', '⚡', 'Quick draw', 'Click the instant it turns green, three times', (b, c, win) => {
    const pad = btn('▶ Start', 'eg-react'), info = el('p', 'eg-note', 'Wait for green, then click as fast as you can.');
    b.append(pad, info);
    let state = 'idle', t0 = 0, wins = 0, timer = null;
    const arm = () => { state = 'wait'; pad.className = 'btn eg-b eg-react wait'; pad.textContent = 'Wait…'; timer = setTimeout(() => { state = 'go'; t0 = performance.now(); pad.className = 'btn eg-b eg-react go'; pad.textContent = 'NOW!'; }, rand(1200, 3200)); };
    pad.addEventListener('pointerdown', () => {
      if (state === 'idle') { wins = 0; arm(); return; }
      if (state === 'wait') { clearTimeout(timer); state = 'idle'; pad.className = 'btn eg-b eg-react'; pad.textContent = 'Too soon! Again'; c.buzz(); wins = 0; return; }
      if (state === 'go') {
        const ms = Math.round(performance.now() - t0);
        if (ms < 500) { wins += 1; c.ding(880 + wins * 200); info.textContent = `${ms} ms · ${wins} of 3`; } else { wins = 0; info.textContent = `${ms} ms: too slow, from the start`; }
        if (wins >= 3) { state = 'idle'; pad.textContent = '⚡ Lightning!'; pad.className = 'btn eg-b eg-react'; win(); return; }
        arm();
      }
    });
  });

  game('count', '🔢', 'Quick count', 'Count the flash, three in a row', (b, c, win) => {
    const box = el('div', 'eg-field'), opts = el('div', 'eg-opts'), go = btn('▶ Show');
    b.append(box, opts, go);
    let streak = 0;
    go.addEventListener('click', () => {
      const n = int(4, 11), s = pick(c.symbols);
      box.innerHTML = Array.from({ length: n }, () => `<i style="left:${rand(5, 85)}%;top:${rand(5, 80)}%">${s}</i>`).join(''); opts.innerHTML = '';
      setTimeout(() => {
        box.innerHTML = '<span class="eg-q">How many?</span>';
        opts.innerHTML = shuffle([n, n + 1, n - 1, n + 2]).map((v) => `<button class="btn eg-b" data-v="${v}">${v}</button>`).join('');
      }, 1300);
      opts.onclick = (e) => { const x = e.target.closest('[data-v]'); if (!x) return; opts.innerHTML = ''; if (+x.dataset.v === n) { streak += 1; c.ding(1047); box.innerHTML = `<span class="eg-q">Yes! ${streak} of 3</span>`; if (streak >= 3) win(); } else { streak = 0; c.buzz(); box.innerHTML = `<span class="eg-q">It was ${n}</span>`; } };
    });
  });

  game('odd', '🔍', 'Odd one out', 'Spot the different one, five times', (b, c, win) => {
    const g = el('div', 'eg-grid g6'), info = el('p', 'eg-note'); b.append(g, info);
    let round = 0;
    const deal = () => { const [a, d] = shuffle(c.symbols).slice(0, 2), k = int(0, 35); g.innerHTML = Array.from({ length: 36 }, (_, i) => `<button class="eg-sym" data-o="${i === k ? 1 : 0}">${i === k ? d : a}</button>`).join(''); info.textContent = `${round} of 5`; };
    g.addEventListener('click', (e) => { const x = e.target.closest('[data-o]'); if (!x) return; if (x.dataset.o === '1') { round += 1; c.ding(900 + round * 100); if (round >= 5) { info.textContent = 'Sharp eyes!'; win(); round = 0; setTimeout(() => { if (c.alive()) deal(); }, 1500); return; } } else { round = 0; c.buzz(); } deal(); });
    deal();
  });

  game('sequence', '🔟', 'In order', 'Click 1 to 9 in order within 15 seconds', (b, c, win) => {
    const box = el('div', 'eg-field'), go = btn('▶ Start'), info = el('p', 'eg-note'); b.append(box, info, go);
    go.addEventListener('click', () => {
      let next = 1; const end = Date.now() + 15000;
      box.innerHTML = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).map((v, i) => `<button class="eg-num" data-v="${v}" style="left:${(i % 3) * 30 + rand(3, 15)}%;top:${Math.floor(i / 3) * 30 + rand(2, 12)}%">${v}</button>`).join('');
      const t = setInterval(() => { if (!c.alive()) { clearInterval(t); return; } const s = Math.ceil((end - Date.now()) / 1000); info.textContent = `${s}s`; if (s <= 0) { clearInterval(t); box.innerHTML = '<span class="eg-q">Time! Again?</span>'; } }, 200);
      box.onclick = (e) => { const x = e.target.closest('[data-v]'); if (!x) return; if (+x.dataset.v === next) { x.classList.add('done'); c.beep(400 + next * 60, 0.07); next += 1; if (next > 9) { clearInterval(t); box.innerHTML = '<span class="eg-q">Perfect order!</span>'; win(); } } else { c.buzz(); } };
    });
  });

  game('stroop', '🎨', 'Ink colour', 'Pick the colour of the ink, six in a row', (b, c, win) => {
    const C = [['Red', '#ff5a5a'], ['Blue', '#5aa8ff'], ['Green', '#4cd98a'], ['Yellow', '#ffd166']];
    const word = el('div', 'eg-word'), opts = el('div', 'eg-opts', C.map(([n, h], i) => `<button class="btn eg-b" data-i="${i}">${n}</button>`).join('')), info = el('p', 'eg-note', '0 of 6');
    b.append(el('p', 'eg-note', 'Not the word: the colour it is written in.'), word, opts, info);
    let ink = 0, streak = 0;
    const deal = () => { ink = int(0, 3); let w = int(0, 3); if (w === ink) w = (w + 1) % 4; word.textContent = C[w][0]; word.style.color = C[ink][1]; };
    opts.addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; if (+x.dataset.i === ink) { streak += 1; c.beep(700 + streak * 80, 0.08); } else { streak = 0; c.buzz(); } info.textContent = `${streak} of 6`; if (streak >= 6) { win(); streak = 0; } deal(); });
    deal();
  });

  game('math', '➕', 'Quick sums', 'Answer five sums in a row', (b, c, win) => {
    const q = el('div', 'eg-word'), opts = el('div', 'eg-opts'), info = el('p', 'eg-note', '0 of 5'); b.append(q, opts, info);
    let ans = 0, streak = 0;
    const deal = () => { const times = Math.random() < 0.4, x = times ? int(2, 9) : int(5, 49), y = times ? int(2, 9) : int(5, 49); ans = times ? x * y : x + y; q.textContent = `${x} ${times ? '×' : '+'} ${y}`; opts.innerHTML = shuffle([ans, ans + int(1, 3), ans - int(1, 3), ans + 10]).map((v) => `<button class="btn eg-b" data-v="${v}">${v}</button>`).join(''); };
    opts.addEventListener('click', (e) => { const x = e.target.closest('[data-v]'); if (!x) return; if (+x.dataset.v === ans) { streak += 1; c.beep(600 + streak * 100, 0.08); } else { streak = 0; c.buzz(); } info.textContent = `${streak} of 5`; if (streak >= 5) { win(); streak = 0; } deal(); });
    deal();
  });

  game('hanoi', '🗼', 'Towers', 'Move the whole tower to the right peg', (b, c, win) => {
    const g = el('div', 'eg-hanoi'), info = el('p', 'eg-note', 'Click a peg to lift its top disc, then another to drop it. Never a big disc on a small one.');
    b.append(g, info);
    let pegs = [[3, 2, 1], [], []], held = null;
    const draw = () => { g.innerHTML = pegs.map((p, i) => `<button class="eg-peg${held === i ? ' held' : ''}" data-i="${i}">${p.map((d) => `<i style="width:${20 + d * 22}%;background:${c.colors[d % c.colors.length]}"></i>`).join('')}</button>`).join(''); };
    g.addEventListener('click', (e) => {
      const x = e.target.closest('[data-i]'); if (!x) return; const i = +x.dataset.i;
      if (held === null) { if (pegs[i].length) held = i; }
      else { const d = pegs[held][pegs[held].length - 1], top = pegs[i][pegs[i].length - 1]; if (i !== held && (!top || top > d)) { pegs[i].push(pegs[held].pop()); c.beep(300 + d * 120, 0.08); } held = null; }
      draw(); if (pegs[2].length === 3) { win(); setTimeout(() => { if (c.alive()) { pegs = [[3, 2, 1], [], []]; draw(); } }, 1500); }
    });
    draw();
  });

  game('tictac', '⭕', 'Noughts and crosses', 'Beat the page at noughts and crosses', (b, c, win) => {
    const g = el('div', 'eg-grid g3'), info = el('p', 'eg-note', 'You are ✕.'); b.append(g, info);
    let s = [];
    const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const who = () => { for (const [a, d, e] of L) if (s[a] && s[a] === s[d] && s[a] === s[e]) return s[a]; return s.every(Boolean) ? 'draw' : null; };
    const draw = () => { g.innerHTML = s.map((v, i) => `<button class="eg-tile" data-i="${i}">${v === 'x' ? '✕' : v === 'o' ? '◯' : ''}</button>`).join(''); };
    const deal = () => { s = Array(9).fill(''); draw(); };
    const ai = () => {
      const free = s.map((v, i) => v ? -1 : i).filter((i) => i >= 0);
      const finds = (m) => free.find((i) => { s[i] = m; const w = who() === m; s[i] = ''; return w; });
      let i = finds('o'); if (i === undefined && Math.random() < 0.7) i = finds('x'); if (i === undefined) i = pick(free);
      s[i] = 'o';
    };
    g.addEventListener('click', (e) => {
      const x = e.target.closest('[data-i]'); if (!x || s[+x.dataset.i] || who()) return;
      s[+x.dataset.i] = 'x'; c.beep(600, 0.06);
      if (!who()) ai();
      draw();
      const w = who();
      if (w === 'x') { info.textContent = 'You win!'; win(); setTimeout(() => { if (c.alive()) deal(); }, 1500); }
      else if (w) { info.textContent = w === 'draw' ? 'A draw. Again!' : 'The page wins. Again!'; setTimeout(() => { if (c.alive()) { deal(); info.textContent = 'You are ✕.'; } }, 1200); }
    });
    deal();
  });

  game('rps', '✊', 'Rock paper scissors', 'Win three rounds before the page does', (b, c, win) => {
    const H = ['✊', '✋', '✌️'], score = el('div', 'eg-word', '0 : 0'), opts = el('div', 'eg-opts', H.map((h, i) => `<button class="btn eg-b eg-big" data-i="${i}">${h}</button>`).join('')), info = el('p', 'eg-note', 'First to three.');
    b.append(score, opts, info);
    let me = 0, it = 0;
    opts.addEventListener('click', (e) => {
      const x = e.target.closest('[data-i]'); if (!x) return; const a = +x.dataset.i, d = int(0, 2);
      const r = (a - d + 3) % 3; if (r === 1) me += 1; if (r === 2) it += 1;
      info.textContent = `${H[a]} vs ${H[d]}: ${r === 0 ? 'a tie' : r === 1 ? 'you win' : 'the page wins'}`; c.beep(r === 1 ? 900 : r === 2 ? 250 : 500, 0.1);
      score.textContent = `${me} : ${it}`;
      if (me >= 3) { win(); info.textContent = 'Champion!'; me = it = 0; } else if (it >= 3) { info.textContent = 'The page won. Again!'; me = it = 0; }
    });
  });

  game('higherlower', '🎯', 'Guess the number', 'Guess the number from 1 to 30 in five tries', (b, c, win) => {
    const g = el('div', 'eg-grid g6'), info = el('p', 'eg-note', 'Five tries.'); b.append(g, info);
    let secret = 0, tries = 0;
    const deal = () => { secret = int(1, 30); tries = 0; g.innerHTML = Array.from({ length: 30 }, (_, i) => `<button class="eg-sym small" data-v="${i + 1}">${i + 1}</button>`).join(''); info.textContent = 'Five tries.'; };
    g.addEventListener('click', (e) => {
      const x = e.target.closest('[data-v]'); if (!x || x.disabled) return; const v = +x.dataset.v; tries += 1;
      if (v === secret) { info.textContent = `Yes, ${secret}!`; c.ding(1319); win(); setTimeout(() => { if (c.alive()) deal(); }, 1500); return; }
      [...g.children].forEach((y) => { if (v < secret ? +y.dataset.v <= v : +y.dataset.v >= v) y.disabled = true; });
      c.beep(400, 0.06);
      if (tries >= 5) { info.textContent = `It was ${secret}. Again!`; setTimeout(() => { if (c.alive()) deal(); }, 1300); } else info.textContent = `${v < secret ? 'Higher' : 'Lower'} · ${5 - tries} left`;
    });
    deal();
  });

  game('dice', '🎲', 'Lucky doubles', 'Roll doubles three times in twelve rolls', (b, c, win) => {
    const d = el('div', 'eg-word', '⚀ ⚀'), go = btn('🎲 Roll'), info = el('p', 'eg-note', '12 rolls left');
    b.append(d, go, info);
    const F = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']; let left = 12, got = 0;
    go.addEventListener('click', () => {
      const a = int(0, 5), e = int(0, 5); left -= 1; d.textContent = `${F[a]} ${F[e]}`; c.beep(rand(300, 600), 0.05, 'square', 0.04);
      if (a === e) { got += 1; c.ding(1175); }
      info.textContent = `${got} doubles · ${left} rolls left`;
      if (got >= 3) { win(); info.textContent = 'Lucky you!'; left = 12; got = 0; } else if (!left) { info.textContent = 'Out of rolls. Again!'; left = 12; got = 0; }
    });
  });

  game('balloon', '🎈', 'Pump it', 'Pump the balloon into the green zone and let go, three times', (b, c, win) => {
    const zone = el('div', 'eg-pump', '<i class="eg-zone"></i><i class="eg-fill"></i>'), go = btn('Hold to pump'), info = el('p', 'eg-note', '0 of 3');
    b.append(zone, go, info);
    const fill = zone.querySelector('.eg-fill'); let v = 0, hold = false, got = 0, lo = 0.7;
    const setZone = () => { lo = rand(0.55, 0.78); zone.querySelector('.eg-zone').style.cssText = `left:${lo * 100}%;width:12%`; };
    const loop = () => { if (!c.alive() || !hold) return; v += 0.008; fill.style.width = `${Math.min(100, v * 100)}%`; if (v >= 1) { hold = false; v = 0; fill.style.width = '0%'; got = 0; info.textContent = '💥 Pop! From the start.'; c.buzz(); return; } requestAnimationFrame(loop); };
    go.addEventListener('pointerdown', () => { hold = true; requestAnimationFrame(loop); });
    const up = () => { if (!hold) return; hold = false; if (v >= lo && v <= lo + 0.12) { got += 1; c.ding(900 + got * 150); info.textContent = `${got} of 3`; if (got >= 3) { win(); got = 0; } } else { info.textContent = `Missed · ${got} of 3`; c.beep(300, 0.1); } v = 0; fill.style.width = '0%'; setZone(); };
    go.addEventListener('pointerup', up); go.addEventListener('pointerleave', up);
    setZone();
  });

  game('rhythm', '🥁', 'On the beat', 'Tap with the beat, eight in a row', (b, c, win) => {
    const lamp = el('div', 'eg-lamp'), pad = btn('Tap', 'eg-react'), info = el('p', 'eg-note', 'Tap when the light flashes.');
    b.append(lamp, pad, info);
    const P = 650; const t0 = performance.now(); let streak = 0, last = -1;
    const iv = setInterval(() => { if (!c.alive()) { clearInterval(iv); return; } lamp.classList.add('on'); c.beep(220, 0.04, 'square', 0.03); setTimeout(() => lamp.classList.remove('on'), 120); }, P);
    pad.addEventListener('pointerdown', () => {
      const t = performance.now() - t0, k = Math.round(t / P), off = Math.abs(t - k * P);
      if (off < 140 && k !== last) { streak += 1; last = k; c.ding(700 + streak * 60, 0.15); } else { streak = 0; c.buzz(); }
      info.textContent = `${streak} of 8`; if (streak >= 8) { win(); streak = 0; info.textContent = 'You have rhythm!'; }
    });
  });

  game('maze', '🌀', 'Maze', 'Find the way to the star', (b, c, win) => {
    const N = 7, g = el('div', 'eg-maze'); b.append(g, el('p', 'eg-note', 'Click the cells next to you, or use the arrow keys.'));
    let walls, me;
    const build = () => {
      walls = Array.from({ length: N * N }, () => [1, 1, 1, 1]); const seen = new Set([0]), stack = [0];
      while (stack.length) { const i = stack[stack.length - 1], x = i % N, y = Math.floor(i / N); const n = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]].filter(([dx, dy]) => { const a = x + dx, d = y + dy; return a >= 0 && a < N && d >= 0 && d < N && !seen.has(d * N + a); }); if (!n.length) { stack.pop(); continue; } const [dx, dy, w, o] = pick(n), j = (y + dy) * N + x + dx; walls[i][w] = 0; walls[j][o] = 0; seen.add(j); stack.push(j); }
      me = 0; draw();
    };
    const draw = () => { g.innerHTML = walls.map((w, i) => `<i class="${i === me ? 'me' : i === N * N - 1 ? 'goal' : ''}" style="border-width:${w.map((v) => v ? 2 : 0).join('px ')}px" data-i="${i}">${i === me ? '🙂' : i === N * N - 1 ? '⭐' : ''}</i>`).join(''); };
    const go = (j) => { const x = me % N, y = Math.floor(me / N), jx = j % N, jy = Math.floor(j / N); const w = jy < y ? 0 : jx > x ? 1 : jy > y ? 2 : 3; if (Math.abs(x - jx) + Math.abs(y - jy) !== 1 || walls[me][w]) return; me = j; c.beep(500, 0.03); draw(); if (me === N * N - 1) { win(); setTimeout(() => { if (c.alive()) build(); }, 1500); } };
    g.addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (x) go(+x.dataset.i); });
    c.key((k) => { if (!g.isConnected || !g.offsetParent) return; const x = me % N, y = Math.floor(me / N); const t = { ArrowUp: y > 0 ? me - N : -1, ArrowDown: y < N - 1 ? me + N : -1, ArrowLeft: x > 0 ? me - 1 : -1, ArrowRight: x < N - 1 ? me + 1 : -1 }[k]; if (t >= 0) go(t); });
    build();
  });

  game('safe', '🔐', 'The safe', 'Crack the three-number code', (b, c, win) => {
    const d = el('div', 'eg-dials'), go = btn('🔓 Try'), info = el('p', 'eg-note', 'Each dial tells you: higher, lower or right.');
    b.append(d, go, info);
    let code = [], vals = [0, 0, 0];
    const draw = (hints = []) => { d.innerHTML = vals.map((v, i) => `<span class="eg-dial"><button data-i="${i}" data-d="1">▲</button><b>${v}</b><button data-i="${i}" data-d="-1">▼</button><small>${hints[i] || ''}</small></span>`).join(''); };
    const deal = () => { code = [int(0, 9), int(0, 9), int(0, 9)]; vals = [0, 0, 0]; draw(); };
    d.addEventListener('click', (e) => { const x = e.target.closest('[data-d]'); if (!x) return; const i = +x.dataset.i; vals[i] = (vals[i] + +x.dataset.d + 10) % 10; c.beep(1200, 0.02, 'square', 0.03); draw(); });
    go.addEventListener('click', () => { const h = vals.map((v, i) => v === code[i] ? '✓' : v < code[i] ? '↑' : '↓'); draw(h); if (h.every((x) => x === '✓')) { info.textContent = 'Click… it opens!'; win(); setTimeout(() => { if (c.alive()) deal(); }, 1500); } else c.beep(200, 0.1); });
    deal();
  });

  game('mastermind', '🟡', 'Code breaker', 'Break the colour code in eight tries', (b, c, win) => {
    const cols = c.colors.slice(0, 4).concat(['#ffffff', '#ff8fd8', '#7fdcff', '#4cd98a']).slice(0, 4);
    const rows = el('div', 'eg-rows'), pickRow = el('div', 'eg-opts', cols.map((h, i) => `<button class="eg-peg-c" data-i="${i}" style="background:${h}"></button>`).join('') + '<button class="btn eg-b" data-x="1">⌫</button>'), info = el('p', 'eg-note', '● right colour and place · ○ right colour only');
    b.append(rows, pickRow, info);
    let code = [], guess = [], tries = 0;
    const deal = () => { code = Array.from({ length: 4 }, () => int(0, 3)); guess = []; tries = 0; rows.innerHTML = ''; };
    const cur = () => rows.lastElementChild && rows.lastElementChild.dataset.open ? rows.lastElementChild : rows.appendChild(Object.assign(el('div', 'eg-row'), { dataset: {} }));
    pickRow.addEventListener('click', (e) => {
      const x = e.target.closest('button'); if (!x) return;
      const r = (() => { let l = rows.lastElementChild; if (!l || !l.dataset.open) { l = el('div', 'eg-row'); l.dataset.open = '1'; rows.appendChild(l); } return l; })();
      if (x.dataset.x) guess.pop(); else if (guess.length < 4) guess.push(+x.dataset.i);
      r.innerHTML = guess.map((g) => `<i style="background:${cols[g]}"></i>`).join('');
      if (guess.length < 4) return;
      const exact = guess.filter((g, i) => g === code[i]).length, both = [0, 1, 2, 3].reduce((n, k) => n + Math.min(guess.filter((g) => g === k).length, code.filter((g) => g === k).length), 0);
      r.insertAdjacentHTML('beforeend', `<small>${'●'.repeat(exact)}${'○'.repeat(both - exact)}</small>`); delete r.dataset.open; tries += 1; guess = [];
      if (exact === 4) { info.textContent = 'Cracked it!'; c.ding(1319); win(); setTimeout(() => { if (c.alive()) deal(); }, 1600); } else if (tries >= 8) { info.textContent = 'Out of tries. A new code!'; setTimeout(() => { if (c.alive()) deal(); }, 1300); }
      void cur;
    });
    deal();
  });

  game('unscramble', '🔤', 'Word jumble', 'Unscramble three words', (b, c, win) => {
    const shown = el('div', 'eg-word'), letters = el('div', 'eg-opts'), info = el('p', 'eg-note', '0 of 3');
    b.append(shown, letters, btn('↺ Clear', 'eg-clear'), info);
    let word = '', got = '', done = 0;
    const deal = () => { word = pick(c.words).toUpperCase(); got = ''; let s = word; while (s === word && word.length > 1) s = shuffle([...word]).join(''); letters.innerHTML = [...s].map((l, i) => `<button class="btn eg-b" data-i="${i}">${l}</button>`).join(''); shown.textContent = '_ '.repeat(word.length).trim(); };
    letters.addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (!x || x.disabled) return; x.disabled = true; got += x.textContent; shown.textContent = got.padEnd(word.length, '_').split('').join(' '); c.beep(600, 0.04);
      if (got.length === word.length) { if (got === word) { done += 1; c.ding(1175); info.textContent = `${done} of 3`; if (done >= 3) { win(); done = 0; } setTimeout(() => { if (c.alive()) deal(); }, 600); } else { c.buzz(); setTimeout(() => { if (c.alive()) { got = ''; [...letters.children].forEach((y) => { y.disabled = false; }); shown.textContent = '_ '.repeat(word.length).trim(); } }, 500); } } });
    b.querySelector('.eg-clear').addEventListener('click', () => { got = ''; [...letters.children].forEach((y) => { y.disabled = false; }); shown.textContent = '_ '.repeat(word.length).trim(); });
    deal();
  });

  game('typing', '⌨️', 'Speed typing', 'Type three words in twenty seconds', (b, c, win) => {
    const shown = el('div', 'eg-word', '—'), input = el('input', 'eg-input'), go = btn('▶ Start'), info = el('p', 'eg-note');
    input.type = 'text'; input.autocomplete = 'off'; input.disabled = true;
    b.append(shown, input, go, info);
    let words = [], end = 0, iv = null;
    go.addEventListener('click', () => { words = shuffle(c.words).slice(0, 3).map((w) => w.toLowerCase()); end = Date.now() + 20000; shown.textContent = words[0]; input.disabled = false; input.value = ''; input.focus(); clearInterval(iv); iv = setInterval(() => { if (!c.alive()) { clearInterval(iv); return; } const s = Math.ceil((end - Date.now()) / 1000); info.textContent = `${s}s · ${3 - words.length} of 3`; if (s <= 0) { clearInterval(iv); input.disabled = true; shown.textContent = 'Time!'; } }, 200); });
    input.addEventListener('input', () => { if (input.value.trim().toLowerCase() === words[0]) { words.shift(); input.value = ''; c.ding(1047); if (!words.length) { clearInterval(iv); input.disabled = true; shown.textContent = 'Fast fingers!'; win(); } else shown.textContent = words[0]; } });
    input.addEventListener('keydown', (e) => e.stopPropagation());
  });

  game('clicker', '👆', 'Fill the jar', 'Click 40 times in 8 seconds', (b, c, win) => {
    const jar = el('div', 'eg-pump', '<i class="eg-fill"></i>'), pad = btn(`${c.drop} Click!`, 'eg-react'), info = el('p', 'eg-note', 'The first click starts the clock.');
    b.append(jar, pad, info);
    let n = 0, end = 0;
    pad.addEventListener('pointerdown', () => {
      if (!end || Date.now() > end) { n = 0; end = Date.now() + 8000; }
      n += 1; jar.querySelector('.eg-fill').style.width = `${Math.min(100, n / 40 * 100)}%`; c.beep(300 + n * 15, 0.03, 'square', 0.03);
      info.textContent = `${n} of 40 · ${Math.max(0, Math.ceil((end - Date.now()) / 1000))}s`;
      if (n >= 40 && Date.now() <= end) { win(); end = 0; info.textContent = 'Full jar!'; }
    });
  });

  game('aim', '🎯', 'Sharpshooter', 'Hit ten targets before five get away', (b, c, win) => {
    const box = el('div', 'eg-field'), go = btn('▶ Start'), info = el('p', 'eg-note'); b.append(box, info, go);
    go.addEventListener('click', () => {
      let hit = 0, miss = 0, run = true; box.innerHTML = '';
      const spawn = () => {
        if (!c.alive() || !run) return;
        const t = el('button', 'eg-target'); t.style.left = `${rand(5, 85)}%`; t.style.top = `${rand(5, 80)}%`; box.appendChild(t);
        const gone = setTimeout(() => { if (t.isConnected) { t.remove(); miss += 1; info.textContent = `${hit} hit · ${miss} missed`; if (miss >= 5) { run = false; info.textContent = 'Five got away. Again!'; } } }, 1300);
        t.addEventListener('pointerdown', () => { clearTimeout(gone); t.remove(); hit += 1; c.beep(1000 + hit * 50, 0.05); info.textContent = `${hit} hit · ${miss} missed`; if (hit >= 10) { run = false; win(); info.textContent = 'Bullseye!'; } });
        setTimeout(spawn, rand(500, 900));
      };
      spawn();
    });
  });

  game('shell', '🥤', 'Shell game', 'Find the hidden one twice in a row', (b, c, win) => {
    const box = el('div', 'eg-cups'), go = btn('▶ Shuffle'), info = el('p', 'eg-note', 'Watch the cup with the treasure.');
    b.append(box, info, go);
    let pos = [0, 1, 2], ball = 0, streak = 0, ready = false;
    const draw = (show) => { box.innerHTML = [0, 1, 2].map((k) => `<button class="eg-cup" data-k="${k}" style="left:${pos[k] * 33 + 5}%">🥤${show && k === ball ? `<i>${c.drop}</i>` : ''}</button>`).join(''); };
    go.addEventListener('click', () => {
      ready = false; ball = int(0, 2); draw(true);
      let n = 0; setTimeout(function swap() { if (!c.alive()) return; const [x, y] = shuffle([0, 1, 2]).slice(0, 2); [pos[x], pos[y]] = [pos[y], pos[x]]; box.querySelectorAll('.eg-cup').forEach((cup) => { cup.style.left = `${pos[+cup.dataset.k] * 33 + 5}%`; cup.innerHTML = '🥤'; }); n += 1; if (n < 7) setTimeout(swap, 380); else ready = true; }, 900);
    });
    box.addEventListener('click', (e) => { const x = e.target.closest('[data-k]'); if (!x || !ready) return; ready = false; draw(true); if (+x.dataset.k === ball) { streak += 1; c.ding(1175); info.textContent = `Found it! ${streak} of 2`; if (streak >= 2) { win(); streak = 0; } } else { streak = 0; c.buzz(); info.textContent = 'Not there. Again!'; } });
    draw(false);
  });

  game('spinstop', '🧭', 'Stop the needle', 'Stop the needle in the gold, three times', (b, c, win) => {
    const dial = el('div', 'eg-spin', '<i class="eg-gold"></i><i class="eg-needle"></i>'), go = btn('✋ Stop'), info = el('p', 'eg-note', '0 of 3');
    b.append(dial, go, info);
    let a = 0, speed = 3, zone = rand(0, 300), got = 0;
    const setZone = () => { zone = rand(0, 300); dial.querySelector('.eg-gold').style.setProperty('--z', `${zone}deg`); };
    const loop = () => { if (!c.alive()) return; a = (a + speed) % 360; dial.querySelector('.eg-needle').style.transform = `rotate(${a}deg)`; requestAnimationFrame(loop); };
    go.addEventListener('click', () => { const d = ((a - zone) % 360 + 360) % 360; if (d < 40) { got += 1; c.ding(900 + got * 150); speed += 1.2; } else { got = 0; speed = 3; c.buzz(); } info.textContent = `${got} of 3`; if (got >= 3) { win(); got = 0; speed = 3; } setZone(); });
    setZone(); requestAnimationFrame(loop);
  });

  game('maketen', '🔟', 'Make ten', 'Clear the board with pairs that add up to ten', (b, c, win) => {
    const g = el('div', 'eg-grid g4'); b.append(el('p', 'eg-note', 'Pick two numbers that add up to 10.'), g);
    let first = null;
    const deal = () => { const ns = []; for (let k = 0; k < 6; k++) { const a = int(1, 9); ns.push(a, 10 - a); } g.innerHTML = shuffle(ns).map((v) => `<button class="eg-tile" data-v="${v}">${v}</button>`).join(''); };
    g.addEventListener('click', (e) => {
      const x = e.target.closest('[data-v]'); if (!x || x.classList.contains('gone')) return;
      if (!first) { first = x; x.classList.add('sel'); return; }
      if (first !== x && +first.dataset.v + +x.dataset.v === 10) { first.classList.add('gone'); x.classList.add('gone'); c.ding(1047, 0.2); } else c.buzz();
      first.classList.remove('sel'); first = null;
      if (![...g.children].some((y) => !y.classList.contains('gone'))) { win(); setTimeout(() => { if (c.alive()) deal(); }, 1500); }
    });
    deal();
  });

  game('copy', '🪞', 'Mirror', 'Copy the pattern', (b, c, win) => {
    const wrap = el('div', 'eg-two'), goal = el('div', 'eg-grid g4 small'), mine = el('div', 'eg-grid g4 small');
    wrap.append(goal, mine); b.append(wrap);
    let target = [], me = [];
    const draw = () => { goal.innerHTML = target.map((v) => `<i class="eg-cell${v ? ' lit' : ''}" style="--c:${c.colors[1 % c.colors.length]}"></i>`).join(''); mine.innerHTML = me.map((v, i) => `<button class="eg-cell${v ? ' lit' : ''}" data-i="${i}" style="--c:${c.colors[0]}"></button>`).join(''); };
    const deal = () => { target = Array.from({ length: 16 }, () => Math.random() < 0.4); if (!target.some(Boolean)) target[5] = true; me = Array(16).fill(false); draw(); };
    mine.addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; me[+x.dataset.i] = !me[+x.dataset.i]; c.beep(600, 0.04); draw(); if (me.every((v, i) => v === target[i])) { win(); setTimeout(() => { if (c.alive()) deal(); }, 1500); } });
    deal();
  });

  game('sortcolors', '🌈', 'Rainbow', 'Sort the colours from red to purple', (b, c, win) => {
    const g = el('div', 'eg-grid g7'); b.append(el('p', 'eg-note', 'Click two colours to swap them.'), g);
    const H = [0, 30, 55, 120, 190, 230, 280]; let order = [], first = null;
    const draw = () => { g.innerHTML = order.map((h, i) => `<button class="eg-swatch${first === i ? ' sel' : ''}" data-i="${i}" style="background:hsl(${h} 85% 60%)"></button>`).join(''); };
    const deal = () => { do order = shuffle(H); while (order.join() === H.join()); draw(); };
    g.addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; const i = +x.dataset.i; if (first === null) { first = i; draw(); return; } [order[first], order[i]] = [order[i], order[first]]; first = null; c.beep(500, 0.05); draw(); if (order.join() === H.join()) { win(); setTimeout(() => { if (c.alive()) deal(); }, 1500); } });
    deal();
  });

  game('snake', '🐍', 'Snake', 'Eat five without bumping into anything', (b, c, win) => {
    const N = 10, g = el('div', 'eg-snake'), pad = el('div', 'eg-opts', ['⬅️', '⬆️', '⬇️', '➡️'].map((a, i) => `<button class="btn eg-b" data-d="${i}">${a}</button>`).join('')), go = btn('▶ Play'), info = el('p', 'eg-note', 'Arrow keys or the buttons.');
    b.append(g, pad, go, info);
    let body, dir, food, iv = null, eaten = 0;
    const D = [[-1, 0], [0, -1], [0, 1], [1, 0]];
    const draw = () => { g.innerHTML = Array.from({ length: N * N }, (_, i) => `<i class="${body.includes(i) ? 'on' : ''}${i === food ? ' food' : ''}">${i === food ? c.drop : ''}</i>`).join(''); };
    const place = () => { do food = int(0, N * N - 1); while (body.includes(food)); };
    const start = () => { body = [44, 43, 42]; dir = 3; eaten = 0; place(); draw(); clearInterval(iv); iv = setInterval(step, 230); };
    const step = () => {
      if (!c.alive()) { clearInterval(iv); return; }
      const h = body[0], x = h % N + D[dir][0], y = Math.floor(h / N) + D[dir][1], n = y * N + x;
      if (x < 0 || x >= N || y < 0 || y >= N || body.includes(n)) { clearInterval(iv); info.textContent = `Bump! ${eaten} eaten. Again?`; c.buzz(); return; }
      body.unshift(n);
      if (n === food) { eaten += 1; c.ding(900 + eaten * 100); info.textContent = `${eaten} of 5`; if (eaten >= 5) { clearInterval(iv); win(); info.textContent = 'Full snake!'; draw(); return; } place(); } else body.pop();
      draw();
    };
    const turn = (d) => { if (D[d][0] !== -D[dir][0] || D[d][1] !== -D[dir][1]) dir = d; };
    pad.addEventListener('click', (e) => { const x = e.target.closest('[data-d]'); if (x) turn(+x.dataset.d); });
    c.key((k) => { if (!g.offsetParent || !iv) return; const d = { ArrowLeft: 0, ArrowUp: 1, ArrowDown: 2, ArrowRight: 3 }[k]; if (d !== undefined) turn(d); });
    go.addEventListener('click', start);
    body = [44, 43, 42]; food = 47; draw();
  });

  game('stacker', '🧱', 'Stacker', 'Stack the moving blocks six rows high', (b, c, win) => {
    const W = 7, H = 6, g = el('div', 'eg-stack'), go = btn('⬇ Drop'), info = el('p', 'eg-note', 'Drop each row on the one below.');
    b.append(g, go, info);
    let rows, x, w, dirn, iv;
    const draw = () => { g.innerHTML = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, k) => { const row = rows[H - 1 - r]; const on = row ? k >= row[0] && k < row[0] + row[1] : (H - 1 - r === rows.length && k >= x && k < x + w); return `<i class="${on ? 'on' : ''}" style="--c:${c.colors[(H - 1 - r) % c.colors.length]}"></i>`; }).join('')).join(''); };
    const start = () => { rows = []; x = 0; w = 3; dirn = 1; clearInterval(iv); iv = setInterval(() => { if (!c.alive()) { clearInterval(iv); return; } x += dirn; if (x + w >= W || x <= 0) dirn = -dirn; draw(); }, 170); draw(); };
    go.addEventListener('click', () => {
      if (!iv) { start(); return; }
      const below = rows[rows.length - 1]; let nx = x, nw = w;
      if (below) { const a = Math.max(x, below[0]), d = Math.min(x + w, below[0] + below[1]); nx = a; nw = d - a; }
      if (nw <= 0) { clearInterval(iv); iv = null; info.textContent = 'It fell! Press to try again.'; c.buzz(); return; }
      rows.push([nx, nw]); w = nw; c.beep(400 + rows.length * 80, 0.06);
      if (rows.length >= H) { clearInterval(iv); iv = null; draw(); win(); info.textContent = 'What a tower!'; return; }
      draw();
    });
    rows = []; x = 0; w = 3; draw();
  });

  game('hidden', '🥚', 'Hide and seek', 'Find the hidden egg three times', (b, c, win) => {
    const box = el('div', 'eg-field crowd'), info = el('p', 'eg-note', 'A little egg hides among them.'); b.append(box, info);
    let found = 0;
    const deal = () => { const k = int(0, 69); box.innerHTML = Array.from({ length: 70 }, (_, i) => `<span class="eg-crowd" style="left:${rand(1, 93)}%;top:${rand(1, 88)}%;font-size:${rand(14, 26)}px;transform:rotate(${int(-40, 40)}deg)" data-e="${i === k ? 1 : 0}">${i === k ? '🥚' : pick(c.symbols)}</span>`).join(''); };
    box.addEventListener('click', (e) => { const x = e.target.closest('[data-e="1"]'); if (!x) return; found += 1; c.ding(1319); info.textContent = `${found} of 3`; if (found >= 3) { win(); found = 0; } deal(); });
    deal();
  });

  game('feed', '😋', 'Hungry friend', 'Feed it five treats', (b, c, win) => {
    const box = el('div', 'eg-field'), info = el('p', 'eg-note', 'Drag the treats to the hungry one.'); b.append(box, info);
    let fed = 0;
    const deal = () => {
      box.innerHTML = '<span class="eg-mouth">😮</span>' + Array.from({ length: 5 }, (_, i) => `<span class="eg-treat" style="left:${8 + i * 18}%;top:78%">${c.drop}</span>`).join('');
      box.querySelectorAll('.eg-treat').forEach((t) => {
        t.addEventListener('pointerdown', (e) => {
          e.preventDefault(); t.setPointerCapture(e.pointerId); const r = box.getBoundingClientRect();
          const mv = (ev) => { t.style.left = `${ev.clientX - r.left - 14}px`; t.style.top = `${ev.clientY - r.top - 14}px`; };
          const up = () => { t.removeEventListener('pointermove', mv); t.removeEventListener('pointerup', up); const m = box.querySelector('.eg-mouth').getBoundingClientRect(), q = t.getBoundingClientRect(); if (Math.abs(q.x - m.x) < 50 && Math.abs(q.y - m.y) < 50) { t.remove(); fed += 1; box.querySelector('.eg-mouth').textContent = '😋'; c.ding(900 + fed * 100); setTimeout(() => { const mo = box.querySelector('.eg-mouth'); if (mo) mo.textContent = '😮'; }, 400); info.textContent = `${fed} of 5`; if (fed >= 5) { box.querySelector('.eg-mouth').textContent = '🥰'; win(); fed = 0; setTimeout(() => { if (c.alive()) deal(); }, 1800); } } };
          t.addEventListener('pointermove', mv); t.addEventListener('pointerup', up);
        });
      });
    };
    deal();
  });

  game('popballoons', '🎈', 'Balloon pop', 'Pop 12 balloons before 5 float away', (b, c, win) => {
    const box = el('div', 'eg-field'), go = btn('▶ Start'), info = el('p', 'eg-note'); b.append(box, info, go);
    go.addEventListener('click', () => {
      let pop = 0, lost = 0, run = true; box.innerHTML = '';
      const spawn = () => {
        if (!c.alive() || !run) return;
        const bl = el('button', 'eg-balloon', '🎈'); bl.style.left = `${rand(5, 85)}%`; bl.style.animationDuration = `${rand(2.4, 3.6)}s`; box.appendChild(bl);
        bl.addEventListener('animationend', () => { if (bl.isConnected) { bl.remove(); lost += 1; info.textContent = `${pop} popped · ${lost} away`; if (lost >= 5) { run = false; info.textContent = 'Five got away. Again!'; } } });
        bl.addEventListener('pointerdown', () => { bl.remove(); pop += 1; c.beep(rand(800, 1300), 0.05, 'square', 0.05); info.textContent = `${pop} popped · ${lost} away`; if (pop >= 12) { run = false; win(); info.textContent = 'Pop star!'; } });
        setTimeout(spawn, rand(450, 800));
      };
      spawn();
    });
  });

  game('fishing', '🎣', 'Gone fishing', 'Catch three fish', (b, c, win) => {
    const pond = el('div', 'eg-pond', '<i class="eg-hook">🪝</i><i class="eg-fish">🐟</i>'), go = btn('🎣 Cast'), info = el('p', 'eg-note', 'Cast when a fish swims under the hook.');
    b.append(pond, go, info);
    const fish = pond.querySelector('.eg-fish'); let fx = 0, v = 1.2, got = 0;
    const loop = () => { if (!c.alive()) return; fx += v; if (fx > 92 || fx < 0) { v = -v; fish.style.scale = v > 0 ? '-1 1' : '1 1'; } fish.style.left = `${fx}%`; requestAnimationFrame(loop); };
    go.addEventListener('click', () => { if (Math.abs(fx - 46) < 8) { got += 1; c.ding(1047 + got * 100); info.textContent = `Caught! ${got} of 3`; v = (Math.abs(v) + 0.5) * (Math.random() < 0.5 ? 1 : -1); if (got >= 3) { win(); got = 0; v = 1.2; } } else { c.beep(220, 0.12); info.textContent = `Splash! ${got} of 3`; } });
    requestAnimationFrame(loop);
  });

  // ---- Toys ----

  toy('balls', false, (c) => {
    const R = 30, balls = c.symbols.slice(0, 4).map((s, i) => { const b = el('i', 'egg-ball-toy', s); c.layer.appendChild(b); return { b, x: innerWidth * (0.38 + i * 0.08), y: innerHeight * 0.8, vx: rand(-3, 3), vy: rand(-6, -2), held: false, px: 0, py: 0 }; });
    balls.forEach((o) => { o.b.addEventListener('pointerdown', (e) => { e.stopPropagation(); o.held = true; o.b.setPointerCapture(e.pointerId); o.px = e.clientX; o.py = e.clientY; c.beep(rand(500, 800), 0.08, 'sine', 0.06); }); o.b.addEventListener('pointermove', (e) => { if (!o.held) return; o.vx = e.clientX - o.px; o.vy = e.clientY - o.py; o.x = e.clientX; o.y = e.clientY; o.px = e.clientX; o.py = e.clientY; }); o.b.addEventListener('pointerup', () => { o.held = false; }); });
    c.loop(() => balls.forEach((o) => { if (!o.held) { o.vy += 0.5; o.vx *= 0.995; o.x += o.vx; o.y += o.vy; if (o.x < R) { o.x = R; o.vx = -o.vx * 0.8; } if (o.x > innerWidth - R) { o.x = innerWidth - R; o.vx = -o.vx * 0.8; } if (o.y > innerHeight - R) { o.y = innerHeight - R; if (Math.abs(o.vy) > 4) c.beep(rand(180, 320), 0.06, 'sine', Math.min(0.08, Math.abs(o.vy) / 200)); o.vy = -o.vy * 0.72; o.vx *= 0.9; } if (o.y < R) { o.y = R; o.vy = -o.vy * 0.8; } } o.b.style.transform = `translate(${(o.x - R).toFixed(1)}px, ${(o.y - R).toFixed(1)}px) rotate(${(o.x * 2) % 360}deg)`; }));
  });

  toy('trail', false, (c) => { let last = 0; c.page.addEventListener('pointermove', (e) => { const t = performance.now(); if (t - last < 30) return; last = t; const s = el('i', 'egg-trail'); s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--c:${pick(c.colors)}`; c.layer.appendChild(s); setTimeout(() => s.remove(), 700); }); });

  toy('fireflies', false, (c) => {
    const fl = Array.from({ length: 14 }, () => { const f = el('i', 'egg-fly'); f.style.setProperty('--c', pick(c.colors)); c.layer.appendChild(f); return { f, x: rand(0, innerWidth), y: rand(innerHeight * 0.3, innerHeight), a: rand(0, 6.28) }; });
    let mx = -999, my = -999; c.page.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });
    c.loop(() => fl.forEach((o) => { o.a += rand(-0.3, 0.3); o.x += Math.cos(o.a) * 0.8; o.y += Math.sin(o.a) * 0.6; const d = Math.hypot(o.x - mx, o.y - my); if (d < 120) { o.x += (o.x - mx) / d * 4; o.y += (o.y - my) / d * 4; } o.x = (o.x + innerWidth) % innerWidth; o.y = Math.min(innerHeight - 5, Math.max(innerHeight * 0.2, o.y)); o.f.style.transform = `translate(${o.x}px, ${o.y}px)`; }));
  });

  toy('fish', false, (c) => {
    const fs = Array.from({ length: 5 }, () => { const f = el('i', 'egg-swim', pick(['🐟', '🐠', '🐡'])); c.layer.appendChild(f); return { f, x: rand(0, innerWidth), y: rand(innerHeight * 0.72, innerHeight * 0.95), v: rand(0.6, 1.6) * (Math.random() < 0.5 ? 1 : -1) }; });
    c.page.addEventListener('pointerdown', (e) => fs.forEach((o) => { if (Math.hypot(o.x - e.clientX, o.y - e.clientY) < 160) o.v = Math.sign(o.x - e.clientX || 1) * 7; }));
    c.loop(() => fs.forEach((o) => { o.x += o.v; o.v += (Math.sign(o.v) * 1.1 - o.v) * 0.02; if (o.x > innerWidth + 40) o.x = -40; if (o.x < -40) o.x = innerWidth + 40; o.f.style.transform = `translate(${o.x}px, ${o.y + Math.sin(o.x / 40) * 6}px) scaleX(${o.v > 0 ? -1 : 1})`; }));
  });

  toy('risingbubbles', false, (c) => { setInterval(function bubble() { if (!c.alive()) return; const b = el('i', 'egg-rise'); b.style.left = `${rand(2, 98)}%`; b.style.setProperty('--s', `${rand(10, 34)}px`); b.style.animationDuration = `${rand(6, 12)}s`; b.addEventListener('pointerenter', () => { b.classList.add('pop'); c.beep(rand(1200, 2000), 0.04, 'sine', 0.05); setTimeout(() => b.remove(), 200); }); b.addEventListener('animationend', () => b.remove()); c.layer.appendChild(b); }, 900); });

  toy('jelly', true, (c, box) => { const j = el('button', 'egg-jelly', ''); j.style.setProperty('--c', c.colors[0]); box.appendChild(j); j.addEventListener('pointerdown', () => { j.classList.remove('wob'); void j.offsetWidth; j.classList.add('wob'); c.beep(rand(180, 260), 0.25, 'sine', 0.1); }); });

  toy('cradle', true, (c, box) => {
    const w = el('div', 'egg-cradle', '<i></i><i></i><i></i><i></i><i></i>'); box.appendChild(w);
    const bs = [...w.children]; let run = false;
    w.addEventListener('pointerdown', () => { if (run) return; run = true; let k = 0; const swing = () => { if (!c.alive()) return; const end = k % 2 ? bs[4] : bs[0]; end.classList.add(k % 2 ? 'right' : 'left'); c.beep(1800, 0.03, 'sine', 0.05); setTimeout(() => { end.classList.remove('left', 'right'); k += 1; if (k < 10) setTimeout(swing, 60); else run = false; }, 340); }; swing(); });
  });

  toy('spinner', true, (c, box) => {
    const s = el('div', 'egg-spinner', '<i></i><i></i><i></i>'); box.appendChild(s);
    let a = 0, v = 0, last = null;
    s.addEventListener('pointerdown', (e) => { s.setPointerCapture(e.pointerId); const r = s.getBoundingClientRect(); last = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); });
    s.addEventListener('pointermove', (e) => { if (last === null) return; const r = s.getBoundingClientRect(), t = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); let d = t - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; v = d * 180 / Math.PI; last = t; });
    s.addEventListener('pointerup', () => { last = null; });
    c.loop(() => { a += v; v *= last === null ? 0.985 : 0.6; s.style.transform = `rotate(${a}deg)`; });
  });

  toy('lamp', true, (c, box) => { const l = el('button', 'egg-lamp', '<i class="cord"></i><i class="bulb">💡</i>'); box.appendChild(l); l.addEventListener('click', () => { c.page.classList.toggle('egg-dark'); c.beep(c.page.classList.contains('egg-dark') ? 300 : 600, 0.05, 'square', 0.05); l.classList.remove('pull'); void l.offsetWidth; l.classList.add('pull'); }); });

  toy('rain', false, (c) => {
    let pour = null;
    c.page.addEventListener('dblclick', (e) => { if (e.target !== c.page && !e.target.classList.contains('egg-toys')) return; clearInterval(pour); let n = 0; pour = setInterval(() => { if (!c.alive() || n++ > 40) { clearInterval(pour); return; } const d = el('i', 'egg-rain', pick(c.symbols)); d.style.left = `${rand(0, 100)}%`; d.style.animationDuration = `${rand(1.4, 2.6)}s`; d.addEventListener('animationend', () => d.remove()); c.layer.appendChild(d); }, 60); });
  });

  toy('paint', false, (c) => {
    const cv = el('canvas', 'egg-paint'); c.layer.prepend(cv); cv.width = innerWidth; cv.height = innerHeight; const x = cv.getContext('2d');
    let down = false, px = 0, py = 0, hue = 0;
    c.page.addEventListener('pointerdown', (e) => { if (e.target !== c.page && !e.target.classList.contains('egg-toys')) return; down = true; px = e.clientX; py = e.clientY; });
    c.page.addEventListener('pointermove', (e) => { if (!down) return; hue = (hue + 4) % 360; x.strokeStyle = `hsl(${hue} 90% 65%)`; x.lineWidth = 6; x.lineCap = 'round'; x.shadowColor = x.strokeStyle; x.shadowBlur = 12; x.beginPath(); x.moveTo(px, py); x.lineTo(e.clientX, e.clientY); x.stroke(); px = e.clientX; py = e.clientY; });
    addEventListener('pointerup', () => { down = false; });
    c.loop(() => { x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.02)'; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over'; });
  });

  toy('magnets', false, (c) => {
    const ms = c.symbols.slice(0, 6).map((s) => { const m = el('i', 'egg-magnet', s); c.layer.appendChild(m); return { m, x: rand(innerWidth * 0.3, innerWidth * 0.7), y: rand(innerHeight * 0.55, innerHeight * 0.9), hx: 0, hy: 0 }; });
    ms.forEach((o) => { o.hx = o.x; o.hy = o.y; });
    let hold = false, mx = 0, my = 0;
    c.page.addEventListener('pointerdown', (e) => { if (e.target !== c.page && !e.target.classList.contains('egg-toys')) return; hold = true; mx = e.clientX; my = e.clientY; });
    c.page.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });
    addEventListener('pointerup', () => { hold = false; });
    c.loop(() => ms.forEach((o, i) => { const tx = hold ? mx + Math.cos(i) * 40 : o.hx, ty = hold ? my + Math.sin(i) * 40 : o.hy; o.x += (tx - o.x) * (hold ? 0.08 : 0.03); o.y += (ty - o.y) * (hold ? 0.08 : 0.03); o.m.style.transform = `translate(${o.x}px, ${o.y}px)`; }));
  });

  toy('balloons', false, (c) => { setInterval(() => { if (!c.alive()) return; const b = el('button', 'egg-floaty', '🎈'); b.style.left = `${rand(4, 94)}%`; b.style.filter = `hue-rotate(${int(0, 360)}deg)`; b.style.animationDuration = `${rand(9, 15)}s`; b.addEventListener('pointerdown', (e) => { c.burst(e.clientX, e.clientY, 14); c.beep(rand(700, 1100), 0.06, 'square', 0.05); b.remove(); }); b.addEventListener('animationend', () => b.remove()); c.layer.appendChild(b); }, 2600); });

  toy('dominoes', true, (c, box) => { const d = el('div', 'egg-dominoes', '<i></i>'.repeat(9)); box.appendChild(d); let busy = false; d.addEventListener('click', () => { if (busy) return; busy = true; [...d.children].forEach((x, i) => setTimeout(() => { x.classList.add('fall'); c.beep(1500 - i * 80, 0.03, 'square', 0.04); }, i * 110)); setTimeout(() => { [...d.children].forEach((x) => x.classList.remove('fall')); busy = false; }, 2600); }); });

  toy('piano', true, (c, box) => { const N = [523, 587, 659, 698, 784, 880, 988, 1047]; const p = el('div', 'egg-piano', N.map((f, i) => `<button data-f="${f}" style="--c:${c.colors[i % c.colors.length]}"></button>`).join('')); box.appendChild(p); p.addEventListener('pointerdown', (e) => { const k = e.target.closest('[data-f]'); if (!k) return; c.ding(+k.dataset.f, 0.6); k.classList.add('on'); setTimeout(() => k.classList.remove('on'), 150); }); p.addEventListener('pointerover', (e) => { if (e.buttons !== 1) return; const k = e.target.closest('[data-f]'); if (!k) return; c.ding(+k.dataset.f, 0.6); k.classList.add('on'); setTimeout(() => k.classList.remove('on'), 150); }); });

  toy('swirl', false, (c) => {
    const ps = Array.from({ length: 40 }, () => { const p = el('i', 'egg-flake', pick(['❄', '✦', '•', '·'])); c.layer.appendChild(p); return { p, x: rand(0, innerWidth), y: rand(0, innerHeight), vx: 0, vy: rand(0.3, 1) }; });
    let lx = 0, ly = 0;
    c.page.addEventListener('pointermove', (e) => { const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; ps.forEach((o) => { const d = Math.hypot(o.x - e.clientX, o.y - e.clientY); if (d < 160) { o.vx += dx * 0.05; o.vy += dy * 0.05; } }); });
    c.loop(() => ps.forEach((o) => { o.vx *= 0.96; o.vy = o.vy * 0.96 + 0.03; o.x += o.vx; o.y += o.vy; if (o.y > innerHeight) { o.y = -10; o.x = rand(0, innerWidth); } o.x = (o.x + innerWidth) % innerWidth; o.p.style.transform = `translate(${o.x}px, ${o.y}px)`; }));
  });

  toy('constellation', false, (c) => {
    const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'egg-stars'); c.layer.prepend(sv);
    let last = null, n = 0;
    c.page.addEventListener('contextmenu', (e) => e.preventDefault());
    c.page.addEventListener('pointerdown', (e) => { if (e.button !== 2 && !e.altKey) return; const s = document.createElementNS(sv.namespaceURI, 'circle'); s.setAttribute('cx', e.clientX); s.setAttribute('cy', e.clientY); s.setAttribute('r', 4); sv.appendChild(s); if (last) { const l = document.createElementNS(sv.namespaceURI, 'line'); l.setAttribute('x1', last[0]); l.setAttribute('y1', last[1]); l.setAttribute('x2', e.clientX); l.setAttribute('y2', e.clientY); sv.prepend(l); } last = [e.clientX, e.clientY]; c.ding(NOTES[n++ % NOTES.length], 0.5); });
  });

  toy('kaleido', false, (c) => { c.page.addEventListener('pointerdown', (e) => { if (e.target !== c.page && !e.target.classList.contains('egg-toys')) return; const s = pick(c.symbols); for (let k = 0; k < 8; k++) { const p = el('i', 'egg-kal', s); p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--r:${k * 45}deg`; c.layer.appendChild(p); setTimeout(() => p.remove(), 1200); } }); });

  toy('orbit', true, (c, box) => {
    const o = el('div', 'egg-orbit', `<b>${c.symbols[0]}</b>${c.symbols.slice(1, 4).map((s, i) => `<i style="--r:${30 + i * 18}px">${s}</i>`).join('')}`); box.appendChild(o);
    let sp = 1; o.addEventListener('pointerdown', () => { sp = 8; c.beep(500, 0.2, 'sine', 0.06); });
    const ps = [...o.querySelectorAll('i')]; let t = 0;
    c.loop(() => { t += 0.01 * sp; sp += (1 - sp) * 0.02; ps.forEach((p, i) => { const r = 30 + i * 18, a = t * (1.6 - i * 0.4) + i * 2; p.style.transform = `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r * 0.6}px)`; }); });
  });

  toy('clouds', false, (c) => {
    const cs = Array.from({ length: 4 }, (_, i) => { const k = el('i', 'egg-cloud', '☁️'); c.layer.appendChild(k); return { k, x: rand(0, innerWidth), y: rand(innerHeight * 0.2, innerHeight * 0.45), v: rand(0.15, 0.4), held: false }; });
    cs.forEach((o) => { o.k.addEventListener('pointerdown', (e) => { e.stopPropagation(); o.held = true; o.k.setPointerCapture(e.pointerId); }); o.k.addEventListener('pointermove', (e) => { if (o.held) { o.x = e.clientX - 40; o.y = e.clientY - 30; } }); o.k.addEventListener('pointerup', () => { o.held = false; c.beep(400, 0.3, 'sine', 0.04); }); });
    c.loop(() => cs.forEach((o) => { if (!o.held) o.x += o.v; if (o.x > innerWidth) o.x = -100; o.k.style.transform = `translate(${o.x}px, ${o.y}px)`; }));
  });

  toy('spring', true, (c, box) => {
    const s = el('div', 'egg-spring', `<svg viewBox="0 0 100 200"><path/></svg><i>${c.symbols[1]}</i>`); box.appendChild(s);
    const it = s.querySelector('i'), path = s.querySelector('path'); let y = 0, v = 0, held = false, oy = 0;
    it.addEventListener('pointerdown', (e) => { held = true; it.setPointerCapture(e.pointerId); oy = e.clientY - y; });
    it.addEventListener('pointermove', (e) => { if (held) y = Math.max(-40, Math.min(120, e.clientY - oy)); });
    it.addEventListener('pointerup', () => { held = false; c.beep(300 + Math.abs(y) * 4, 0.2, 'sine', 0.06); });
    c.loop(() => { if (!held) { v += -y * 0.08; v *= 0.93; y += v; } const L = 70 + y, pts = Array.from({ length: 13 }, (_, i) => `${i ? 'L' : 'M'}${50 + (i % 2 ? 18 : -18) * (i && i < 12 ? 1 : 0)},${(i / 12) * L}`).join(''); path.setAttribute('d', pts); it.style.transform = `translate(-50%, ${L}px)`; });
  });

  toy('garden', false, (c) => { const F = ['🌷', '🌻', '🌼', '🌸', '🌹', '🍄', '🌱']; c.page.addEventListener('pointerdown', (e) => { if (e.clientY < innerHeight * 0.85 || (e.target !== c.page && !e.target.classList.contains('egg-toys'))) return; const f = el('i', 'egg-flower', pick(F)); f.style.left = `${e.clientX}px`; c.layer.appendChild(f); c.ding(pick(NOTES), 0.4); setTimeout(() => f.classList.add('wilt'), 8000); setTimeout(() => f.remove(), 9000); }); });

  toy('cannon', true, (c, box) => { const k = el('button', 'egg-cannon', '🎉'); box.appendChild(k); k.addEventListener('click', () => { const r = k.getBoundingClientRect(); c.burst(r.left + r.width / 2, r.top, 40, true); c.beep(200, 0.3, 'sawtooth', 0.05); k.classList.remove('kick'); void k.offsetWidth; k.classList.add('kick'); }); });

  toy('sand', false, (c) => {
    const cv = el('canvas', 'egg-sand'); c.layer.prepend(cv); const W = Math.ceil(innerWidth / 6), H = Math.ceil(innerHeight / 6); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const grid = new Uint8Array(W * H), col = c.colors; let pour = null;
    c.page.addEventListener('pointerdown', (e) => { if (!e.shiftKey && e.pointerType !== 'touch') return; pour = [e.clientX, e.clientY]; });
    c.page.addEventListener('pointermove', (e) => { if (pour) pour = [e.clientX, e.clientY]; });
    addEventListener('pointerup', () => { pour = null; });
    let tick = 0;
    c.loop(() => {
      if (pour) for (let k = 0; k < 4; k++) { const gx = Math.floor(pour[0] / 6) + int(-2, 2), gy = Math.floor(pour[1] / 6); if (gx >= 0 && gx < W && gy >= 0 && gy < H) grid[gy * W + gx] = 1 + int(0, col.length - 1); }
      if (tick++ % 2) return;
      for (let y = H - 2; y >= 0; y--) for (let i = 0; i < W; i++) { const p = y * W + i; if (!grid[p]) continue; const d = p + W; if (!grid[d]) { grid[d] = grid[p]; grid[p] = 0; } else { const s = Math.random() < 0.5 ? -1 : 1; if (i + s >= 0 && i + s < W && !grid[d + s]) { grid[d + s] = grid[p]; grid[p] = 0; } } }
      x.clearRect(0, 0, W, H); for (let p = 0; p < grid.length; p++) if (grid[p]) { x.fillStyle = col[grid[p] - 1]; x.fillRect(p % W, Math.floor(p / W), 1, 1); }
    });
  });

  toy('duck', true, (c, box) => { const d = el('button', 'egg-duck', '🦆'); box.appendChild(d); d.addEventListener('pointerdown', () => { d.classList.remove('sq'); void d.offsetWidth; d.classList.add('sq'); c.beep(rand(900, 1200), 0.09, 'square', 0.06); setTimeout(() => c.beep(rand(1300, 1600), 0.07, 'square', 0.05), 70); }); });

  toy('dandelion', true, (c, box) => {
    const d = el('div', 'egg-dandelion', '<b></b>' + '<i></i>'.repeat(16)); box.appendChild(d);
    const seeds = [...d.querySelectorAll('i')]; seeds.forEach((s, i) => s.style.setProperty('--a', `${i * 22.5}deg`));
    d.addEventListener('pointermove', () => { const s = seeds.find((x) => !x.classList.contains('fly')); if (!s) return; s.style.setProperty('--dx', `${rand(60, 260)}px`); s.style.setProperty('--dy', `${rand(-200, -40)}px`); s.classList.add('fly'); c.beep(rand(1500, 2500), 0.03, 'sine', 0.03); if (!seeds.some((x) => !x.classList.contains('fly'))) setTimeout(() => seeds.forEach((x) => x.classList.remove('fly')), 4000); });
  });

  toy('gears', true, (c, box) => {
    const g = el('div', 'egg-gears', '<i class="g1">⚙️</i><i class="g2">⚙️</i><i class="g3">⚙️</i>'); box.appendChild(g);
    let a = 0, v = 0, last = null; g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); last = e.clientX; }); g.addEventListener('pointermove', (e) => { if (last === null) return; v = (e.clientX - last) * 0.8; last = e.clientX; }); g.addEventListener('pointerup', () => { last = null; });
    const [g1, g2, g3] = g.children; c.loop(() => { a += v; v *= 0.97; g1.style.transform = `rotate(${a}deg)`; g2.style.transform = `rotate(${-a * 1.5 + 15}deg)`; g3.style.transform = `rotate(${a * 1.2}deg)`; if (Math.abs(v) > 2 && Math.random() < 0.08) c.beep(2000, 0.01, 'square', 0.02); });
  });

  toy('tiles', true, (c, box) => { const t = el('div', 'egg-tiles', '<i></i>'.repeat(36)); box.appendChild(t); [...t.children].forEach((x, i) => x.style.setProperty('--c', c.colors[i % c.colors.length])); t.addEventListener('pointerover', (e) => { const x = e.target.closest('i'); if (!x) return; x.classList.remove('flip'); void x.offsetWidth; x.classList.add('flip'); }); });

  toy('lanterns', false, (c) => { c.page.addEventListener('dblclick', (e) => { if (e.target !== c.page && !e.target.classList.contains('egg-toys')) return; const l = el('i', 'egg-lantern', '🏮'); l.style.left = `${e.clientX}px`; l.style.top = `${e.clientY}px`; l.addEventListener('animationend', () => l.remove()); c.layer.appendChild(l); c.ding(392, 1); }); });

  toy('drums', true, (c, box) => {
    const D = [['🥁', () => c.beep(90, 0.25, 'sine', 0.3)], ['🪘', () => c.beep(180, 0.15, 'triangle', 0.25)], ['🔔', () => c.ding(1568, 0.8)], ['👏', () => { for (let k = 0; k < 3; k++) c.beep(rand(1500, 3000), 0.02, 'square', 0.05); }]];
    const d = el('div', 'egg-drums', D.map(([e], i) => `<button data-i="${i}">${e}</button>`).join('')); box.appendChild(d);
    d.addEventListener('pointerdown', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; D[+x.dataset.i][1](); x.classList.remove('hit'); void x.offsetWidth; x.classList.add('hit'); });
  });

  toy('letters', true, (c, box) => {
    const word = (c.words[0] || 'SECRET').toUpperCase().slice(0, 8), w = el('div', 'egg-letters', [...word].map((l) => `<i>${l}</i>`).join('')); box.appendChild(w);
    const ls = [...w.children].map((x) => ({ x, dx: 0, dy: 0 })); let mx = -999, my = -999;
    c.page.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });
    c.loop(() => ls.forEach((o) => { const r = o.x.getBoundingClientRect(), cx = r.left + r.width / 2 - o.dx, cy = r.top + r.height / 2 - o.dy, d = Math.hypot(cx - mx, cy - my); const tx = d < 90 ? (cx - mx) / d * (90 - d) : 0, ty = d < 90 ? (cy - my) / d * (90 - d) : 0; o.dx += (tx - o.dx) * 0.15; o.dy += (ty - o.dy) * 0.15; o.x.style.transform = `translate(${o.dx}px, ${o.dy}px) rotate(${o.dx}deg)`; }));
  });

  toy('orbs', true, (c, box) => { const o = el('div', 'egg-orbs', c.colors.slice(0, 5).map((h, i) => `<i style="--c:${h}" data-i="${i}"></i>`).join('')); box.appendChild(o); o.addEventListener('pointerover', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; c.ding(NOTES[+x.dataset.i * 2 + 2], 0.8); x.classList.remove('glow'); void x.offsetWidth; x.classList.add('glow'); }); });

  toy('bounce-text', true, (c, box) => { const b = el('button', 'egg-boing', 'BOING'); box.appendChild(b); b.addEventListener('pointerdown', () => { b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); c.beep(150, 0.4, 'sine', 0.12); setTimeout(() => c.beep(300, 0.3, 'sine', 0.08), 120); }); });

  toy('meteor', false, (c) => { setInterval(() => { if (!c.alive() || Math.random() < 0.4) return; const m = el('button', 'egg-meteor', '🌠'); m.style.top = `${rand(2, 30)}%`; m.addEventListener('pointerdown', (e) => { c.burst(e.clientX, e.clientY, 24, true); c.ding(2093, 1); m.remove(); }); m.addEventListener('animationend', () => m.remove()); c.layer.appendChild(m); }, 5000); });

  toy('shaker', true, (c, box) => {
    const s = el('div', 'egg-shaker', '<i>🫙</i>' + '<b></b>'.repeat(14)); box.appendChild(s);
    const bits = [...s.querySelectorAll('b')].map((b, i) => { b.style.background = c.colors[i % c.colors.length]; return { b, x: rand(20, 80), y: rand(50, 85), vx: 0, vy: 0 }; });
    let lx = null; s.addEventListener('pointermove', (e) => { if (lx !== null) { const dx = e.clientX - lx; bits.forEach((o) => { o.vx += dx * 0.2 * rand(0.5, 1.5); o.vy -= Math.abs(dx) * 0.2 * rand(0.5, 1.5); }); if (Math.abs(dx) > 8) c.beep(rand(2500, 4000), 0.02, 'square', 0.02); } lx = e.clientX; });
    s.addEventListener('pointerleave', () => { lx = null; });
    c.loop(() => bits.forEach((o) => { o.vy += 0.4; o.vx *= 0.92; o.vy *= 0.92; o.x = Math.max(18, Math.min(82, o.x + o.vx)); o.y = Math.max(30, Math.min(85, o.y + o.vy)); o.b.style.left = `${o.x}%`; o.b.style.top = `${o.y}%`; }));
  });

  toy('heart', true, (c, box) => { const h = el('button', 'egg-heart', '💗'); box.appendChild(h); h.addEventListener('pointerdown', (e) => { h.classList.remove('beat'); void h.offsetWidth; h.classList.add('beat'); c.beep(80, 0.15, 'sine', 0.3); setTimeout(() => c.beep(70, 0.12, 'sine', 0.25), 180); for (let k = 0; k < 3; k++) { const m = el('i', 'egg-mini-heart', '💖'); const r = h.getBoundingClientRect(); m.style.cssText = `left:${r.left + r.width / 2 + rand(-30, 30)}px;top:${r.top}px`; c.layer.appendChild(m); setTimeout(() => m.remove(), 1500); } }); });

  // Which 5 games and 10 toys a theme's page has: always the same ones for the same theme
  const BOX_SPOTS = ['l1', 'r1', 'l2', 'r2', 'l3', 'r3', 'b1', 'b2'];
  window.QUIZ_EGG_GAMES = Object.fromEntries(Object.values(GAMES).map((g) => [g.id, { icon: g.icon, name: g.name, how: g.how }]));
  window.QUIZ_EGG_PICK = (theme) => {
    const r = seeded(hash(`egg:${theme}`));
    const games = shuffle(Object.keys(GAMES), r).slice(0, 5);
    const toys = [], boxes = [];
    for (const id of shuffle(Object.keys(TOYS), r)) { if (toys.length >= 10) break; if (TOYS[id].box) { if (boxes.length >= BOX_SPOTS.length) continue; boxes.push(id); } toys.push(id); }
    return { games, toys };
  };

  // Creatures that fly stay in the sky; the others walk on the ground
  const FLIERS = new Set(['🐝', '🦋', '🦉', '🐦', '🛸', '👻', '🦇', '🐞', '🪄', '🧚', '🐉', '🎈', '🚀']);
  const LURES = ['🐞', '🦋', '🐌', '🐝', '🦔', '🐸', '🦉', '🐿️', '🐢', '🦊', '🐙', '🦀', '🐧', '🐇', '📜', '🗝️', '🔮', '🎩', '🧭', '🪄'];

  window.QUIZ_EGG_TOYS = (page, kit) => {
    const pickSet = window.QUIZ_EGG_PICK(kit.theme || 'page');
    const play = (fn) => { try { fn(); } catch (e) { /* No sound */ } };
    const layer = el('div', 'egg-toys'), eco = el('div', 'egg-eco');
    // The landscape the creatures live on: two rolling hills and the theme's props along them
    const [back, front] = kit.ground && kit.ground.length >= 2 ? kit.ground : ['#1f5a3a', '#2c7a4e'];
    const LR = seeded(hash(`ground:${kit.theme}`)), hill = (base, amp, n) => { let d = `M0,100 L0,${base}`; for (let i = 0; i <= n; i++) d += ` Q${(i - 0.5) * 1000 / n},${base - amp * (0.4 + LR())} ${i * 1000 / n},${base}`; return `${d} L1000,100 Z`; };
    const props = (kit.props && kit.props.length ? kit.props : ['🌳', '🪨', '🌼']).map((pr, i, all) => `<i class="eg-prop" style="left:${(4 + (92 * i) / Math.max(1, all.length - 1) + rand(-3, 3, LR)).toFixed(1)}%;bottom:${rand(42, 62, LR).toFixed(0)}%;font-size:${rand(38, 60, LR).toFixed(0)}px">${pr}</i>`).join('');
    const ground = el('div', 'egg-ground', `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="${hill(38, 22, 4)}" fill="${back}"/><path d="${hill(60, 16, 6)}" fill="${front}"/></svg>${props}`);
    page.append(ground, layer, eco);
    const groundTop = () => innerHeight * 0.86;
    const keys = [], loops = [];
    const onKey = (e) => { if (!page.isConnected) { removeEventListener('keydown', onKey); return; } keys.forEach((f) => f(e.key)); };
    addEventListener('keydown', onKey);
    const c = {
      page, layer, colors: kit.colors && kit.colors.length ? kit.colors : ['#ffd166', '#7fdcff', '#ff6b6b', '#4cd98a'],
      symbols: kit.symbols && kit.symbols.length >= 6 ? kit.symbols : ['⭐', '🎈', '🍀', '💎', '🎵', '🌙'],
      drop: kit.drop || '⭐', words: kit.words && kit.words.length >= 3 ? kit.words : ['star', 'gift', 'snow', 'bell', 'party', 'quiz', 'magic', 'secret'],
      strings: kit.strings || [], alive: () => page.isConnected,
      beep: (f, d, type = 'triangle', v = 0.07) => play(() => kit.tone(f, 0, d, type, v)),
      ding: (f, d = 0.6) => play(() => kit.bell(f, 0, d)),
      buzz: () => play(() => kit.tone(140, 0.02, 0.35, 'sawtooth', 0.06)),
      key: (f) => keys.push(f),
      loop: (f) => loops.push(f),
      burst,
    };
    const frame = () => { if (!page.isConnected) return; loops.forEach((f) => { try { f(); } catch (e) { /* A broken toy stops alone */ } }); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);

    function burst(x, y, n = 16, big = false) {
      for (let i = 0; i < n; i++) {
        const s = el('i', 'egg-spark', Math.random() < 0.35 ? pick(c.symbols) : '');
        const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2), d = rand(60, big ? 260 : 150);
        s.style.cssText = `left:${x}px;top:${y}px;--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px;--c:${pick(c.colors)};--s:${rand(0.6, 1.4).toFixed(2)}`;
        layer.appendChild(s); setTimeout(() => s.remove(), 1100);
      }
    }
    page.addEventListener('pointerdown', (e) => { if (e.target !== page && !e.target.classList.contains('egg-toys')) return; burst(e.clientX, e.clientY); c.beep(pick(NOTES) / 2, 0.25, 'triangle', 0.08); });
    // Every string rings its own note
    c.strings.forEach((s, i) => s.addEventListener('pointerdown', () => c.ding(NOTES[i % NOTES.length], 1.2)));

    // The page's toys; the ones that need a spot get a corner of their own
    let spot = 0;
    pickSet.toys.forEach((id) => {
      const t = TOYS[id];
      let box = null;
      if (t.box) { box = el('div', `egg-spot ${BOX_SPOTS[spot++]}`); box.dataset.toy = id; page.appendChild(box); }
      try { t.build(c, box); } catch (e) { /* A broken toy is left out */ }
    });

    // The artifact, won by finishing all five of this page's games
    const art = kit.artifact || { icon: '🥚', name: 'The golden egg' };
    const gid = (g) => `game:${kit.theme}:${g}`, aid = `artifact:${kit.theme}`;
    const bar = el('div', 'egg-progress'); page.appendChild(bar);
    const progress = () => {
      bar.innerHTML = pickSet.games.map((g) => `<i class="${kit.has(gid(g)) ? 'on' : ''}">${kit.has(gid(g)) ? GAMES[g].icon : '?'}</i>`).join('')
        + `<span>${pickSet.games.filter((g) => kit.has(gid(g))).length} of 5 found</span>`;
      mini.hidden = !kit.has(aid);
    };
    function treasure() {
      if (!c.alive()) return;
      const g = el('div', 'egg-golden', `<div class="eg-rays"></div><div class="eg-artifact">${art.icon}</div><p><b>${art.name}</b><span>You solved every secret of this page. It is yours now.</span></p>`);
      page.appendChild(g);
      play(() => [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => kit.bell(f, 0.4 + i * 0.12, 1.4)));
      setTimeout(() => { if (!c.alive()) return; g.classList.add('open'); for (let k = 0; k < 4; k++) setTimeout(() => burst(innerWidth / 2 + rand(-200, 200), innerHeight / 2 + rand(-150, 50), 40, true), k * 250); }, 400);
      g.addEventListener('click', () => g.remove());
    }
    // Once won, the artifact stands on a pedestal on the ground, and shows itself again when clicked
    const mini = el('button', 'egg-gold-mini', `<span>${art.icon}</span><i class="eg-pedestal"></i>`); mini.title = art.name; mini.hidden = true; mini.addEventListener('click', treasure); page.appendChild(mini);
    const won = (g) => {
      if (!kit.unlock(gid(g))) return;
      const b = el('div', 'egg-banner', `<b>🏅 Secret found</b><span>${GAMES[g].name}</span>`);
      page.appendChild(b); setTimeout(() => b.remove(), 3200);
      play(() => [784, 988, 1175, 1568].forEach((f, i) => kit.bell(f, i * 0.09, 0.8)));
      burst(innerWidth / 2, innerHeight * 0.2, 36, true);
      lures[g] && lures[g].classList.add('solved');
      // The game's window closes once its secret is found
      setTimeout(() => { const card = built[g]; if (card && !card.hidden) { card.hidden = true; win.classList.remove('open'); } }, 1300);
      if (pickSet.games.every((x) => kit.has(gid(x))) && kit.unlock(aid)) setTimeout(treasure, 1500);
      progress();
    };

    // The hidden games: each waits behind a creature living in the scene
    const win = el('div', 'egg-window'); page.appendChild(win);
    const built = {};
    const openGame = (g) => {
      [...win.children].forEach((x) => { x.hidden = true; });
      if (!built[g]) {
        const card = el('section', 'egg-card', `<h4>${GAMES[g].icon} ${GAMES[g].name}<button class="egg-x" title="Close" aria-label="Close">✕</button></h4><p class="eg-how">${GAMES[g].how}</p>`);
        card.querySelector('.egg-x').addEventListener('click', () => { card.hidden = true; win.classList.remove('open'); });
        const body = el('div', 'eg-body'); card.appendChild(body); win.appendChild(card);
        try { GAMES[g].build(body, c, () => won(g)); } catch (e) { body.textContent = 'This game is resting.'; }
        built[g] = card;
      }
      built[g].hidden = false; win.classList.add('open');
      c.ding(1568, 0.4);
    };
    const R = seeded(hash(`lure:${kit.theme}`)), pool = shuffle(kit.lures && kit.lures.length >= 5 ? [...kit.lures, ...LURES] : LURES, R);
    const lures = {};
    pickSet.games.forEach((g, k) => {
      const kind = ['wander', 'peek', 'sleepy', 'wander', 'peek'][k], who = pool[k], flies = FLIERS.has(who);
      const l = el('button', `egg-lure ${kind}${flies ? ' flier' : ' walker'}`, `<span>${who}</span>`);
      l.title = '…?';
      if (kit.has(gid(g))) l.classList.add('solved');
      eco.appendChild(l); lures[g] = l;
      // Walkers keep to their own line on the grass; fliers roam the sky
      const lane = rand(0.02, 0.09) * innerHeight;
      const o = { x: rand(innerWidth * 0.12, innerWidth * 0.88), y: flies ? rand(innerHeight * 0.3, innerHeight * 0.7) : groundTop() + lane, a: rand(0, 6.28), dir: Math.random() < 0.5 ? -1 : 1, wait: 0, awake: kind !== 'sleepy', shown: kind !== 'peek' };
      if (kind === 'sleepy') {
        l.insertAdjacentHTML('beforeend', '<i class="zz">💤</i>');
        if (flies) { o.y = groundTop() + lane; l.classList.replace('flier', 'walker'); }
        let t = null;
        l.addEventListener('pointerenter', () => { t = setTimeout(() => { o.awake = true; l.classList.add('awake'); c.beep(880, 0.1); }, 1200); });
        l.addEventListener('pointerleave', () => clearTimeout(t));
      }
      if (kind === 'peek') {
        const east = k % 2 === 1;
        o.x = east ? innerWidth - 30 : 30; if (!flies) o.y = groundTop() + lane; l.classList.add(east ? 'east' : 'west');
        setInterval(() => { if (!c.alive()) return; o.shown = true; l.classList.add('out'); setTimeout(() => { o.shown = false; l.classList.remove('out'); }, 2600); }, 9000 + k * 1300);
      }
      l.addEventListener('click', () => { if (!o.awake || (kind === 'peek' && !o.shown)) { l.classList.remove('nope'); void l.offsetWidth; l.classList.add('nope'); return; } openGame(g); });
      c.loop(() => {
        const moving = kind === 'wander' || (kind === 'sleepy' && o.awake);
        if (moving && flies) {
          o.a += rand(-0.15, 0.15); o.x += Math.cos(o.a) * 0.8; o.y += Math.sin(o.a) * 0.5;
          if (o.x < 60 || o.x > innerWidth - 60) o.a = Math.PI - o.a; if (o.y < innerHeight * 0.25 || o.y > innerHeight * 0.75) o.a = -o.a;
          o.x = Math.min(innerWidth - 60, Math.max(60, o.x)); o.y = Math.min(innerHeight * 0.75, Math.max(innerHeight * 0.25, o.y)); o.dir = Math.cos(o.a) < 0 ? -1 : 1;
        } else if (moving) {
          // A walker strolls, stops to look around now and then, and turns at the edges
          if (o.wait > 0) { o.wait -= 1; l.classList.add('still'); } else {
            l.classList.remove('still'); o.x += o.dir * 0.9;
            if (o.x < 50 || o.x > innerWidth - 50) o.dir = -o.dir;
            if (Math.random() < 0.004) o.wait = int(60, 200);
            if (Math.random() < 0.002) o.dir = -o.dir;
          }
        }
        l.style.transform = `translate(${o.x.toFixed(0)}px, ${o.y.toFixed(0)}px)${kind !== 'peek' && o.dir < 0 ? ' scaleX(-1)' : ''}`;
      });
    });

    progress();
    return { openGame };
  };
})();
