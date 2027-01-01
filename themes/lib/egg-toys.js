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
  const btn = (html, cls = '') => el('button', `btn eg-b ${cls || 'eg-go'}`, html);

  // Games: build(body, ctx, win) fills the game's window; win() once it is solved
  const GAMES = {};
  const game = (id, icon, name, how, build) => { GAMES[id] = { id, icon, name, how, build }; };
  // Toys: build(ctx, box) adds something to play with; box is its spot on the grass or under the ceiling
  const TOYS = {};
  const toy = (id, spot, build) => { TOYS[id] = { id, box: spot, build }; };

  // ---- Games ----

  game('bubbles', '🫧', 'Bubble wrap', 'Pop every bubble', (b, c, win) => {
    const g = el('div', 'eg-bubbles'); b.appendChild(g);
    let down = false;
    const fill = () => { g.innerHTML = '<i></i>'.repeat(20); };
    const pop = (x) => { if (!x || x.classList.contains('popped')) return; x.classList.add('popped'); c.pop(); if (![...g.children].some((y) => !y.classList.contains('popped'))) { win(); setTimeout(() => { if (c.alive()) fill(); }, 1500); } };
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
      const f = el('div', 'eg-catch', '<div class="eg-hud"><b>0</b> / 12 · <span>30</span>s</div><div class="eg-basket"><i></i></div><button class="btn eg-quit">✕</button>');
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
    const g = el('div', 'eg-grid g4 eg-lights'); b.append(el('p', 'eg-note', 'A light flips its neighbours too.'), g);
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
        [...g.children].forEach((h) => { h.innerHTML = ''; h.classList.remove('up', 'bop'); });
        const left = Math.ceil((end - Date.now()) / 1000);
        if (left <= 0) { run = false; info.textContent = `Time! ${hits} bopped.`; return; }
        const h = pick([...g.children]); h.innerHTML = '<b class="mole"><i></i></b>'; h.classList.add('up');
        info.textContent = `${hits} of 8 · ${left}s`;
        setTimeout(tick, rand(550, 850));
      };
      g.onclick = (e) => { const h = e.target.closest('.eg-hole.up'); if (!h || !run) return; h.classList.remove('up'); h.classList.add('bop'); h.innerHTML = '<b class="mole hit"><i></i></b><span class="pow">✦</span>'; hits += 1; c.beep(300 + hits * 60, 0.08, 'square', 0.05); info.textContent = `${hits} of 8`; if (hits >= 8) { run = false; info.textContent = 'Bopped them all!'; win(); } };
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
    const g = el('div', 'eg-ttt'), info = el('p', 'eg-note', 'You are ✕.'); b.append(g, info);
    const X = '<svg viewBox="0 0 40 40"><path d="M10,10 L30,30 M30,10 L10,30"/></svg>', O = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="11"/></svg>';
    let s = [];
    const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const who = () => { for (const [a, d, e] of L) if (s[a] && s[a] === s[d] && s[a] === s[e]) return s[a]; return s.every(Boolean) ? 'draw' : null; };
    const draw = () => { g.innerHTML = s.map((v, i) => `<button class="${v ? `on ${v}` : ''}" data-i="${i}" aria-label="Square ${i + 1}">${v === 'x' ? X : v === 'o' ? O : ''}</button>`).join(''); };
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
    const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], face = (v) => Array.from({ length: 9 }, (_, i) => `<i${PIPS[v].includes(i) ? ' class="p"' : ''}></i>`).join('');
    const d = el('div', 'eg-dice', `<b class="eg-die">${face(0)}</b><b class="eg-die">${face(0)}</b>`), go = btn('Roll'), info = el('p', 'eg-note', '12 rolls left');
    b.append(d, go, info);
    const F = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅']; let left = 12, got = 0;
    go.addEventListener('click', () => {
      const a = int(0, 5), e = int(0, 5); left -= 1; const [da, de] = d.children; [da, de].forEach((x) => { x.classList.remove('roll'); void x.offsetWidth; x.classList.add('roll'); }); setTimeout(() => { da.innerHTML = face(a); de.innerHTML = face(e); d.classList.toggle('pair', a === e); }, 260); c.beep(rand(300, 600), 0.05, 'square', 0.04); void F;
      if (a === e) { got += 1; c.ding(1175); }
      info.textContent = `${got} doubles · ${left} rolls left`;
      if (got >= 3) { win(); info.textContent = 'Lucky you!'; left = 12; got = 0; } else if (!left) { info.textContent = 'Out of rolls. Again!'; left = 12; got = 0; }
    });
  });

  game('balloon', '🎈', 'Pump it', 'Pump the balloon into the green zone and let go, three times', (b, c, win) => {
    const zone = el('div', 'eg-pump', '<i class="eg-zone"></i><i class="eg-fill"></i>'), go = btn('Hold to pump'), info = el('p', 'eg-note', '0 of 3');
    const bal = el('div', 'eg-bal', balloonSvg(c.colors[0]));
    b.append(bal, zone, go, info);
    const fill = zone.querySelector('.eg-fill'); let v = 0, hold = false, got = 0, lo = 0.7;
    const setZone = () => { lo = rand(0.55, 0.78); zone.querySelector('.eg-zone').style.cssText = `left:${lo * 100}%;width:12%`; };
    const loop = () => { if (!c.alive() || !hold) return; v += 0.008; fill.style.width = `${Math.min(100, v * 100)}%`; bal.style.setProperty('--v', v.toFixed(3)); if (v >= 1) { hold = false; v = 0; fill.style.width = '0%'; bal.style.setProperty('--v', 0); got = 0; info.textContent = 'Pop! From the start.'; const r = bal.getBoundingClientRect(); c.burst(r.left + r.width / 2, r.top + r.height * 0.3, 20); c.pop(true); return; } requestAnimationFrame(loop); };
    go.addEventListener('pointerdown', () => { hold = true; requestAnimationFrame(loop); });
    const up = () => { if (!hold) return; hold = false; if (v >= lo && v <= lo + 0.12) { got += 1; c.ding(900 + got * 150); info.textContent = `${got} of 3`; if (got >= 3) { win(); got = 0; } } else { info.textContent = `Missed · ${got} of 3`; c.beep(300, 0.1); } v = 0; fill.style.width = '0%'; bal.style.setProperty('--v', 0); setZone(); };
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
    const draw = () => { g.innerHTML = walls.map((w, i) => `<i class="${i === me ? 'me' : i === N * N - 1 ? 'goal' : ''}" style="border-width:${w.map((v) => v ? 2 : 0).join('px ')}px" data-i="${i}">${i === me ? '<b class="eg-me"></b>' : i === N * N - 1 ? '<b class="eg-goal">✦</b>' : ''}</i>`).join(''); };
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
    const deal = () => { word = pick(c.words).toUpperCase(); got = ''; let s = word; while (s === word && word.length > 1) s = shuffle([...word]).join(''); letters.innerHTML = [...s].map((l, i) => `<button class="eg-letter" data-i="${i}">${l}</button>`).join(''); shown.textContent = '_ '.repeat(word.length).trim(); };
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
    const jar = el('div', 'eg-jar', `<i class="eg-fill" style="--c:${c.colors[0]}"></i><i class="lid"></i>`), pad = btn(`${c.drop} Click!`, 'eg-react'), info = el('p', 'eg-note', 'The first click starts the clock.');
    b.append(jar, pad, info);
    let n = 0, end = 0;
    pad.addEventListener('pointerdown', () => {
      if (!end || Date.now() > end) { n = 0; end = Date.now() + 8000; }
      n += 1; jar.querySelector('.eg-fill').style.height = `${Math.min(100, n / 40 * 100)}%`; c.beep(300 + n * 15, 0.03, 'square', 0.03);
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
    const draw = (show) => { box.innerHTML = [0, 1, 2].map((k) => `<button class="eg-cup${show ? ' lift' : ''}" data-k="${k}" style="left:${pos[k] * 33 + 5}%;--c:${c.colors[0]}" aria-label="Cup ${k + 1}">${k === ball ? `<i>${c.drop}</i>` : ''}<b></b></button>`).join(''); };
    go.addEventListener('click', () => {
      ready = false; ball = int(0, 2); draw(true);
      let n = 0; setTimeout(function swap() { if (!c.alive()) return; const [x, y] = shuffle([0, 1, 2]).slice(0, 2); [pos[x], pos[y]] = [pos[y], pos[x]]; box.querySelectorAll('.eg-cup').forEach((cup) => { cup.style.left = `${pos[+cup.dataset.k] * 33 + 5}%`; cup.classList.remove('lift'); }); c.beep(rand(250, 350), 0.04, 'triangle', 0.04); n += 1; if (n < 7) setTimeout(swap, 380); else ready = true; }, 900);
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
    const N = 10, g = el('div', 'eg-snake'), pad = el('div', 'eg-dpad', [['↑', 1, 'up'], ['←', 0, 'left'], ['↓', 2, 'down'], ['→', 3, 'right']].map(([a, i, k]) => `<button class="btn eg-b ${k}" data-d="${i}" aria-label="${k}">${a}</button>`).join('')), go = btn('▶ Play'), info = el('p', 'eg-note', 'Swipe on the board, or use the arrows or the arrow keys.');
    b.append(g, pad, go, info);
    let body, dir, food, iv = null, eaten = 0;
    const D = [[-1, 0], [0, -1], [0, 1], [1, 0]];
    const draw = () => { g.innerHTML = Array.from({ length: N * N }, (_, i) => `<i class="${body.includes(i) ? 'on' : ''}${i === body[0] ? ' head' : ''}${i === food ? ' food' : ''}">${i === food ? c.drop : ''}</i>`).join(''); };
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
    // A swipe on the board turns the snake the way the finger went; it turns as soon as the swipe is clear
    let sw = null;
    g.addEventListener('pointerdown', (e) => { sw = { x: e.clientX, y: e.clientY }; try { g.setPointerCapture(e.pointerId); } catch (err) { /* Released */ } });
    g.addEventListener('pointermove', (e) => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 0) : (dy > 0 ? 2 : 1)); sw = { x: e.clientX, y: e.clientY }; });
    const swEnd = () => { sw = null; }; g.addEventListener('pointerup', swEnd); g.addEventListener('pointercancel', swEnd);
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
      box.innerHTML = `<span class="eg-mouth" style="--c:${c.colors[2 % c.colors.length]}"><i class="eye"></i><i class="eye r"></i><i class="maw"></i></span>` + Array.from({ length: 5 }, (_, i) => `<span class="eg-treat" style="left:${8 + i * 18}%;top:78%">${c.drop}</span>`).join('');
      box.querySelectorAll('.eg-treat').forEach((t) => {
        t.addEventListener('pointerdown', (e) => {
          e.preventDefault(); t.setPointerCapture(e.pointerId); const r = box.getBoundingClientRect();
          const mv = (ev) => { t.style.left = `${ev.clientX - r.left - 14}px`; t.style.top = `${ev.clientY - r.top - 14}px`; };
          const up = () => { t.removeEventListener('pointermove', mv); t.removeEventListener('pointerup', up); const m = box.querySelector('.eg-mouth').getBoundingClientRect(), q = t.getBoundingClientRect(); if (Math.abs(q.x - m.x) < 50 && Math.abs(q.y - m.y) < 50) { t.remove(); fed += 1; const mo = box.querySelector('.eg-mouth'); mo.classList.remove('chomp'); void mo.offsetWidth; mo.classList.add('chomp'); c.ding(900 + fed * 100); info.textContent = `${fed} of 5`; if (fed >= 5) { box.querySelector('.eg-mouth').classList.add('happy'); win(); fed = 0; setTimeout(() => { if (c.alive()) deal(); }, 1800); } } };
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
        const bl = el('button', 'eg-balloon', balloonSvg(pick(c.colors))); bl.style.left = `${rand(5, 85)}%`; bl.style.animationDuration = `${rand(2.4, 3.6)}s`; box.appendChild(bl);
        bl.addEventListener('animationend', () => { if (bl.isConnected) { bl.remove(); lost += 1; info.textContent = `${pop} popped · ${lost} away`; if (lost >= 5) { run = false; info.textContent = 'Five got away. Again!'; } } });
        bl.addEventListener('pointerdown', (e) => { c.burst(e.clientX, e.clientY, 10); bl.remove(); pop += 1; c.pop(true); info.textContent = `${pop} popped · ${lost} away`; if (pop >= 12) { run = false; win(); info.textContent = 'Pop star!'; } });
        setTimeout(spawn, rand(450, 800));
      };
      spawn();
    });
  });

  game('fishing', '🎣', 'Gone fishing', 'Catch three fish', (b, c, win) => {
    const pond = el('div', 'eg-pond', `<i class="eg-waves"></i><svg class="eg-hook" viewBox="0 0 30 120"><path d="M15,0 L15,96" stroke="rgba(255,255,255,0.7)" stroke-width="1.2"/><path d="M15,96 L15,108 Q15,116 9,116 Q3,116 3,110" fill="none" stroke="#d9dde4" stroke-width="2.4" stroke-linecap="round"/><circle cx="15" cy="70" r="5" fill="#ff4d4d"/><path d="M10,70 L20,70" stroke="#fff" stroke-width="2"/></svg><i class="eg-fish" style="--a:${c.colors[1] || '#ff8a3d'}"><u></u></i>`), go = btn('Cast'), info = el('p', 'eg-note', 'Cast when a fish swims under the hook.');
    b.append(pond, go, info);
    const fish = pond.querySelector('.eg-fish'); let fx = 0, v = 1.2, got = 0;
    const loop = () => { if (!c.alive()) return; fx += v; if (fx > 92 || fx < 0) { v = -v; fish.style.scale = v > 0 ? '1 1' : '-1 1'; } fish.style.left = `${fx}%`; requestAnimationFrame(loop); };
    go.addEventListener('click', () => { pond.classList.remove('cast'); void pond.offsetWidth; pond.classList.add('cast'); if (Math.abs(fx - 46) < 8) { got += 1; c.ding(1047 + got * 100); info.textContent = `Caught! ${got} of 3`; v = (Math.abs(v) + 0.5) * (Math.random() < 0.5 ? 1 : -1); if (got >= 3) { win(); got = 0; v = 1.2; } fish.style.scale = v > 0 ? '1 1' : '-1 1'; } else { c.beep(220, 0.12); info.textContent = `Splash! ${got} of 3`; } });
    requestAnimationFrame(loop);
  });

  // ---- Toys ----
  // Each toy either roams the page, stands on the grass ('ground') or hangs from a cord ('hang')
  const sphere = (c, cls = '') => `<b class="eg-sphere ${cls}" style="--c:${c}"></b>`;
  const onGround = () => innerHeight * 0.9;
  const free = (c, e) => e.target === c.page || e.target.classList.contains('egg-toys');

  toy('balls', false, (c) => {
    const R = 26, balls = c.colors.slice(0, 4).map((col, i) => { const b = el('i', 'egg-ball-toy', sphere(col)); c.layer.appendChild(b); return { b, x: innerWidth * (0.36 + i * 0.09), y: innerHeight * 0.6, vx: rand(-3, 3), vy: rand(-6, -2), held: false, px: 0, py: 0, spin: 0 }; });
    balls.forEach((o) => { o.b.addEventListener('pointerdown', (e) => { e.stopPropagation(); o.held = true; o.b.setPointerCapture(e.pointerId); o.px = e.clientX; o.py = e.clientY; c.beep(rand(500, 800), 0.08, 'sine', 0.06); }); o.b.addEventListener('pointermove', (e) => { if (!o.held) return; o.vx = e.clientX - o.px; o.vy = e.clientY - o.py; o.x = e.clientX; o.y = e.clientY; o.px = e.clientX; o.py = e.clientY; }); o.b.addEventListener('pointerup', () => { o.held = false; }); });
    c.loop(() => balls.forEach((o) => {
      const floor = onGround();
      if (!o.held) { o.vy += 0.5; o.vx *= 0.995; o.x += o.vx; o.y += o.vy; if (o.x < R) { o.x = R; o.vx = -o.vx * 0.8; } if (o.x > innerWidth - R) { o.x = innerWidth - R; o.vx = -o.vx * 0.8; } if (o.y > floor - R) { o.y = floor - R; if (Math.abs(o.vy) > 4) c.beep(rand(180, 320), 0.06, 'sine', Math.min(0.08, Math.abs(o.vy) / 200)); o.vy = -o.vy * 0.72; o.vx *= 0.94; } if (o.y < R) { o.y = R; o.vy = -o.vy * 0.8; } }
      o.spin += o.vx * 2;
      // Squashed a little when it hits the grass, with its shadow below
      const sq = o.y > floor - R - 2 && Math.abs(o.vy) > 1 ? 0.86 : 1, h = Math.max(0, floor - o.y - R);
      o.b.style.transform = `translate(${(o.x - R).toFixed(1)}px, ${(o.y - R).toFixed(1)}px)`;
      o.b.firstChild.style.transform = `rotate(${o.spin.toFixed(0)}deg) scale(${(2 - sq).toFixed(2)}, ${sq})`;
      o.b.style.setProperty('--sh', `${(h + R * 0.95).toFixed(0)}px`); o.b.style.setProperty('--so', Math.max(0.1, 0.55 - h / 600).toFixed(2));
    }));
  });

  toy('trail', false, (c) => { let last = 0; c.page.addEventListener('pointermove', (e) => { const t = performance.now(); if (t - last < 30) return; last = t; const s = el('i', 'egg-trail'); s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--c:${pick(c.colors)}`; c.layer.appendChild(s); setTimeout(() => s.remove(), 700); }); });

  toy('fireflies', false, (c) => {
    const fl = Array.from({ length: 14 }, () => { const f = el('i', 'egg-fly'); f.style.setProperty('--c', pick(c.colors)); c.layer.appendChild(f); return { f, x: rand(0, innerWidth), y: rand(innerHeight * 0.3, innerHeight * 0.9), a: rand(0, 6.28) }; });
    let mx = -999, my = -999; c.page.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });
    c.loop(() => fl.forEach((o) => { o.a += rand(-0.3, 0.3); o.x += Math.cos(o.a) * 0.8; o.y += Math.sin(o.a) * 0.6; const d = Math.hypot(o.x - mx, o.y - my); if (d < 120) { o.x += (o.x - mx) / d * 4; o.y += (o.y - my) / d * 4; } o.x = (o.x + innerWidth) % innerWidth; o.y = Math.min(innerHeight * 0.95, Math.max(innerHeight * 0.2, o.y)); o.f.style.transform = `translate(${o.x}px, ${o.y}px)`; }));
  });

  // A koi pond in the grass; a tap scares the fish
  toy('fish', 'ground', (c, box) => {
    const KOI = [['#ff7a2f', '#fff3e6'], ['#fff3e6', '#ff4d2e'], ['#ffb02e', '#2b2b2b']];
    const p = el('div', 'egg-pond', `<i class="water"></i>${KOI.map(([a, b]) => `<i class="koi" style="--a:${a};--b:${b}"><u></u></i>`).join('')}<i class="lily"></i><i class="lily l2"></i><i class="ripple"></i>`);
    box.appendChild(p);
    const fish = [...p.querySelectorAll('.koi')].map((f, i) => ({ f, t: i * 2.1, v: 0.012 + i * 0.003 }));
    let boost = 0;
    p.addEventListener('pointerdown', (e) => { boost = 6; const r = p.getBoundingClientRect(), rp = p.querySelector('.ripple'); rp.style.left = `${e.clientX - r.left}px`; rp.style.top = `${e.clientY - r.top}px`; rp.classList.remove('go'); void rp.offsetWidth; rp.classList.add('go'); c.beep(rand(300, 420), 0.18, 'sine', 0.06); });
    c.loop(() => { boost *= 0.97; fish.forEach((o, i) => { o.t += o.v * (1 + boost); const rx = 70 - i * 14, ry = 16 - i * 3, x = Math.cos(o.t) * rx, y = Math.sin(o.t) * ry, a = Math.atan2(Math.cos(o.t) * ry, -Math.sin(o.t) * rx); o.f.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(a * 180 / Math.PI).toFixed(0)}deg)`; }); });
  });

  toy('risingbubbles', false, (c) => { const id = setInterval(() => { if (!c.alive()) { clearInterval(id); return; } const b = el('i', 'egg-rise'); b.style.left = `${rand(2, 98)}%`; b.style.setProperty('--s', `${rand(10, 34)}px`); b.style.animationDuration = `${rand(6, 12)}s`; b.addEventListener('pointerenter', () => { b.classList.add('pop'); c.beep(rand(1200, 2000), 0.04, 'sine', 0.05); setTimeout(() => b.remove(), 200); }); b.addEventListener('animationend', () => b.remove()); c.layer.appendChild(b); }, 900); });

  // A jelly on a plate
  toy('jelly', 'ground', (c, box) => { const w = el('div', 'egg-jelly-wrap', `<button class="egg-jelly" style="--c:${c.colors[0]}" aria-label="Jelly"><i></i></button><i class="plate"></i>`); box.appendChild(w); const j = w.firstChild; j.addEventListener('pointerdown', () => { j.classList.remove('wob'); void j.offsetWidth; j.classList.add('wob'); c.beep(rand(180, 260), 0.25, 'sine', 0.1); }); });

  // Newton's cradle on its frame
  toy('cradle', 'ground', (c, box) => {
    const w = el('div', 'egg-cradle', `<i class="base"></i><i class="post"></i><i class="post r"></i><i class="bar"></i><div class="balls">${'<i></i>'.repeat(5)}</div>`); box.appendChild(w);
    const bs = [...w.querySelectorAll('.balls i')]; let run = false;
    w.addEventListener('pointerdown', () => { if (run) return; run = true; let k = 0; const swing = () => { if (!c.alive()) return; const end = k % 2 ? bs[4] : bs[0]; end.classList.add(k % 2 ? 'right' : 'left'); setTimeout(() => { end.classList.remove('left', 'right'); c.beep(1800, 0.03, 'sine', 0.05); k += 1; if (k < 12) setTimeout(swing, 330); else run = false; }, 330); }; swing(); });
  });

  // A paper pinwheel on a stick: drag it round, or sweep past it to blow
  toy('spinner', 'ground', (c, box) => {
    const blades = [0, 90, 180, 270].map((a, i) => `<g transform="rotate(${a})"><path d="M0,0 L0,-56 Q26,-52 32,-24 Z" fill="${c.colors[i % c.colors.length]}"/><path d="M0,0 L0,-56 L14,-30 Z" fill="rgba(255,255,255,0.35)"/></g>`).join('');
    const s = el('div', 'egg-pin', `<svg class="wheel" viewBox="-64 -64 128 128">${blades}<circle r="6" fill="#f4f1e8"/><circle r="2.5" fill="#9a8a6a"/></svg><i class="stick"></i>`); box.appendChild(s);
    const wheel = s.querySelector('.wheel');
    let a = 0, v = 1.2, last = null, lx = null, ly = null;
    const centre = () => { const r = wheel.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    wheel.addEventListener('pointerdown', (e) => { wheel.setPointerCapture(e.pointerId); const [x, y] = centre(); last = Math.atan2(e.clientY - y, e.clientX - x); });
    wheel.addEventListener('pointermove', (e) => { if (last === null) return; const [x, y] = centre(), t = Math.atan2(e.clientY - y, e.clientX - x); let d = t - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; v = d * 180 / Math.PI; last = t; });
    wheel.addEventListener('pointerup', () => { last = null; });
    s.addEventListener('pointermove', (e) => { if (last !== null) return; if (lx !== null) v += Math.min(4, Math.hypot(e.clientX - lx, e.clientY - ly) * 0.06); lx = e.clientX; ly = e.clientY; });
    s.addEventListener('pointerleave', () => { lx = null; });
    let tick = 0;
    c.loop(() => { a += v; v = last === null ? Math.max(0.4, v * 0.99) : v * 0.6; wheel.style.transform = `rotate(${a.toFixed(1)}deg)`; if (v > 6 && tick++ % 6 === 0) c.beep(rand(2600, 3200), 0.01, 'square', 0.015); });
  });

  // A lamp hanging from the ceiling: pull it to dim the room, and it lights the way
  toy('lamp', 'hang', (c, box) => {
    const l = el('button', 'egg-lamp', `<svg viewBox="0 0 90 80"><rect x="39" y="0" width="12" height="10" rx="2" fill="#2d2a26"/><path d="M12,46 Q12,10 45,10 Q78,10 78,46 Z" fill="${c.colors[0]}"/><path d="M20,40 Q22,18 40,14" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-linecap="round"/><ellipse cx="45" cy="46" rx="33" ry="5" fill="rgba(0,0,0,0.35)"/><circle class="bulb" cx="45" cy="52" r="10"/></svg><i class="cone"></i>`);
    l.setAttribute('aria-label', 'Lamp'); box.appendChild(l);
    l.addEventListener('click', () => { const dark = c.page.classList.toggle('egg-dark'); l.classList.toggle('lit', dark); c.beep(dark ? 300 : 600, 0.05, 'square', 0.05); box.classList.remove('pull'); void box.offsetWidth; box.classList.add('pull'); });
  });

  toy('rain', false, (c) => {
    let pour = null;
    c.page.addEventListener('dblclick', (e) => { if (!free(c, e)) return; clearInterval(pour); let n = 0; pour = setInterval(() => { if (!c.alive() || n++ > 50) { clearInterval(pour); return; } const d = el('i', 'egg-rain'); d.style.cssText = `left:${rand(0, 100)}%;--c:${pick(c.colors)};--r:${int(-360, 360)}deg;--x:${rand(-8, 8).toFixed(1)}vw;animation-duration:${rand(2.4, 4).toFixed(1)}s`; d.addEventListener('animationend', () => d.remove()); c.layer.appendChild(d); }, 50); });
  });

  toy('paint', false, (c) => {
    const cv = el('canvas', 'egg-paint'); c.layer.prepend(cv); cv.width = innerWidth; cv.height = innerHeight; const x = cv.getContext('2d');
    let down = false, px = 0, py = 0, hue = 0;
    c.page.addEventListener('pointerdown', (e) => { if (!free(c, e)) return; down = true; px = e.clientX; py = e.clientY; });
    c.page.addEventListener('pointermove', (e) => { if (!down) return; hue = (hue + 4) % 360; x.strokeStyle = `hsl(${hue} 90% 65%)`; x.lineWidth = 6; x.lineCap = 'round'; x.shadowColor = x.strokeStyle; x.shadowBlur = 12; x.beginPath(); x.moveTo(px, py); x.lineTo(e.clientX, e.clientY); x.stroke(); px = e.clientX; py = e.clientY; });
    addEventListener('pointerup', () => { down = false; });
    c.loop(() => { x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.02)'; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over'; });
  });

  // Glowing beads resting on the grass that gather round a held press
  toy('magnets', false, (c) => {
    const ms = Array.from({ length: 7 }, (_, i) => { const m = el('i', 'egg-magnet', sphere(c.colors[i % c.colors.length])); c.layer.appendChild(m); const hx = rand(innerWidth * 0.3, innerWidth * 0.7); return { m, x: hx, y: onGround(), hx }; });
    let hold = false, mx = 0, my = 0;
    c.page.addEventListener('pointerdown', (e) => { if (!free(c, e)) return; hold = true; mx = e.clientX; my = e.clientY; });
    c.page.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });
    addEventListener('pointerup', () => { hold = false; });
    c.loop(() => ms.forEach((o, i) => { const tx = hold ? mx + Math.cos(i * 0.9 + performance.now() / 400) * 36 : o.hx, ty = hold ? my + Math.sin(i * 0.9 + performance.now() / 400) * 36 : onGround() - 10; o.x += (tx - o.x) * (hold ? 0.08 : 0.03); o.y += (ty - o.y) * (hold ? 0.08 : 0.05); o.m.style.transform = `translate(${o.x.toFixed(0)}px, ${o.y.toFixed(0)}px)`; }));
  });

  const balloonSvg = (col) => `<svg viewBox="0 0 60 120"><path d="M30,74 Q26,92 32,104 Q36,112 30,120" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/><path d="M30,4 C46,4 56,18 56,34 C56,54 42,70 30,72 C18,70 4,54 4,34 C4,18 14,4 30,4 Z" fill="${col}"/><path d="M27,72 L33,72 L31,77 L29,77 Z" fill="${col}"/><ellipse cx="19" cy="24" rx="5" ry="10" fill="rgba(255,255,255,0.45)" transform="rotate(-20 19 24)"/></svg>`;
  toy('balloons', false, (c) => { const id = setInterval(() => { if (!c.alive()) { clearInterval(id); return; } const b = el('button', 'egg-floaty', balloonSvg(pick(c.colors))); b.setAttribute('aria-label', 'Balloon'); b.style.left = `${rand(4, 94)}%`; b.style.animationDuration = `${rand(11, 17)}s`; b.addEventListener('pointerdown', (e) => { c.burst(e.clientX, e.clientY, 14); c.pop(true); b.remove(); }); b.addEventListener('animationend', () => b.remove()); c.layer.appendChild(b); }, 2600); });

  toy('dominoes', 'ground', (c, box) => { const d = el('div', 'egg-dominoes', '<i></i>'.repeat(9)); box.appendChild(d); let busy = false; d.addEventListener('click', () => { if (busy) return; busy = true; [...d.children].forEach((x, i) => setTimeout(() => { x.classList.add('fall'); c.beep(1500 - i * 80, 0.03, 'square', 0.04); }, i * 110)); setTimeout(() => { [...d.children].forEach((x, i) => setTimeout(() => x.classList.remove('fall'), (8 - i) * 60)); setTimeout(() => { busy = false; }, 700); }, 2600); }); });

  // A toy piano on little legs
  toy('piano', 'ground', (c, box) => { const N = [523, 587, 659, 698, 784, 880, 988, 1047]; const p = el('div', 'egg-piano', `<div class="body" style="--c:${c.colors[0]}"><div class="keys">${N.map((f, i) => `<button data-f="${f}" style="--c:${c.colors[i % c.colors.length]}" aria-label="Key ${i + 1}"></button>`).join('')}${[0, 1, 3, 4, 5].map((k) => `<i style="left:${((k + 1) * 12.5).toFixed(1)}%"></i>`).join('')}</div></div><i class="leg"></i><i class="leg r"></i>`); box.appendChild(p); const hit = (e) => { const k = e.target.closest('[data-f]'); if (!k) return; c.sound('piano', +k.dataset.f, () => c.ding(+k.dataset.f, 0.6)); k.classList.add('on'); setTimeout(() => k.classList.remove('on'), 150); }; p.addEventListener('pointerdown', hit); p.addEventListener('pointerover', (e) => { if (e.buttons === 1) hit(e); }); });

  toy('swirl', false, (c) => {
    const ps = Array.from({ length: 46 }, () => { const p = el('i', 'egg-flake'); p.style.setProperty('--s', rand(0.5, 1.4).toFixed(2)); c.layer.appendChild(p); return { p, x: rand(0, innerWidth), y: rand(0, innerHeight), vx: 0, vy: rand(0.3, 1) }; });
    let lx = 0, ly = 0;
    c.page.addEventListener('pointermove', (e) => { const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; ps.forEach((o) => { const d = Math.hypot(o.x - e.clientX, o.y - e.clientY); if (d < 160) { o.vx += dx * 0.05; o.vy += dy * 0.05; } }); });
    c.loop(() => ps.forEach((o) => { o.vx *= 0.96; o.vy = o.vy * 0.96 + 0.03; o.x += o.vx; o.y += o.vy; if (o.y > onGround()) { o.y = -10; o.x = rand(0, innerWidth); } o.x = (o.x + innerWidth) % innerWidth; o.p.style.transform = `translate(${o.x.toFixed(0)}px, ${o.y.toFixed(0)}px)`; }));
  });

  toy('constellation', false, (c) => {
    const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'egg-stars'); c.layer.prepend(sv);
    let last = null, n = 0;
    c.page.addEventListener('contextmenu', (e) => e.preventDefault());
    c.page.addEventListener('pointerdown', (e) => { if (e.button !== 2 && !e.altKey) return; const s = document.createElementNS(sv.namespaceURI, 'circle'); s.setAttribute('cx', e.clientX); s.setAttribute('cy', e.clientY); s.setAttribute('r', 4); sv.appendChild(s); if (last) { const l = document.createElementNS(sv.namespaceURI, 'line'); l.setAttribute('x1', last[0]); l.setAttribute('y1', last[1]); l.setAttribute('x2', e.clientX); l.setAttribute('y2', e.clientY); sv.prepend(l); } last = [e.clientX, e.clientY]; c.ding(NOTES[n++ % NOTES.length], 0.5); });
  });

  toy('kaleido', false, (c) => { c.page.addEventListener('pointerdown', (e) => { if (!free(c, e)) return; const col = pick(c.colors); for (let k = 0; k < 8; k++) { const p = el('i', 'egg-kal', '✦'); p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--r:${k * 45}deg;color:${col}`; c.layer.appendChild(p); setTimeout(() => p.remove(), 1200); } }); });

  // A mobile of glossy spheres hanging from the ceiling, swinging on its threads
  toy('orbit', 'hang', (c, box) => {
    const arms = [[-46, 46, 30], [0, 78, 38], [46, 34, 26]];
    const o = el('div', 'egg-mobile', `<i class="bar"></i>${arms.map(([x, l, s], i) => `<i class="arm" style="left:calc(50% + ${x}px);height:${l}px"><b class="eg-sphere" style="--c:${c.colors[(i + 1) % c.colors.length]};width:${s}px;height:${s}px"></b></i>`).join('')}`);
    box.appendChild(o);
    const ps = [...o.querySelectorAll('.arm')].map((a, i) => ({ a, t: i * 1.7, amp: 4 }));
    o.addEventListener('pointerdown', () => { ps.forEach((p) => { p.amp = 26; }); c.ding(NOTES[int(4, 10)], 0.9); });
    c.loop(() => ps.forEach((p, i) => { p.t += 0.03 + i * 0.006; p.amp += (4 - p.amp) * 0.006; p.a.style.transform = `rotate(${(Math.sin(p.t) * p.amp).toFixed(2)}deg)`; }));
  });

  // Soft clouds drifting by; they can be dragged
  toy('clouds', false, (c) => {
    const sky = c.page.querySelector('.egg-scene .eg-sky') || c.layer; const cs = Array.from({ length: 4 }, () => { const k = el('i', 'egg-cloud', '<b></b><b></b><b></b>'); k.style.setProperty('--s', rand(0.7, 1.3).toFixed(2)); sky.appendChild(k); return { k, x: rand(0, innerWidth), y: rand(innerHeight * 0.14, innerHeight * 0.42), v: rand(0.12, 0.35), held: false }; });
    cs.forEach((o) => { o.k.addEventListener('pointerdown', (e) => { e.stopPropagation(); o.held = true; o.k.setPointerCapture(e.pointerId); }); o.k.addEventListener('pointermove', (e) => { if (o.held) { o.x = e.clientX - 60; o.y = e.clientY - 30; } }); o.k.addEventListener('pointerup', () => { o.held = false; c.beep(400, 0.3, 'sine', 0.04); }); });
    c.loop(() => cs.forEach((o) => { if (!o.held) o.x += o.v; if (o.x > innerWidth + 40) o.x = -220; o.k.style.transform = `translate(${o.x.toFixed(0)}px, ${o.y.toFixed(0)}px)`; }));
  });

  // A jack-in-the-box: pull the head up or push it down and let go
  toy('spring', 'ground', (c, box) => {
    const s = el('div', 'egg-jack', `<svg class="coil" viewBox="0 0 60 200" preserveAspectRatio="none"><path/></svg><b class="head" style="--c:${c.colors[1] || c.colors[0]}"><i class="eye"></i><i class="eye r"></i><i class="smile"></i><i class="hat" style="--h:${c.colors[0]}"></i></b><i class="lid" style="--c:${c.colors[0]}"></i><i class="box" style="--c:${c.colors[0]}"></i>`); box.appendChild(s);
    const head = s.querySelector('.head'), path = s.querySelector('path'); const REST = 70; let L = REST, v = 0, held = false, oy = 0;
    head.addEventListener('pointerdown', (e) => { held = true; head.setPointerCapture(e.pointerId); oy = e.clientY + L; c.beep(500, 0.05, 'sine', 0.04); });
    head.addEventListener('pointermove', (e) => { if (held) L = Math.max(16, Math.min(150, oy - e.clientY)); });
    head.addEventListener('pointerup', () => { held = false; c.beep(250 + Math.abs(L - REST) * 5, 0.25, 'sine', 0.07); });
    c.loop(() => { if (!held) { v += (REST - L) * 0.09; v *= 0.9; L += v; } const n = 14, pts = Array.from({ length: n + 1 }, (_, i) => `${i ? 'L' : 'M'}${i && i < n ? (i % 2 ? 52 : 8) : 30},${(200 - (i / n) * 200).toFixed(1)}`).join(''); path.setAttribute('d', pts); s.style.setProperty('--L', `${L.toFixed(1)}px`); head.style.transform = `translate(-50%, ${(-L).toFixed(1)}px) rotate(${(v * 1.5).toFixed(1)}deg)`; });
  });

  // Flowers grow from the grass where it is clicked
  const flowerSvg = (col, kind) => `<svg viewBox="0 0 60 110"><path d="M30,110 Q26,80 30,44" fill="none" stroke="#4f8a3a" stroke-width="3"/><path d="M29,86 Q14,76 12,64 Q24,66 29,80" fill="#5aa043"/><path d="M30,74 Q44,64 48,52 Q36,56 30,70" fill="#5aa043"/><g transform="translate(30 36)">${Array.from({ length: kind ? 5 : 8 }, (_, i) => `<ellipse rx="${kind ? 9 : 5.5}" ry="${kind ? 14 : 15}" cy="${kind ? -11 : -13}" fill="${col}" transform="rotate(${i * (kind ? 72 : 45)})"/>`).join('')}<circle r="${kind ? 7 : 6}" fill="#ffd34d"/><circle r="${kind ? 3 : 2.5}" fill="#c98a1a"/></g></svg>`;
  toy('garden', false, (c) => { c.page.addEventListener('pointerdown', (e) => { if (e.clientY < innerHeight * 0.82 || !free(c, e)) return; const f = el('i', 'egg-flower', flowerSvg(pick(c.colors), int(0, 1))); f.style.left = `${e.clientX}px`; f.style.top = `${e.clientY}px`; f.style.setProperty('--s', rand(0.8, 1.2).toFixed(2)); c.layer.appendChild(f); c.ding(pick(NOTES), 0.4); setTimeout(() => f.classList.add('wilt'), 9000); setTimeout(() => f.remove(), 10000); }); });

  // A confetti cannon on wheels
  toy('cannon', 'ground', (c, box) => {
    const k = el('button', 'egg-cannon', `<svg viewBox="0 0 130 100"><g class="barrel"><rect x="36" y="44" width="78" height="26" rx="10" fill="${c.colors[0]}"/><rect x="104" y="40" width="14" height="34" rx="4" fill="#2d2a26"/><rect x="58" y="44" width="8" height="26" fill="rgba(255,255,255,0.3)"/><rect x="80" y="44" width="8" height="26" fill="rgba(255,255,255,0.3)"/><rect x="40" y="48" width="70" height="6" rx="3" fill="rgba(255,255,255,0.25)"/></g><circle cx="48" cy="78" r="18" fill="#5a3b22"/><circle cx="48" cy="78" r="12" fill="none" stroke="#8a6038" stroke-width="3"/><circle cx="48" cy="78" r="4" fill="#d9b26a"/><path d="M10,96 L120,96" stroke="rgba(0,0,0,0.25)" stroke-width="4" stroke-linecap="round"/></svg>`);
    k.setAttribute('aria-label', 'Confetti cannon'); box.appendChild(k);
    k.addEventListener('click', () => { const r = k.getBoundingClientRect(); c.burst(r.left + r.width * 0.84, r.top + r.height * 0.06, 44, true); c.beep(200, 0.3, 'sawtooth', 0.05); k.classList.remove('kick'); void k.offsetWidth; k.classList.add('kick'); });
  });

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
      const floor = Math.min(H - 1, Math.floor(onGround() / 6));
      for (let y = floor - 1; y >= 0; y--) for (let i = 0; i < W; i++) { const p = y * W + i; if (!grid[p]) continue; const d = p + W; if (!grid[d]) { grid[d] = grid[p]; grid[p] = 0; } else { const s = Math.random() < 0.5 ? -1 : 1; if (i + s >= 0 && i + s < W && !grid[d + s]) { grid[d + s] = grid[p]; grid[p] = 0; } } }
      x.clearRect(0, 0, W, H); for (let p = 0; p < grid.length; p++) if (grid[p]) { x.fillStyle = col[grid[p] - 1]; x.fillRect(p % W, Math.floor(p / W), 1, 1); }
    });
  });

  // A rubber duck bobbing in a little pond
  toy('duck', 'ground', (c, box) => {
    const d = el('button', 'egg-duck', `<i class="water"></i><i class="ripple"></i><svg class="ducky" viewBox="0 0 84 66"><path d="M8,40 Q6,60 36,60 Q68,60 72,40 Q74,30 62,32 Q50,35 40,33 Q22,30 8,40 Z" fill="#ffd23f"/><path d="M18,42 Q32,32 46,42 Q36,50 22,48 Z" fill="#f0b81f"/><circle cx="54" cy="22" r="14" fill="#ffd23f"/><path d="M64,22 Q78,21 80,26 Q73,31 64,29 Z" fill="#ff8a1f"/><circle cx="57" cy="18" r="2.4" fill="#222"/><circle cx="57.8" cy="17.2" r="0.8" fill="#fff"/><ellipse cx="48" cy="14" rx="4" ry="2.5" fill="rgba(255,255,255,0.5)"/></svg>`);
    d.setAttribute('aria-label', 'Rubber duck'); box.appendChild(d);
    d.addEventListener('pointerdown', () => { d.classList.remove('sq'); void d.offsetWidth; d.classList.add('sq'); c.beep(rand(900, 1200), 0.09, 'square', 0.06); setTimeout(() => c.beep(rand(1300, 1600), 0.07, 'square', 0.05), 70); });
  });

  toy('dandelion', 'ground', (c, box) => {
    const d = el('div', 'egg-dandelion', '<b></b><u></u><u class="r"></u>' + '<i></i>'.repeat(18)); box.appendChild(d);
    const seeds = [...d.querySelectorAll('i')]; seeds.forEach((s, i) => s.style.setProperty('--a', `${i * 20}deg`));
    d.addEventListener('pointermove', () => { const s = seeds.find((x) => !x.classList.contains('fly')); if (!s) return; s.style.setProperty('--dx', `${rand(60, 300)}px`); s.style.setProperty('--dy', `${rand(-260, -60)}px`); s.classList.add('fly'); c.beep(rand(1500, 2500), 0.03, 'sine', 0.03); if (!seeds.some((x) => !x.classList.contains('fly'))) setTimeout(() => seeds.forEach((x) => x.classList.remove('fly')), 4000); });
  });

  // Brass gears on a wooden board: drag sideways to turn them
  const gearPath = (r, n) => { const t = r * 0.18, pts = []; for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, rr = i % 4 < 2 ? r + t : r - t * 0.2; pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`); } return `M${pts.join(' L')} Z M${(r * 0.32).toFixed(1)},0 A${(r * 0.32).toFixed(1)},${(r * 0.32).toFixed(1)} 0 1 0 ${(-r * 0.32).toFixed(1)},0 A${(r * 0.32).toFixed(1)},${(r * 0.32).toFixed(1)} 0 1 0 ${(r * 0.32).toFixed(1)},0 Z`; };
  toy('gears', 'ground', (c, box) => {
    const G = [[58, 72, 34, 12], [116, 46, 24, 9], [150, 92, 18, 7]];
    const g = el('div', 'egg-gears', `<svg viewBox="0 0 200 150"><defs><linearGradient id="eg-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7a3"/><stop offset="0.5" stop-color="#d4a23c"/><stop offset="1" stop-color="#8a5f17"/></linearGradient></defs><rect x="14" y="20" width="172" height="112" rx="10" fill="#6b4524"/><rect x="20" y="26" width="160" height="100" rx="7" fill="#7d5430"/>${[[26, 32], [174, 32], [26, 120], [174, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#c9a56a"/>`).join('')}<rect x="34" y="132" width="10" height="18" fill="#5a3b1f"/><rect x="156" y="132" width="10" height="18" fill="#5a3b1f"/>${G.map(([x, y, r, n]) => `<g transform="translate(${x} ${y})"><g class="gr"><path d="${gearPath(r, n)}" fill="url(#eg-brass)" fill-rule="evenodd" stroke="#6e4a12" stroke-width="1"/></g><circle r="3.5" fill="#4a3210"/></g>`).join('')}</svg>`);
    box.appendChild(g);
    let a = 0, v = 0.3, last = null, lastTooth = 0, lastTick = 0; const letGo = () => { last = null; if (!g.isConnected) { removeEventListener('pointerup', letGo); removeEventListener('blur', letGo); } };
    g.addEventListener('pointerdown', (e) => { try { g.setPointerCapture(e.pointerId); } catch (err) { /* Moves still come while over the gears */ } last = e.clientX; });
    // The gears turn only while the button is held; a release anywhere lets them go
    g.addEventListener('pointermove', (e) => { if (last === null) return; if (!e.buttons) { letGo(); return; } v = (e.clientX - last) * 0.8; last = e.clientX; });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => g.addEventListener(t, letGo)); addEventListener('pointerup', letGo); addEventListener('blur', letGo);
    const [g1, g2, g3] = g.querySelectorAll('.gr'); c.loop(() => { a += v; v *= last === null ? 0.94 : 1; g1.setAttribute('transform', `rotate(${a.toFixed(1)})`); g2.setAttribute('transform', `rotate(${(-a * 34 / 24 + 10).toFixed(1)})`); g3.setAttribute('transform', `rotate(${(a * 34 / 18).toFixed(1)})`); const tooth = Math.floor(a / 30); if (tooth !== lastTooth && Math.abs(v) > 0.4 && performance.now() - lastTick > 35) { lastTick = performance.now(); c.sound('tick', Math.min(1, Math.abs(v) / 12)); } lastTooth = tooth; });
  });

  // A mosaic on an easel whose tiles flip as the pointer passes
  toy('tiles', 'ground', (c, box) => { const t = el('div', 'egg-easel', `<i class="leg"></i><i class="leg r"></i><i class="leg b"></i><div class="egg-tiles">${'<i></i>'.repeat(36)}</div><i class="shelf"></i>`); box.appendChild(t); const ts = t.querySelector('.egg-tiles'); [...ts.children].forEach((x, i) => x.style.setProperty('--c', c.colors[(i + Math.floor(i / 6)) % c.colors.length])); ts.addEventListener('pointerover', (e) => { const x = e.target.closest('i'); if (!x) return; x.classList.remove('flip'); void x.offsetWidth; x.classList.add('flip'); c.beep(rand(1200, 1800), 0.02, 'sine', 0.03); }); });

  toy('lanterns', false, (c) => { c.page.addEventListener('dblclick', (e) => { if (!free(c, e)) return; const l = el('i', 'egg-lantern', '<svg viewBox="0 0 40 52"><path d="M8,4 L32,4 L36,40 Q20,46 4,40 Z" fill="#ff9a3d"/><path d="M8,4 L32,4 L36,40 Q20,46 4,40 Z" fill="url(#eg-lant)"/><defs><radialGradient id="eg-lant" cy="0.8"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="rgba(255,154,61,0)"/></radialGradient></defs><rect x="14" y="42" width="12" height="4" rx="2" fill="#5a3b22"/><path d="M20,46 l0,6" stroke="#ffd27a" stroke-width="2"/></svg>'); l.style.left = `${e.clientX}px`; l.style.top = `${e.clientY}px`; l.style.setProperty('--x', `${rand(-10, 10).toFixed(1)}vw`); l.addEventListener('animationend', () => l.remove()); c.layer.appendChild(l); c.ding(392, 1); }); });

  // A little drum kit: bass drum, snare, tom and a cymbal
  toy('drums', 'ground', (c, box) => {
    const S = [() => c.sound('kick', 0, () => c.beep(90, 0.25, 'sine', 0.3)), () => c.sound('snare', 0, () => c.beep(180, 0.15, 'triangle', 0.25)), () => c.sound('tom', 0, () => c.beep(140, 0.2, 'sine', 0.25)), () => c.sound('crash', 0, () => c.ding(1568, 0.8))];
    const col = c.colors[0];
    const d = el('div', 'egg-drums', `<svg viewBox="0 0 220 150">
      <g class="dr" data-i="3"><path d="M44,16 L44,110" stroke="#9aa0a6" stroke-width="3"/><path d="M34,110 L44,100 L54,110" fill="none" stroke="#9aa0a6" stroke-width="3"/><ellipse class="hit" cx="44" cy="18" rx="34" ry="7" fill="#e8c35a" stroke="#b8902a" stroke-width="1.5"/></g>
      <g class="dr" data-i="1"><path d="M58,92 L52,140 M86,92 L92,140" stroke="#9aa0a6" stroke-width="3"/><g class="hit"><rect x="46" y="70" width="52" height="22" fill="${col}"/><rect x="46" y="70" width="52" height="22" fill="url(#eg-drum-shine)"/><ellipse cx="72" cy="70" rx="26" ry="7" fill="#f4f1e8" stroke="#bdb6a4"/><ellipse cx="72" cy="92" rx="26" ry="7" fill="${col}"/></g></g>
      <g class="dr" data-i="2"><g class="hit"><rect x="150" y="66" width="48" height="56" fill="${col}"/><rect x="150" y="66" width="48" height="56" fill="url(#eg-drum-shine)"/><ellipse cx="174" cy="66" rx="24" ry="7" fill="#f4f1e8" stroke="#bdb6a4"/><ellipse cx="174" cy="122" rx="24" ry="7" fill="${col}"/></g><path d="M156,124 L152,146 M192,124 L196,146" stroke="#9aa0a6" stroke-width="3"/></g>
      <g class="dr" data-i="0"><g class="hit"><circle cx="118" cy="104" r="42" fill="${col}"/><circle cx="118" cy="104" r="35" fill="#f4f1e8"/><circle cx="118" cy="104" r="35" fill="url(#eg-drum-skin)"/><text x="118" y="112" text-anchor="middle" font-size="22" font-weight="900" fill="${col}">✦</text></g><path d="M86,140 L80,148 M150,140 L156,148" stroke="#9aa0a6" stroke-width="3"/></g>
      <defs><linearGradient id="eg-drum-shine" x1="0" x2="1"><stop offset="0" stop-color="rgba(0,0,0,0.25)"/><stop offset="0.35" stop-color="rgba(255,255,255,0.25)"/><stop offset="1" stop-color="rgba(0,0,0,0.3)"/></linearGradient><radialGradient id="eg-drum-skin" cx="0.4" cy="0.35"><stop offset="0" stop-color="rgba(255,255,255,0.5)"/><stop offset="1" stop-color="rgba(0,0,0,0.12)"/></radialGradient></defs></svg>`);
    box.appendChild(d);
    d.addEventListener('pointerdown', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; S[+x.dataset.i](); x.classList.remove('go'); void x.getBoundingClientRect(); x.classList.add('go'); });
  });

  // Wooden letter blocks standing on the grass, nudged aside by the pointer
  toy('letters', 'ground', (c, box) => {
    const word = (c.words[0] || 'SECRET').toUpperCase().slice(0, 7), w = el('div', 'egg-letters', [...word].map((l, i) => `<i style="--c:${c.colors[i % c.colors.length]}">${l}</i>`).join('')); box.appendChild(w);
    const ls = [...w.children].map((x) => ({ x, dx: 0, dy: 0, home: null })); let mx = -999, my = -999;
    c.page.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });
    c.loop(() => ls.forEach((o) => { const r = o.x.getBoundingClientRect(), cx = r.left + r.width / 2 - o.dx, cy = r.top + r.height / 2 - o.dy, d = Math.hypot(cx - mx, cy - my); const tx = d < 80 ? (cx - mx) / d * (80 - d) : 0, ty = d < 80 ? Math.min(0, -(80 - d) * 0.6) : 0; o.dx += (tx - o.dx) * 0.15; o.dy += (ty - o.dy) * 0.15; o.x.style.transform = `translate(${o.dx.toFixed(1)}px, ${o.dy.toFixed(1)}px) rotate(${(o.dx * 0.6).toFixed(1)}deg)`; }));
  });

  // Glass orbs on brass stands that ring and glow as the pointer passes
  toy('orbs', 'ground', (c, box) => { const o = el('div', 'egg-orbs', c.colors.slice(0, 5).map((h, i) => `<i style="--c:${h};--h:${[30, 44, 56, 44, 30][i]}px" data-i="${i}">${sphere(h)}</i>`).join('')); box.appendChild(o); o.addEventListener('pointerover', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; c.sound('glass', NOTES[+x.dataset.i * 2 + 2], () => c.ding(NOTES[+x.dataset.i * 2 + 2], 0.8)); x.classList.remove('glow'); void x.offsetWidth; x.classList.add('glow'); }); });

  // A bouncy mushroom
  toy('bounce-text', 'ground', (c, box) => {
    const cap = c.colors[0];
    const b = el('button', 'egg-boing', `<svg viewBox="0 0 120 120"><ellipse cx="60" cy="116" rx="30" ry="4" fill="rgba(0,0,0,0.25)"/><path d="M44,66 Q38,106 46,114 L74,114 Q82,106 76,66 Z" fill="#f4ead6"/><path d="M50,72 Q48,100 52,110" fill="none" stroke="rgba(0,0,0,0.08)" stroke-width="5" stroke-linecap="round"/><path d="M6,66 Q8,10 60,10 Q112,10 114,66 Q60,80 6,66 Z" fill="${cap}"/><path d="M6,66 Q60,80 114,66 Q60,72 6,66 Z" fill="rgba(0,0,0,0.25)"/>${[[34, 34, 9], [62, 24, 7], [86, 40, 10], [50, 54, 6], [96, 58, 5], [20, 54, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff8ec"/>`).join('')}<path d="M22,40 Q30,20 52,16" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="5" stroke-linecap="round"/></svg>`);
    b.setAttribute('aria-label', 'Bouncy mushroom'); box.appendChild(b);
    b.addEventListener('pointerdown', () => { b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); c.beep(150, 0.4, 'sine', 0.12); setTimeout(() => c.beep(300, 0.3, 'sine', 0.08), 120); const r = b.getBoundingClientRect(); setTimeout(() => c.burst(r.left + r.width / 2, r.top + r.height * 0.1, 12), 200); });
  });

  toy('meteor', false, (c) => { const id = setInterval(() => { if (!c.alive()) { clearInterval(id); return; } if (Math.random() < 0.4) return; streak(c.layer, true, (e) => { c.burst(e.clientX, e.clientY, 24, true); c.ding(2093, 1); }); }, 5000); });

  // A glass jar of beads: sweep over it to shake them
  toy('shaker', 'ground', (c, box) => {
    const s = el('div', 'egg-shaker', `<svg viewBox="0 0 120 150"><rect x="30" y="8" width="60" height="16" rx="4" fill="#b8bcc4"/><rect x="30" y="8" width="60" height="5" rx="2" fill="rgba(255,255,255,0.5)"/><path d="M28,26 L92,26 Q104,26 104,40 L104,132 Q104,146 90,146 L30,146 Q16,146 16,132 L16,40 Q16,26 28,26 Z" fill="rgba(200,230,255,0.14)" stroke="rgba(230,245,255,0.6)" stroke-width="2"/><path d="M26,44 L26,128" stroke="rgba(255,255,255,0.45)" stroke-width="5" stroke-linecap="round"/></svg>` + '<b></b>'.repeat(16)); box.appendChild(s);
    const bits = [...s.querySelectorAll('b')].map((b, i) => { b.style.setProperty('--c', c.colors[i % c.colors.length]); return { b, x: rand(24, 76), y: rand(70, 90), vx: 0, vy: 0 }; });
    let lx = null; s.addEventListener('pointermove', (e) => { if (lx !== null) { const dx = e.clientX - lx; bits.forEach((o) => { o.vx = Math.max(-6, Math.min(6, o.vx + dx * 0.08 * rand(0.5, 1.5))); o.vy = Math.max(-7, o.vy - Math.abs(dx) * 0.08 * rand(0.5, 1.5)); }); if (Math.abs(dx) > 8) c.sound('rattle', Math.min(1, Math.abs(dx) / 40), () => c.beep(rand(2500, 4000), 0.02, 'square', 0.02)); s.style.setProperty('--tilt', `${Math.max(-8, Math.min(8, dx * 0.4))}deg`); } lx = e.clientX; });
    s.addEventListener('pointerleave', () => { lx = null; s.style.setProperty('--tilt', '0deg'); });
    // Gravity pulls the beads down; they bounce off the glass and settle on the bottom
    c.loop(() => bits.forEach((o) => { o.vy += 0.35; o.vx *= 0.985; o.vy *= 0.99; o.x += o.vx; o.y += o.vy;
      if (o.x < 22) { o.x = 22; o.vx = Math.abs(o.vx) * 0.5; } else if (o.x > 78) { o.x = 78; o.vx = -Math.abs(o.vx) * 0.5; }
      if (o.y < 28) { o.y = 28; o.vy = Math.abs(o.vy) * 0.4; } else if (o.y > 90) { o.y = 90; o.vy = Math.abs(o.vy) > 1 ? -Math.abs(o.vy) * 0.35 : 0; o.vx *= 0.85; }
      o.b.style.left = `${o.x.toFixed(1)}%`; o.b.style.top = `${o.y.toFixed(1)}%`; }));
  });

  // A heart balloon tied to a peg in the grass
  const HEART = 'M50,88 C20,66 4,48 4,30 C4,14 16,4 30,4 C40,4 47,10 50,18 C53,10 60,4 70,4 C84,4 96,14 96,30 C96,48 80,66 50,88 Z';
  toy('heart', 'ground', (c, box) => {
    const h = el('button', 'egg-heart', `<svg class="str" viewBox="0 0 20 100" preserveAspectRatio="none"><path d="M10,0 Q4,30 10,50 Q16,72 10,100" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.4"/></svg><svg class="hb" viewBox="0 0 100 100"><defs><radialGradient id="eg-heart" cx="0.35" cy="0.3"><stop offset="0" stop-color="#ff9ab0"/><stop offset="0.6" stop-color="#ff3d6b"/><stop offset="1" stop-color="#b0123d"/></radialGradient></defs><path d="${HEART}" fill="url(#eg-heart)"/><ellipse cx="28" cy="24" rx="9" ry="6" fill="rgba(255,255,255,0.5)" transform="rotate(-30 28 24)"/></svg><i class="peg"></i>`);
    h.setAttribute('aria-label', 'Heart balloon'); box.appendChild(h);
    const hb = h.querySelector('.hb');
    h.addEventListener('pointerdown', () => { hb.classList.remove('beat'); void hb.getBoundingClientRect(); hb.classList.add('beat'); c.beep(80, 0.15, 'sine', 0.3); setTimeout(() => c.beep(70, 0.12, 'sine', 0.25), 180); const r = hb.getBoundingClientRect(); for (let k = 0; k < 4; k++) { const m = el('i', 'egg-mini-heart', `<svg viewBox="0 0 100 100"><path d="${HEART}" fill="${pick(['#ff6b8b', '#ff9ab0', '#ff3d6b'])}"/></svg>`); m.style.cssText = `left:${r.left + r.width / 2 + rand(-40, 40)}px;top:${r.top + 10}px;--x:${rand(-40, 40).toFixed(0)}px`; c.layer.appendChild(m); setTimeout(() => m.remove(), 1600); } });
  });

  // The toys' look; sizes go through the page's own px scaling
  const TOY_CSS = `
  .egg-fx { position: fixed; inset: 0; z-index: 7; pointer-events: none; overflow: hidden; }
  .egg-fx-it { position: absolute; font-style: normal; line-height: 1; will-change: transform; }
  .egg-fx-ring { position: absolute; width: 200px; height: 200px; border-radius: 50%; border: 6px solid var(--c); box-shadow: 0 0 30px var(--c), inset 0 0 30px var(--c); }
  .egg-fx-rays { width: 120vmax; height: 120vmax; border-radius: 50%; background: repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--c) 70%, #fff) 0deg 6deg, transparent 6deg 24deg); mask: radial-gradient(circle, #000 10%, transparent 65%); -webkit-mask: radial-gradient(circle, #000 10%, transparent 65%); mix-blend-mode: screen; }
  .egg-fx-flash { inset: 0; background: radial-gradient(circle, #fff, rgba(255,255,255,0.5)); }
  .egg-fx-rocket { width: 10px; height: 10px; margin: -5px; border-radius: 50%; background: #fff; box-shadow: 0 0 14px 4px var(--c), 0 0 40px var(--c); }
  .egg-fx-spark { width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: var(--c); box-shadow: 0 0 12px 2px var(--c); }
  .egg-fx-note { font-size: 54px; font-weight: 900; color: var(--c); text-shadow: 0 0 18px var(--c), 0 3px 0 rgba(0,0,0,0.35); }
  .egg-fx-paper { border-radius: 2px; background: var(--c); box-shadow: inset 0 -4px 0 rgba(0,0,0,0.18); }
  .egg-fx-spot { width: 30vw; height: 140vh; margin-left: -15vw; transform-origin: 50% 0; background: linear-gradient(180deg, color-mix(in srgb, var(--c) 80%, #fff), transparent 80%); clip-path: polygon(45% 0, 55% 0, 100% 100%, 0 100%); mix-blend-mode: screen; filter: blur(6px); }
  .eg-sphere { display: block; width: 100%; height: 100%; border-radius: 50%; background: radial-gradient(circle at 32% 28%, #fff 0 5%, color-mix(in srgb, var(--c) 70%, #fff) 13%, var(--c) 42%, color-mix(in srgb, var(--c) 45%, #000) 100%); box-shadow: inset -3px -5px 10px rgba(0,0,0,0.3), inset 2px 3px 6px rgba(255,255,255,0.25); }
  .egg-spot { position: absolute; z-index: 4; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }
  .egg-spot.ground { bottom: var(--gnd, 6vh); transform: translateX(-50%); }
  .egg-spot.ground::after { content: ''; position: absolute; z-index: -1; left: 50%; bottom: -8px; width: 92%; height: 18px; translate: -50% 0; border-radius: 50%; background: radial-gradient(closest-side, rgba(0,0,0,0.42), transparent); pointer-events: none; }
  .egg-spot.g1 { left: 7%; } .egg-spot.g2 { left: 19%; } .egg-spot.g3 { left: 31%; } .egg-spot.g4 { left: 69%; } .egg-spot.g5 { left: 81%; } .egg-spot.g6 { left: 93%; }
  .egg-spot.hang { top: 0; justify-content: flex-start; transform: translateX(-50%); transform-origin: 50% 0; animation: egSway 6s ease-in-out infinite; }
  .egg-spot.hang::before { content: ''; width: 2px; height: var(--cord, 20vh); background: var(--egg-cord, rgba(255,255,255,0.45)); }
  .egg-spot.h1 { left: 12%; --cord: 22vh; } .egg-spot.h2 { left: 88%; --cord: 16vh; animation-delay: -3s; }
  .egg-spot.hang.pull { animation: egPull .5s ease-out; }
  @keyframes egSway { 50% { rotate: 1.2deg; } }
  @keyframes egPull { 40% { translate: 0 14px; } }
  .egg-ball-toy { position: absolute; left: 0; top: 0; width: 52px; height: 52px; cursor: grab; touch-action: none; will-change: transform; }
  .egg-ball-toy::before { content: ''; position: absolute; left: 4px; right: 4px; top: var(--sh, 50px); height: 10px; border-radius: 50%; background: rgba(0,0,0,var(--so, 0.4)); filter: blur(3px); }
  .egg-ball-toy .eg-sphere { position: relative; }
  .egg-trail { position: absolute; width: 8px; height: 8px; margin: -4px; border-radius: 50%; background: var(--c); box-shadow: 0 0 12px var(--c); animation: eggTrail .7s forwards; pointer-events: none; }
  @keyframes eggTrail { to { transform: scale(0.2); opacity: 0; } }
  .egg-fly { will-change: transform; position: absolute; left: 0; top: 0; width: 6px; height: 6px; border-radius: 50%; background: var(--c); box-shadow: 0 0 12px 3px var(--c); animation: egGlowPulse 1.8s ease-in-out infinite alternate; pointer-events: none; }
  .egg-pond { position: relative; width: 210px; height: 64px; cursor: pointer; }
  .egg-pond .water { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(ellipse at 45% 40%, #5fb6d9, #2a6f97 60%, #174a66); box-shadow: inset 0 6px 12px rgba(0,0,0,0.35), 0 0 0 5px rgba(120,100,80,0.55), 0 0 0 8px rgba(80,64,48,0.35); overflow: hidden; }
  .egg-pond .koi { will-change: transform; position: absolute; left: 50%; top: 50%; width: 30px; height: 11px; margin: -5.5px -15px; border-radius: 60% 40% 40% 60% / 50%; background: radial-gradient(circle at 70% 40%, var(--b) 0 28%, transparent 30%), var(--a); }
  .egg-pond .koi u { position: absolute; left: -8px; top: 1px; width: 10px; height: 9px; background: var(--a); clip-path: polygon(100% 50%, 0 0, 20% 50%, 0 100%); }
  .egg-pond .lily { position: absolute; left: 18%; top: 22%; width: 26px; height: 16px; border-radius: 50%; background: radial-gradient(circle at 60% 40%, #8fd16b, #3f8a2e); clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 55%, 50% 50%, 0 45%); }
  .egg-pond .lily.l2 { left: 70%; top: 52%; width: 20px; height: 12px; }
  .egg-pond .ripple, .egg-duck .ripple { position: absolute; width: 10px; height: 4px; margin: -2px -5px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.7); opacity: 0; pointer-events: none; }
  .egg-pond .ripple.go, .egg-duck.sq .ripple { animation: egRipple 1s ease-out; }
  @keyframes egRipple { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(9); } }
  .egg-rise { position: absolute; bottom: -40px; width: var(--s); height: var(--s); border-radius: 50%; border: 1px solid rgba(255,255,255,0.5); background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.7), rgba(180,220,255,0.12) 40%, rgba(255,160,255,0.12) 70%, transparent); animation: eggRise linear forwards; }
  @keyframes eggRise { to { transform: translate(30px, -112vh); } }
  .egg-rise.pop { animation: none; transform: scale(1.6); opacity: 0; transition: .2s; }
  .egg-jelly-wrap { position: relative; display: flex; flex-direction: column; align-items: center; }
  .egg-jelly { position: relative; z-index: 1; width: 110px; height: 88px; margin-bottom: -10px; border: none; padding: 0; cursor: pointer; border-radius: 46% 46% 30% 30% / 60% 60% 30% 30%; background: linear-gradient(180deg, rgba(255,255,255,0.35), transparent 30%), radial-gradient(circle at 50% 70%, color-mix(in srgb, var(--c) 80%, #fff), var(--c) 55%, color-mix(in srgb, var(--c) 60%, #000)); box-shadow: inset 0 -10px 18px rgba(0,0,0,0.3), inset 0 6px 12px rgba(255,255,255,0.3); transform-origin: 50% 100%; opacity: 0.94; }
  .egg-jelly i { position: absolute; left: 20%; top: 14%; width: 22%; height: 18%; border-radius: 50%; background: rgba(255,255,255,0.6); filter: blur(1px); }
  .egg-jelly.wob { animation: eggWob 0.9s cubic-bezier(.3,1.8,.4,1); }
  @keyframes eggWob { 20% { transform: scale(1.25, 0.75); } 40% { transform: scale(0.85, 1.2); } 60% { transform: scale(1.08, 0.94); } }
  .egg-jelly-wrap .plate { width: 150px; height: 24px; border-radius: 50%; background: radial-gradient(ellipse at 50% 35%, #ffffff, #d9dde4 60%, #9aa1ad); box-shadow: 0 3px 6px rgba(0,0,0,0.35); }
  .egg-cradle { position: relative; width: 190px; height: 150px; cursor: pointer; }
  .egg-cradle .base { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; border-radius: 6px; background: linear-gradient(180deg, #4a4f58, #23262c); box-shadow: inset 0 2px 0 rgba(255,255,255,0.2); }
  .egg-cradle .post { position: absolute; left: 14px; bottom: 12px; width: 6px; height: 130px; border-radius: 3px; background: linear-gradient(90deg, #8d939d, #e6e9ee, #8d939d); }
  .egg-cradle .post.r { left: auto; right: 14px; }
  .egg-cradle .bar { position: absolute; left: 12px; right: 12px; top: 6px; height: 6px; border-radius: 3px; background: linear-gradient(180deg, #e6e9ee, #8d939d); }
  .egg-cradle .balls { position: absolute; left: 0; right: 0; top: 11px; display: flex; justify-content: center; }
  .egg-cradle .balls i { position: relative; width: 26px; height: 104px; transform-origin: 50% 0; transition: transform .33s cubic-bezier(.4,0,.6,1); background: linear-gradient(rgba(255,255,255,0.55), rgba(255,255,255,0.55)) 50% 0 / 1px 80px no-repeat; }
  .egg-cradle .balls i::after { content: ''; position: absolute; left: 0; bottom: 0; width: 26px; height: 26px; border-radius: 50%; background: radial-gradient(circle at 34% 30%, #ffffff, #c8cdd5 35%, #6b7380 75%, #3c424b); box-shadow: 0 3px 5px rgba(0,0,0,0.35); }
  .egg-cradle .balls i.left { transform: rotate(38deg); } .egg-cradle .balls i.right { transform: rotate(-38deg); }
  .egg-pin { position: relative; display: flex; flex-direction: column; align-items: center; }
  .egg-pin .wheel { will-change: transform; width: 128px; height: 128px; margin-bottom: -64px; cursor: grab; touch-action: none; filter: drop-shadow(0 4px 4px rgba(0,0,0,0.3)); z-index: 1; }
  .egg-pin .stick { width: 7px; height: 150px; border-radius: 3px; background: linear-gradient(90deg, #8a6038, #d9b26a, #8a6038); }
  .egg-lamp { position: relative; display: block; width: 90px; height: 80px; margin-top: -2px; padding: 0; border: none; background: none; cursor: pointer; }
  .egg-lamp svg { position: relative; z-index: 1; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 6px 8px rgba(0,0,0,0.4)); }
  .egg-lamp .bulb { fill: #fff3c4; opacity: 0.55; transition: opacity .3s, filter .3s; }
  .egg-lamp.lit .bulb { opacity: 1; filter: drop-shadow(0 0 10px #ffd27a) drop-shadow(0 0 24px #ffb84a); }
  .egg-lamp .cone { position: absolute; left: 50%; top: 52px; width: 60vh; height: 80vh; translate: -50% 0; pointer-events: none; clip-path: polygon(44% 0, 56% 0, 100% 100%, 0 100%); background: radial-gradient(ellipse at 50% 0, rgba(255,220,150,0.55), rgba(255,200,120,0.12) 55%, transparent 75%); opacity: 0; transition: opacity .4s; mix-blend-mode: screen; }
  .egg-lamp.lit .cone { opacity: 1; }
  .egg-rain { position: absolute; top: -20px; width: 9px; height: 14px; border-radius: 2px; background: var(--c); animation: egConfetti linear forwards; pointer-events: none; }
  @keyframes egConfetti { 25% { transform: translate(calc(var(--x) * 0.5), 28vh) rotate(calc(var(--r) * 0.4)) rotateY(180deg); } 60% { transform: translate(var(--x), 60vh) rotate(calc(var(--r) * 0.8)) rotateY(360deg); } to { transform: translate(calc(var(--x) * 0.3), 92vh) rotate(var(--r)) rotateY(540deg); opacity: 0.6; } }
  .egg-paint, .egg-sand { position: absolute; inset: 0; width: 100%; height: 100%; }
  .egg-sand { image-rendering: pixelated; }
  .egg-magnet { will-change: transform; position: absolute; left: 0; top: 0; width: 18px; height: 18px; margin: -9px; pointer-events: none; filter: drop-shadow(0 0 6px color-mix(in srgb, white 40%, transparent)); }
  .egg-floaty { position: absolute; bottom: -130px; width: 60px; height: 120px; padding: 0; border: none; background: none; cursor: pointer; animation: eggFloatUp linear forwards; }
  .egg-floaty svg { width: 100%; height: 100%; overflow: visible; animation: egBob 3s ease-in-out infinite; transform-origin: 50% 100%; }
  @keyframes eggFloatUp { to { transform: translateY(-125vh); } }
  @keyframes egBob { 50% { transform: rotate(5deg); } }
  .egg-dominoes { display: flex; align-items: flex-end; gap: 12px; padding: 0 30px 0 8px; cursor: pointer; }
  .egg-dominoes i { width: 16px; height: 42px; border-radius: 3px; transform-origin: 100% 100%; transition: transform .28s cubic-bezier(.55,0,.9,.5); box-shadow: 2px 2px 3px rgba(0,0,0,0.35); background: radial-gradient(circle at 50% 22%, #2b2b2b 0 2.3px, transparent 2.8px), radial-gradient(circle at 50% 78%, #2b2b2b 0 2.3px, transparent 2.8px), linear-gradient(#2b2b2b, #2b2b2b) 50% 50% / 70% 1.5px no-repeat, linear-gradient(90deg, #fffdf6, #e2dac6); }
  .egg-dominoes i:nth-child(3n) { background: radial-gradient(circle at 30% 20%, #2b2b2b 0 2px, transparent 2.5px), radial-gradient(circle at 70% 32%, #2b2b2b 0 2px, transparent 2.5px), radial-gradient(circle at 50% 76%, #2b2b2b 0 2.3px, transparent 2.8px), linear-gradient(#2b2b2b, #2b2b2b) 50% 50% / 70% 1.5px no-repeat, linear-gradient(90deg, #fffdf6, #e2dac6); }
  .egg-dominoes i.fall { transform: rotate(72deg); }
  .egg-piano { position: relative; display: flex; flex-direction: column; align-items: center; }
  .egg-piano .body { position: relative; z-index: 1; padding: 22px 10px 10px; border-radius: 12px 12px 6px 6px; background: linear-gradient(180deg, rgba(255,255,255,0.25), transparent 30%), linear-gradient(180deg, var(--c), color-mix(in srgb, var(--c) 55%, #000)); box-shadow: 0 6px 12px rgba(0,0,0,0.35), inset 0 2px 0 rgba(255,255,255,0.3); }
  .egg-piano .keys { position: relative; display: flex; gap: 2px; }
  .egg-piano button { width: 20px; height: 66px; padding: 0; border: none; border-radius: 0 0 5px 5px; background: linear-gradient(180deg, #e9e6dd, #fffdf8 20%); box-shadow: inset 0 -5px 0 rgba(0,0,0,0.1); cursor: pointer; transition: transform .08s; transform-origin: 50% 0; }
  .egg-piano button.on { background: var(--c); box-shadow: 0 0 14px var(--c); transform: scaleY(0.97); }
  .egg-piano .keys i { position: absolute; top: 0; width: 13px; height: 40px; margin-left: -7px; border-radius: 0 0 3px 3px; background: linear-gradient(180deg, #111, #3a3a3a); pointer-events: none; }
  .egg-piano .leg { position: absolute; bottom: -26px; left: 18px; width: 8px; height: 30px; border-radius: 0 0 3px 3px; background: color-mix(in srgb, var(--c, #6b4524) 50%, #000); background: #3a2a1c; }
  .egg-piano .leg.r { left: auto; right: 18px; }
  .egg-spot.ground .egg-piano { margin-bottom: 26px; }
  .egg-flake { will-change: transform; position: absolute; left: 0; top: 0; width: calc(5px * var(--s)); height: calc(5px * var(--s)); border-radius: 50%; background: rgba(255,255,255,0.85); box-shadow: 0 0 6px rgba(255,255,255,0.7); pointer-events: none; }
  .egg-stars { position: absolute; inset: 0; width: 100%; height: 100%; }
  .egg-stars circle { fill: #fff8d0; filter: drop-shadow(0 0 4px #fff); }
  .egg-stars line { stroke: rgba(255,248,208,0.5); stroke-width: 1.5; }
  .egg-kal { position: absolute; font-style: normal; font-size: 24px; margin: -12px; text-shadow: 0 0 10px currentColor; animation: eggKal 1.2s ease-out forwards; pointer-events: none; }
  @keyframes eggKal { to { transform: rotate(var(--r)) translateY(-130px) rotate(180deg) scale(0.3); opacity: 0; } }
  .egg-mobile { position: relative; width: 150px; height: 120px; margin-top: -1px; cursor: pointer; }
  .egg-mobile .bar { position: absolute; left: 14px; right: 14px; top: 0; height: 4px; border-radius: 2px; background: linear-gradient(180deg, #e8d6a8, #a8884a); }
  .egg-mobile .arm { will-change: transform; position: absolute; top: 3px; width: 2px; margin-left: -1px; background: rgba(255,255,255,0.5); transform-origin: 50% 0; }
  .egg-mobile .arm .eg-sphere { position: absolute; top: 100%; left: 50%; translate: -50% 0; box-shadow: inset -3px -5px 10px rgba(0,0,0,0.3), 0 0 18px color-mix(in srgb, var(--c) 50%, transparent); }
  .egg-cloud { will-change: transform; position: absolute; left: 0; top: 0; width: calc(170px * var(--s)); height: calc(56px * var(--s)); cursor: grab; touch-action: none; filter: blur(1.5px); opacity: 0.85; pointer-events: auto; }
  .egg-cloud b { position: absolute; bottom: 0; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #ffffff, #dfe6f0 70%, #c4cedc); }
  .egg-cloud b:nth-child(1) { left: 0; width: 45%; height: 70%; } .egg-cloud b:nth-child(2) { left: 25%; width: 50%; height: 100%; } .egg-cloud b:nth-child(3) { right: 0; width: 42%; height: 66%; }
  .egg-jack { position: relative; width: 110px; height: 90px; }
  .egg-jack .box { position: absolute; left: 10px; right: 10px; bottom: 0; height: 64px; border-radius: 6px; background: linear-gradient(90deg, rgba(0,0,0,0.25), transparent 30%, transparent 70%, rgba(0,0,0,0.3)), repeating-conic-gradient(from 45deg, color-mix(in srgb, var(--c) 85%, #fff) 0 25%, var(--c) 0 50%) 0 0 / 22px 22px; box-shadow: 0 4px 8px rgba(0,0,0,0.35), inset 0 0 0 3px rgba(255,255,255,0.25); }
  .egg-jack .lid { position: absolute; left: 4px; bottom: 62px; width: 46px; height: 8px; border-radius: 3px; background: color-mix(in srgb, var(--c) 70%, #000); transform-origin: 0 100%; transform: rotate(-110deg); }
  .egg-jack .coil { position: absolute; left: 50%; bottom: 60px; width: 34px; height: var(--L, 70px); translate: -50% 0; overflow: visible; }
  .egg-jack .coil path { fill: none; stroke: #c9ced6; stroke-width: 5; vector-effect: non-scaling-stroke; stroke-width: 3px; stroke-linejoin: round; }
  .egg-jack .head { position: absolute; left: 50%; bottom: 56px; width: 50px; height: 50px; margin-bottom: 0; border-radius: 50%; cursor: grab; touch-action: none; background: radial-gradient(circle at 34% 30%, #fff 0 6%, #ffe0bd 20%, #f2b98a 70%, #c98a5c); box-shadow: 0 4px 8px rgba(0,0,0,0.3); }
  .egg-jack .eye { position: absolute; top: 19px; left: 14px; width: 6px; height: 8px; border-radius: 50%; background: #2a1d14; }
  .egg-jack .eye.r { left: auto; right: 14px; }
  .egg-jack .smile { position: absolute; left: 15px; right: 15px; top: 28px; height: 10px; border-bottom: 3px solid #a34a3a; border-radius: 0 0 50% 50%; }
  .egg-jack .hat { position: absolute; left: 50%; top: -16px; width: 30px; height: 22px; translate: -50% 0; background: var(--h); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
  .egg-jack .hat::after { content: ''; position: absolute; left: 50%; top: -2px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: #fff; }
  .egg-flower { position: absolute; width: calc(44px * var(--s)); height: calc(80px * var(--s)); translate: -50% -86%; transform-origin: 50% 100%; animation: eggGrow 1s cubic-bezier(.2,1.5,.4,1); transition: transform .8s, opacity .8s; pointer-events: none; }
  .egg-flower svg { width: 100%; height: 100%; overflow: visible; }
  @keyframes eggGrow { from { transform: scaleY(0) scaleX(0.4); } }
  .egg-flower.wilt { transform: rotate(24deg) scaleY(0.5); opacity: 0; }
  .egg-cannon { width: 140px; height: 108px; padding: 0; border: none; background: none; cursor: pointer; }
  .egg-cannon svg { width: 100%; height: 100%; overflow: visible; }
  .egg-cannon .barrel { transform-box: view-box; transform-origin: 48px 70px; transform: rotate(-32deg); }
  .egg-cannon.kick .barrel { animation: eggKick .35s; }
  @keyframes eggKick { 30% { transform: rotate(-24deg) translateX(-8px); } }
  .egg-duck { position: relative; width: 170px; height: 80px; padding: 0; border: none; background: none; cursor: pointer; }
  .egg-duck .water { position: absolute; left: 0; right: 0; bottom: 0; height: 40px; border-radius: 50%; background: radial-gradient(ellipse at 45% 40%, #6cc3e6, #2a7aa6 65%, #1a4f6e); box-shadow: inset 0 6px 10px rgba(0,0,0,0.3), 0 0 0 5px rgba(120,100,80,0.5); }
  .egg-duck .ripple { left: 50%; bottom: 18px; }
  .egg-duck .ducky { position: absolute; left: 50%; bottom: 14px; width: 84px; height: 66px; translate: -50% 0; animation: egDuckBob 2.6s ease-in-out infinite; filter: drop-shadow(0 3px 2px rgba(0,0,0,0.25)); }
  @keyframes egDuckBob { 50% { transform: translateY(-3px) rotate(-4deg); } }
  .egg-duck.sq .ducky { animation: eggSquash .35s; }
  @keyframes eggSquash { 40% { transform: scale(1.2, 0.8); } }
  .egg-dandelion { position: relative; width: 120px; height: 170px; }
  .egg-dandelion b { position: absolute; left: 50%; top: 52px; bottom: 0; width: 3px; margin-left: -1.5px; border-radius: 2px; background: linear-gradient(90deg, #4f8a3a, #7cbf5a); }
  .egg-dandelion u { position: absolute; left: 50%; bottom: 0; width: 46px; height: 12px; border-radius: 0 100% 0 100%; background: #5aa043; transform-origin: 0 100%; transform: rotate(-28deg); }
  .egg-dandelion u.r { transform: scaleX(-1) rotate(-28deg); }
  .egg-dandelion i { position: absolute; left: 50%; top: 52px; width: 1.5px; height: 34px; margin-left: -0.75px; transform-origin: 50% 0; transform: rotate(var(--a)) translateY(0); background: linear-gradient(rgba(255,255,255,0.85), rgba(255,255,255,0.3)); transition: transform 2.4s ease-out, opacity 2.4s; }
  .egg-dandelion i::before { content: ''; position: absolute; bottom: -5px; left: -4px; width: 9px; height: 9px; border-radius: 50%; background: radial-gradient(circle, #fff 0 25%, rgba(255,255,255,0.4) 40%, transparent 70%); }
  .egg-dandelion i.fly { transform: translate(var(--dx), var(--dy)) rotate(var(--a)); opacity: 0; }
  .egg-gears { width: 200px; height: 150px; cursor: grab; touch-action: none; }
  .egg-gears svg { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.35)); }
  .egg-easel { position: relative; width: 150px; height: 190px; }
  .egg-easel .leg { position: absolute; bottom: 0; left: 30px; width: 7px; height: 190px; border-radius: 3px; background: linear-gradient(90deg, #8a6038, #c99a5c); transform-origin: 50% 100%; transform: rotate(10deg); }
  .egg-easel .leg.r { left: auto; right: 30px; transform: rotate(-10deg); }
  .egg-easel .leg.b { left: 50%; margin-left: -3px; height: 170px; filter: brightness(0.7); transform: none; }
  .egg-easel .shelf { position: absolute; left: 12px; right: 12px; top: 136px; height: 7px; border-radius: 3px; background: #a87b46; box-shadow: 0 3px 4px rgba(0,0,0,0.3); }
  .egg-tiles { position: absolute; left: 16px; right: 16px; top: 6px; display: grid; grid-template-columns: repeat(6, 1fr); gap: 2px; padding: 5px; border-radius: 4px; background: #f4efe4; box-shadow: 0 4px 8px rgba(0,0,0,0.35); perspective: 400px; }
  .egg-tiles i { aspect-ratio: 1; border-radius: 2px; background: color-mix(in srgb, var(--c) 75%, #fff); }
  .egg-tiles i.flip { animation: eggFlip .6s; }
  @keyframes eggFlip { 50% { transform: rotateY(180deg); background: var(--c); } }
  .egg-lantern { position: absolute; width: 40px; height: 52px; margin: -26px -20px; filter: drop-shadow(0 0 14px #ff9a3d) drop-shadow(0 0 30px rgba(255,154,61,0.5)); animation: eggLantern 8s ease-in forwards; pointer-events: none; }
  .egg-lantern svg { width: 100%; height: 100%; }
  @keyframes eggLantern { to { transform: translate(var(--x), -90vh) scale(0.4); opacity: 0; } }
  .egg-drums { width: 220px; height: 150px; }
  .egg-drums svg { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.3)); }
  .egg-drums .dr { cursor: pointer; }
  .egg-drums .hit { transform-box: fill-box; transform-origin: center; }
  .egg-drums .dr.go .hit { animation: egDrum .25s; }
  .egg-drums .dr[data-i="3"].go .hit { animation: egCymbal .6s; }
  @keyframes egDrum { 30% { transform: scale(0.94); filter: brightness(1.25); } }
  @keyframes egCymbal { 20% { transform: rotate(10deg); filter: brightness(1.4); } 50% { transform: rotate(-6deg); } 75% { transform: rotate(3deg); } }
  .egg-letters { display: flex; gap: 3px; }
  .egg-letters i { width: 36px; height: 36px; display: grid; place-items: center; border-radius: 5px; font-style: normal; font-size: 24px; font-weight: 900; color: #fff; text-shadow: 0 2px 0 rgba(0,0,0,0.3); background: linear-gradient(180deg, rgba(255,255,255,0.3), transparent 40%), var(--c); box-shadow: inset 0 0 0 3px rgba(255,255,255,0.35), 3px 3px 0 color-mix(in srgb, var(--c) 50%, #000), 0 4px 6px rgba(0,0,0,0.3); }
  .egg-orbs { display: flex; align-items: flex-end; gap: 12px; }
  .egg-orbs i { position: relative; width: 32px; display: flex; flex-direction: column; align-items: center; }
  .egg-orbs .eg-sphere { width: 32px; height: 32px; opacity: 0.85; transition: filter .2s; }
  .egg-orbs i::after { content: ''; width: 6px; height: var(--h); background: linear-gradient(90deg, #8a6a2a, #e6c370, #8a6a2a); }
  .egg-orbs i::before { content: ''; position: absolute; bottom: 0; width: 22px; height: 6px; border-radius: 3px; background: #8a6a2a; }
  .egg-orbs i.glow .eg-sphere { animation: eggGlow 1s; }
  @keyframes eggGlow { 20% { filter: brightness(1.6); box-shadow: 0 0 24px 8px var(--c); transform: scale(1.15); } }
  .egg-boing { width: 120px; height: 120px; padding: 0; border: none; background: none; cursor: pointer; transform-origin: 50% 100%; }
  .egg-boing svg { width: 100%; height: 100%; overflow: visible; }
  .egg-boing.go { animation: eggBoing .8s cubic-bezier(.3,1.8,.4,1); }
  @keyframes eggBoing { 20% { transform: scale(1.3, 0.7); } 45% { transform: scale(0.85, 1.2); } 70% { transform: scale(1.06, 0.95); } }
  .egg-shaker { position: relative; width: 120px; height: 150px; transform: rotate(var(--tilt, 0deg)); transform-origin: 50% 100%; transition: transform .2s; }
  .egg-shaker svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .egg-shaker b { position: absolute; width: 11px; height: 11px; margin: -5.5px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff 0 10%, var(--c) 40%, color-mix(in srgb, var(--c) 50%, #000)); }
  .egg-heart { position: relative; width: 90px; height: 210px; padding: 0; border: none; background: none; cursor: pointer; }
  .egg-heart .hb { position: absolute; left: 50%; top: 0; width: 90px; height: 90px; translate: -50% 0; filter: drop-shadow(0 6px 8px rgba(0,0,0,0.3)); animation: egHeartSway 5s ease-in-out infinite; transform-origin: 50% 230%; }
  .egg-heart .hb.beat { animation: eggBeat .5s, egHeartSway 5s ease-in-out infinite; }
  @keyframes egHeartSway { 50% { rotate: 6deg; } }
  @keyframes eggBeat { 15% { scale: 1.2; } 30% { scale: 1; } 45% { scale: 1.12; } }
  .egg-heart .str { position: absolute; left: 50%; top: 84px; width: 20px; height: 118px; translate: -50% 0; }
  .egg-heart .peg { position: absolute; left: 50%; bottom: 0; width: 8px; height: 12px; margin-left: -4px; border-radius: 2px; background: #7d5430; }
  .egg-mini-heart { position: absolute; width: 22px; height: 22px; margin-left: -11px; animation: eggHeartUp 1.6s ease-out forwards; pointer-events: none; }
  .egg-mini-heart svg { width: 100%; height: 100%; }
  @keyframes eggHeartUp { to { transform: translate(var(--x), -150px) scale(1.4); opacity: 0; } }
  `;

  // The mini games' look
  const GAME_CSS = `
  .egg-window { position: absolute; left: 50%; top: 53%; z-index: 7; transform: translate(-50%, -50%); display: none; }
  .egg-window.open { display: block; }
  .egg-card { --gl: color-mix(in srgb, var(--gold) 40%, transparent); position: relative; width: min(400px, 92vw); max-height: 86vh; overflow: auto; overflow-x: hidden; padding: 16px 18px 18px; border-radius: 26px; color: var(--ink); background: radial-gradient(120% 60% at 50% 0%, color-mix(in srgb, var(--gold) 12%, transparent), transparent 60%), linear-gradient(165deg, color-mix(in srgb, var(--panel) 86%, #fff), color-mix(in srgb, var(--panel) 92%, #000)); border: 1px solid rgba(255,255,255,0.14); box-shadow: 0 40px 90px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.2), 0 0 60px var(--gl); backdrop-filter: blur(18px) saturate(1.3); animation: egCardIn .5s cubic-bezier(.2,1.3,.35,1); scrollbar-width: none; }
  .egg-card[hidden] { display: none; }
  .egg-card::before { content: ''; position: absolute; left: 18%; right: 18%; top: 0; height: 2px; background: linear-gradient(90deg, transparent, var(--gold), transparent); opacity: 0.8; }
  @keyframes egCardIn { from { opacity: 0; transform: translateY(24px) scale(0.92); filter: blur(4px); } }
  .egg-card.shake { animation: egShake .42s cubic-bezier(.36,.07,.19,.97); }
  @keyframes egShake { 15%, 85% { transform: translateX(-2px); } 30%, 70% { transform: translateX(5px); } 45%, 55% { transform: translateX(-7px); } }
  .egg-card h4 { margin: 0 0 14px; display: flex; align-items: center; gap: 12px; font-size: clamp(18px, 1.2vw, 26px); line-height: 1.1; }
  .eg-ico { flex: none; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; font-size: 22px; background: radial-gradient(circle at 35% 28%, color-mix(in srgb, var(--gold) 45%, #fff), var(--gold) 50%, color-mix(in srgb, var(--gold) 55%, #000)); box-shadow: inset 0 -3px 6px rgba(0,0,0,0.25), inset 0 2px 2px rgba(255,255,255,0.5), 0 4px 12px rgba(0,0,0,0.35); }
  .eg-title { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .eg-how { font-size: clamp(12px, 0.75vw, 16px); font-weight: 600; color: var(--muted); letter-spacing: 0; }
  .egg-x { flex: none; margin-left: auto; align-self: flex-start; width: 32px; height: 32px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.07); color: var(--ink); cursor: pointer; transition: background .15s, transform .15s; }
  .egg-x:hover { background: rgba(255,255,255,0.16); transform: rotate(90deg); }
  .eg-stamp { position: absolute; inset: 0; z-index: 5; display: grid; place-items: center; border-radius: inherit; pointer-events: none; opacity: 0; background: radial-gradient(circle, color-mix(in srgb, var(--panel) 40%, transparent), color-mix(in srgb, var(--panel) 85%, transparent)); }
  .eg-stamp b { font-size: 52px; font-weight: 900; color: var(--gold); letter-spacing: 0.02em; padding: 4px 22px; border: 4px solid var(--gold); border-radius: 16px; rotate: -8deg; text-shadow: 0 0 24px color-mix(in srgb, var(--gold) 60%, transparent); box-shadow: 0 0 30px color-mix(in srgb, var(--gold) 40%, transparent), inset 0 0 20px color-mix(in srgb, var(--gold) 30%, transparent); }
  .egg-card.won .eg-stamp { animation: egStampIn .55s cubic-bezier(.2,1.6,.4,1) forwards; }
  .egg-card.won .eg-stamp b { animation: egStamp .55s cubic-bezier(.2,1.6,.4,1); }
  @keyframes egStampIn { to { opacity: 1; } }
  @keyframes egStamp { from { scale: 2.4; opacity: 0; } }
  .egg-card.won::after { content: ''; position: absolute; inset: 0; z-index: 6; pointer-events: none; border-radius: inherit; background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.35) 48%, transparent 66%) -150% 0 / 250% 100% no-repeat; animation: egShine 1s ease-out forwards; }
  @keyframes egShine { to { background-position: 150% 0; } }
  .eg-body { display: flex; flex-direction: column; gap: 10px; }
  .eg-note { margin: 0; text-align: center; font-size: clamp(13px, 0.82vw, 17px); font-weight: 600; color: var(--muted); }
  .eg-note b { color: var(--gold); }
  .egg-card .btn.eg-b { min-height: 44px; justify-content: center; border-radius: 14px; font-weight: 800; border: 1px solid rgba(255,255,255,0.14); background: linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05)); box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 3px 0 rgba(0,0,0,0.35), 0 8px 16px rgba(0,0,0,0.2); transition: transform .08s, box-shadow .08s, filter .15s; }
  .egg-card .btn.eg-b:hover:not(:disabled) { filter: brightness(1.15); }
  .egg-card .btn.eg-b:active:not(:disabled) { transform: translateY(2px); box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 1px 0 rgba(0,0,0,0.35), 0 3px 8px rgba(0,0,0,0.2); }
  .egg-card .btn.eg-go { color: #2a1a00; border-color: color-mix(in srgb, var(--gold) 70%, #fff); background: linear-gradient(180deg, color-mix(in srgb, var(--gold) 55%, #fff), var(--gold) 55%, color-mix(in srgb, var(--gold) 75%, #000)); box-shadow: inset 0 1px 0 rgba(255,255,255,0.6), 0 3px 0 color-mix(in srgb, var(--gold) 45%, #000), 0 8px 18px color-mix(in srgb, var(--gold) 30%, transparent); }
  .eg-big { font-size: 30px; min-width: 70px; }
  .eg-opts { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
  .eg-opts .btn.eg-b { min-width: 56px; }
  .eg-word { text-align: center; font-size: clamp(28px, 2.3vw, 48px); font-weight: 900; letter-spacing: 0.08em; min-height: 1.3em; text-shadow: 0 3px 0 rgba(0,0,0,0.3); }
  .eg-q { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 900; font-size: 24px; text-shadow: 0 2px 0 rgba(0,0,0,0.4); animation: popIn .3s; }
  .eg-input { font: inherit; font-size: 22px; text-align: center; padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.2); background: rgba(0,0,0,0.35); color: var(--ink); box-shadow: inset 0 2px 6px rgba(0,0,0,0.4); outline: none; }
  .eg-input:focus { border-color: var(--gold); box-shadow: inset 0 2px 6px rgba(0,0,0,0.4), 0 0 0 3px color-mix(in srgb, var(--gold) 30%, transparent); }
  .eg-grid { display: grid; gap: 6px; padding: 8px; border-radius: 16px; background: rgba(0,0,0,0.22); box-shadow: inset 0 2px 8px rgba(0,0,0,0.4); }
  .eg-grid.g3 { grid-template-columns: repeat(3, 1fr); } .eg-grid.g4 { grid-template-columns: repeat(4, 1fr); } .eg-grid.g6 { grid-template-columns: repeat(6, 1fr); } .eg-grid.g7 { grid-template-columns: repeat(7, 1fr); }
  .eg-cell { aspect-ratio: 1; border-radius: 10px; border: none; cursor: pointer; background: linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03)); box-shadow: inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -2px 4px rgba(0,0,0,0.3); transition: background .2s, box-shadow .2s, transform .1s; }
  button.eg-cell:active { transform: scale(0.92); }
  .eg-cell.lit { background: radial-gradient(circle at 40% 35%, color-mix(in srgb, var(--c) 40%, #fff), var(--c) 60%); box-shadow: 0 0 16px var(--c), inset 0 1px 0 rgba(255,255,255,0.5); }
  .eg-grid.small { gap: 3px; padding: 5px; } .eg-grid.small .eg-cell { border-radius: 4px; }
  .eg-lights .eg-cell { border-radius: 50%; background: radial-gradient(circle at 40% 35%, rgba(255,255,255,0.12), rgba(0,0,0,0.25)); box-shadow: inset 0 2px 4px rgba(255,255,255,0.06), inset 0 -3px 8px rgba(0,0,0,0.4); }
  .eg-lights .eg-cell.lit { background: radial-gradient(circle at 40% 35%, #fffdf0, #ffe38a 25%, var(--c) 70%); box-shadow: 0 0 22px 4px color-mix(in srgb, var(--c) 70%, #ffd27a), inset 0 -3px 6px rgba(0,0,0,0.15); }
  .eg-tile { aspect-ratio: 1; display: grid; place-items: center; border-radius: 12px; border: none; cursor: pointer; font-size: 26px; font-weight: 900; color: #4a3000; background: linear-gradient(180deg, color-mix(in srgb, var(--gold) 40%, #fff), var(--gold) 50%, color-mix(in srgb, var(--gold) 80%, #7a4a00)); box-shadow: inset 0 2px 0 rgba(255,255,255,0.6), inset 0 -4px 0 rgba(0,0,0,0.14), 0 4px 0 color-mix(in srgb, var(--gold) 40%, #000), 0 8px 14px rgba(0,0,0,0.3); transition: transform .12s cubic-bezier(.3,1.6,.5,1), box-shadow .12s; }
  .eg-tile:hover { transform: translateY(-2px); }
  .eg-tile:active { transform: translateY(3px); box-shadow: inset 0 2px 0 rgba(255,255,255,0.6), inset 0 -4px 0 rgba(0,0,0,0.14), 0 1px 0 color-mix(in srgb, var(--gold) 40%, #000), 0 2px 6px rgba(0,0,0,0.3); }
  .eg-tile.empty { background: rgba(0,0,0,0.25); box-shadow: inset 0 3px 8px rgba(0,0,0,0.5); cursor: default; }
  .eg-tile.sel { transform: translateY(-4px); box-shadow: 0 0 0 3px var(--ink), 0 10px 18px rgba(0,0,0,0.35); }
  .eg-tile.gone { animation: egGone .35s forwards; }
  @keyframes egGone { to { transform: scale(0.2) rotate(20deg); opacity: 0; visibility: hidden; } }
  .eg-sym { aspect-ratio: 1; border: none; border-radius: 10px; font-size: 20px; cursor: pointer; padding: 0; color: var(--ink); background: linear-gradient(180deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04)); box-shadow: inset 0 1px 0 rgba(255,255,255,0.15), 0 2px 0 rgba(0,0,0,0.3); transition: transform .1s, opacity .25s; }
  .eg-sym:hover:not(:disabled) { transform: scale(1.08); }
  .eg-sym.small { font-size: 14px; font-weight: 800; }
  .eg-sym:disabled { opacity: 0.18; cursor: default; transform: scale(0.9); }
  .eg-field { position: relative; height: 210px; border-radius: 18px; overflow: hidden; background: radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.1), transparent 60%), linear-gradient(180deg, rgba(0,0,0,0.15), rgba(0,0,0,0.35)); box-shadow: inset 0 2px 10px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,255,255,0.06); }
  .eg-field i { position: absolute; font-style: normal; font-size: 26px; animation: popIn .25s; }
  .eg-field.crowd { height: 250px; background: radial-gradient(ellipse at 50% 120%, rgba(90,160,70,0.35), transparent 70%), linear-gradient(180deg, rgba(0,0,0,0.1), rgba(0,0,0,0.3)); }
  .eg-crowd { position: absolute; cursor: pointer; user-select: none; transition: transform .15s; }
  .eg-crowd:hover { scale: 1.3; }
  .eg-num { position: absolute; width: 44px; height: 44px; border-radius: 50%; border: none; cursor: pointer; font-weight: 900; font-size: 19px; color: #3a2600; background: radial-gradient(circle at 35% 30%, #fff 0 8%, color-mix(in srgb, var(--gold) 50%, #fff) 20%, var(--gold) 60%, color-mix(in srgb, var(--gold) 60%, #000)); box-shadow: 0 4px 8px rgba(0,0,0,0.35); animation: popIn .3s backwards; transition: transform .15s, opacity .3s; }
  .eg-num:hover { transform: scale(1.1); }
  .eg-num.done { opacity: 0.15; transform: scale(0.7); }
  .eg-target { position: absolute; width: 48px; height: 48px; border-radius: 50%; border: none; cursor: crosshair; background: radial-gradient(circle, #fff 0 12%, #ff4d4d 13% 30%, #fff 31% 48%, #ff4d4d 49% 66%, #fff 67% 100%); box-shadow: 0 4px 10px rgba(0,0,0,0.4); animation: egTarget 1.3s linear forwards; }
  @keyframes egTarget { 0% { transform: scale(0); } 12% { transform: scale(1.1); } 20% { transform: scale(1); } 80% { opacity: 1; } 100% { transform: scale(0.6); opacity: 0; } }
  .eg-balloon { position: absolute; bottom: -90px; width: 40px; height: 80px; padding: 0; border: none; background: none; cursor: pointer; animation: egRise linear forwards; }
  .eg-balloon svg { width: 100%; height: 100%; overflow: visible; }
  @keyframes egRise { to { transform: translateY(-330px) rotate(6deg); } }
  .eg-holes { background: radial-gradient(ellipse at 50% 100%, rgba(90,160,70,0.45), rgba(40,90,40,0.35)); }
  .eg-holes .eg-hole { position: relative; aspect-ratio: 1.2; padding: 0; border: none; cursor: pointer; overflow: hidden; border-radius: 50% 50% 46% 46%; background: radial-gradient(ellipse at 50% 78%, #1a0f08 0 30%, #3a2414 31% 42%, transparent 43%); }
  .eg-hole .mole { position: absolute; left: 50%; bottom: 14%; width: 54%; height: 70%; translate: -50% 0; border-radius: 50% 50% 30% 30%; background: radial-gradient(circle at 40% 30%, #a77b56, #7a5236 60%, #5a3a24); animation: egMole .22s cubic-bezier(.3,1.6,.5,1); clip-path: inset(0 0 22% 0); }
  .eg-hole .mole::before, .eg-hole .mole::after { content: ''; position: absolute; top: 26%; width: 12%; height: 14%; border-radius: 50%; background: #1a0f08; box-shadow: inset 1px 1px 0 rgba(255,255,255,0.6); }
  .eg-hole .mole::before { left: 28%; } .eg-hole .mole::after { right: 28%; }
  .eg-hole .mole i { position: absolute; left: 50%; top: 42%; width: 22%; height: 14%; translate: -50% 0; border-radius: 50%; background: #f28aa0; }
  .eg-hole .mole.hit { animation: egMoleHit .3s forwards; }
  @keyframes egMole { from { transform: translateY(80%); } }
  @keyframes egMoleHit { to { transform: translateY(80%) scaleY(0.6); } }
  .eg-hole .pow { position: absolute; inset: 0; display: grid; place-items: center; font-size: 34px; color: var(--gold); text-shadow: 0 0 12px var(--gold); animation: egPow .4s ease-out forwards; }
  @keyframes egPow { from { transform: scale(0.3) rotate(-30deg); } to { transform: scale(1.4); opacity: 0; } }
  .eg-react { width: 100%; min-height: 84px !important; font-size: 24px; border-radius: 20px !important; }
  .eg-react.wait { background: radial-gradient(circle at 50% 30%, #ff7a7a, #b8262b) !important; color: #fff; box-shadow: 0 0 30px rgba(255,60,60,0.45) !important; }
  .eg-react.go { background: radial-gradient(circle at 50% 30%, #8fffb8, #1fae5b) !important; color: #032; box-shadow: 0 0 40px rgba(60,255,140,0.6) !important; animation: popIn .15s; }
  .eg-pump { position: relative; height: 18px; border-radius: 9px; overflow: hidden; background: rgba(0,0,0,0.35); box-shadow: inset 0 2px 5px rgba(0,0,0,0.5); }
  .eg-fill { position: absolute; left: 0; top: 0; bottom: 0; width: 0; background: linear-gradient(90deg, color-mix(in srgb, var(--gold) 60%, #fff), var(--gold), #ff8a3d); box-shadow: 0 0 10px color-mix(in srgb, var(--gold) 60%, transparent); }
  .eg-zone { position: absolute; top: 0; bottom: 0; z-index: 1; background: rgba(76,217,138,0.35); box-shadow: inset 0 0 0 2px rgba(76,217,138,0.9), 0 0 12px rgba(76,217,138,0.6); border-radius: 4px; }
  .eg-bal { height: 150px; display: flex; justify-content: center; align-items: flex-end; }
  .eg-bal svg { width: calc(30px + 70px * var(--v, 0)); height: calc(60px + 140px * var(--v, 0)); max-height: 150px; overflow: visible; transition: width .05s, height .05s; transform-origin: 50% 100%; }
  .eg-jar { position: relative; width: 140px; height: 160px; margin: 16px auto 4px; border-radius: 22px 22px 30px 30px; overflow: hidden; background: rgba(200,230,255,0.08); border: 3px solid rgba(230,245,255,0.5); box-shadow: inset 8px 0 0 rgba(255,255,255,0.12), inset 0 -10px 20px rgba(0,0,0,0.3); }
  .eg-jar .eg-fill { top: auto; bottom: 0; width: 100% !important; height: 0; background: radial-gradient(circle at 20% 30%, rgba(255,255,255,0.6) 0 3px, transparent 4px) 0 0 / 22px 22px, radial-gradient(circle at 70% 70%, rgba(255,255,255,0.4) 0 3px, transparent 4px) 0 0 / 26px 26px, linear-gradient(180deg, color-mix(in srgb, var(--c) 70%, #fff), var(--c)); transition: height .12s cubic-bezier(.3,1.5,.5,1); }
  .eg-jar .lid { position: absolute; left: 50%; top: -14px; width: 90px; height: 16px; translate: -50% 0; border-radius: 4px; background: linear-gradient(180deg, #d9dde4, #8d939d); }
  .eg-jar { overflow: visible; } .eg-jar .eg-fill { border-radius: 0 0 26px 26px; }
  .eg-lamp { position: relative; width: 84px; height: 84px; margin: 10px auto; border-radius: 50%; background: radial-gradient(circle at 40% 35%, rgba(255,255,255,0.15), rgba(0,0,0,0.3)); box-shadow: inset 0 -4px 10px rgba(0,0,0,0.4), 0 0 0 6px rgba(255,255,255,0.05); transition: background .08s, box-shadow .08s; }
  .eg-lamp.on { background: radial-gradient(circle at 40% 35%, #fff, var(--gold) 50%, color-mix(in srgb, var(--gold) 60%, #000)); box-shadow: 0 0 40px var(--gold), 0 0 0 6px color-mix(in srgb, var(--gold) 30%, transparent); }
  .eg-lamp::after { content: ''; position: absolute; inset: -6px; border-radius: 50%; border: 2px solid var(--gold); opacity: 0; }
  .eg-lamp.on::after { animation: egRing .5s ease-out; }
  @keyframes egRing { from { opacity: 0.8; transform: scale(1); } to { opacity: 0; transform: scale(1.6); } }
  .eg-hanoi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 0 4px; }
  .eg-peg { position: relative; height: 140px; display: flex; flex-direction: column-reverse; align-items: center; justify-content: flex-start; gap: 3px; padding: 0 0 12px; border: none; border-radius: 12px; cursor: pointer; background: linear-gradient(90deg, transparent calc(50% - 4px), #c99a5c calc(50% - 4px), #8a6038 calc(50% + 4px), transparent calc(50% + 4px)) 0 14px / 100% calc(100% - 14px) no-repeat, linear-gradient(180deg, transparent calc(100% - 12px), #7d5430 calc(100% - 12px)); transition: background-color .2s; }
  .eg-peg:hover { background-color: rgba(255,255,255,0.05); }
  .eg-peg.held { background-color: color-mix(in srgb, var(--gold) 14%, transparent); }
  .eg-peg.held i:last-child { transform: translateY(-14px); box-shadow: 0 10px 12px rgba(0,0,0,0.35); }
  .eg-peg i { position: relative; height: 20px; border-radius: 10px; background-image: linear-gradient(180deg, rgba(255,255,255,0.45), transparent 50%, rgba(0,0,0,0.2)) !important; box-shadow: 0 2px 3px rgba(0,0,0,0.35); transition: transform .2s cubic-bezier(.3,1.6,.5,1); }
  .eg-maze { display: grid; grid-template-columns: repeat(7, 1fr); width: 100%; aspect-ratio: 1; padding: 6px; border-radius: 14px; background: radial-gradient(circle at 50% 40%, rgba(255,255,255,0.06), rgba(0,0,0,0.3)); box-shadow: inset 0 2px 10px rgba(0,0,0,0.5); }
  .eg-maze i { border-style: solid; border-color: color-mix(in srgb, var(--gold) 75%, #fff); display: grid; place-items: center; font-style: normal; font-size: 22px; color: var(--gold); text-shadow: 0 0 10px var(--gold); cursor: pointer; box-sizing: border-box; filter: drop-shadow(0 0 2px color-mix(in srgb, var(--gold) 60%, transparent)); }
  .eg-maze .eg-me { width: 62%; height: 62%; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff, #7fdcff 50%, #2a7aa6); box-shadow: 0 0 12px #7fdcff; animation: popIn .2s; }
  .eg-maze .eg-goal { display: block; animation: egTwinkleMaze 1.4s ease-in-out infinite alternate; }
  @keyframes egTwinkleMaze { to { transform: scale(1.25) rotate(20deg); } }
  .eg-dials { display: flex; justify-content: center; gap: 14px; padding: 16px 12px 10px; border-radius: 20px; background: radial-gradient(circle at 30% 20%, #8d939d, #4a4f58 60%, #2c3036); box-shadow: inset 0 2px 0 rgba(255,255,255,0.3), inset 0 -4px 8px rgba(0,0,0,0.5), 0 8px 18px rgba(0,0,0,0.4); }
  .eg-dial { display: flex; flex-direction: column; align-items: center; gap: 6px; }
  .eg-dial b { font-size: 36px; width: 58px; line-height: 1.3; text-align: center; border-radius: 10px; color: #8fffb8; font-family: ui-monospace, Menlo, monospace; background: #0c1410; box-shadow: inset 0 3px 8px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.25); text-shadow: 0 0 10px rgba(143,255,184,0.7); }
  .eg-dial button { width: 44px; height: 28px; border: none; border-radius: 8px; cursor: pointer; color: #2c3036; font-size: 13px; background: linear-gradient(180deg, #f4f6f8, #b8bcc4); box-shadow: 0 2px 0 #6e737c, inset 0 1px 0 #fff; }
  .eg-dial button:active { transform: translateY(2px); box-shadow: 0 0 0 #6e737c; }
  .eg-dial small { color: var(--gold); font-weight: 900; height: 1.2em; font-size: 18px; }
  .eg-rows { display: flex; flex-direction: column; gap: 5px; max-height: 210px; overflow: auto; padding: 6px; border-radius: 14px; background: rgba(0,0,0,0.25); box-shadow: inset 0 2px 8px rgba(0,0,0,0.4); min-height: 40px; scrollbar-width: none; }
  .eg-row { display: flex; align-items: center; gap: 6px; padding: 3px 8px; border-radius: 999px; background: rgba(255,255,255,0.05); animation: popIn .2s; }
  .eg-row i, .eg-peg-c { width: 26px; height: 26px; border-radius: 50%; border: none; box-shadow: inset -2px -3px 4px rgba(0,0,0,0.3), inset 2px 2px 3px rgba(255,255,255,0.4), 0 2px 3px rgba(0,0,0,0.3); }
  .eg-peg-c { width: 36px; height: 36px; cursor: pointer; transition: transform .1s; }
  .eg-peg-c:hover { transform: scale(1.12); }
  .eg-row small { margin-left: auto; letter-spacing: 2px; color: var(--gold); }
  .eg-cups { position: relative; height: 130px; border-radius: 16px; background: linear-gradient(180deg, transparent 60%, rgba(0,0,0,0.25)); }
  .eg-cup { position: absolute; top: 12px; width: 28%; height: 110px; padding: 0; border: none; background: none; cursor: pointer; transition: left .35s cubic-bezier(.5,0,.5,1); }
  .eg-cup b { position: absolute; left: 12%; right: 12%; bottom: 6px; height: 86px; clip-path: polygon(14% 0, 86% 0, 100% 100%, 0 100%); border-radius: 4px; background: linear-gradient(90deg, rgba(0,0,0,0.3), transparent 30%, rgba(255,255,255,0.3) 45%, transparent 60%, rgba(0,0,0,0.35)), linear-gradient(180deg, color-mix(in srgb, var(--c) 70%, #fff), var(--c)); transition: transform .3s cubic-bezier(.3,1.4,.5,1); }
  .eg-cup b::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 8px; background: rgba(255,255,255,0.35); }
  .eg-cup.lift b { transform: translateY(-46px) rotate(-6deg); }
  .eg-cup i { position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%); font-size: 26px; font-style: normal; }
  .eg-spin { position: relative; width: 180px; height: 180px; margin: 4px auto; border-radius: 50%; background: repeating-conic-gradient(rgba(255,255,255,0.35) 0 1deg, transparent 1deg 15deg), radial-gradient(circle, #1c232b 55%, #0f1418 70%); box-shadow: 0 0 0 8px #3a4048, 0 0 0 10px #8d939d, 0 10px 24px rgba(0,0,0,0.5), inset 0 4px 14px rgba(0,0,0,0.8); }
  .eg-gold { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from var(--z, 0deg), color-mix(in srgb, var(--gold) 80%, transparent) 0 40deg, transparent 40deg); -webkit-mask: radial-gradient(circle, transparent 40%, #000 41%); mask: radial-gradient(circle, transparent 40%, #000 41%); filter: drop-shadow(0 0 6px var(--gold)); }
  .eg-needle { position: absolute; left: 50%; top: 12px; width: 4px; height: 78px; margin-left: -2px; border-radius: 2px; background: linear-gradient(180deg, #ff4d4d, #fff); transform-origin: 50% 78px; box-shadow: 0 0 6px rgba(255,77,77,0.7); }
  .eg-spin::after { content: ''; position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff, #8d939d 60%, #3a4048); }
  .eg-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .eg-swatch { aspect-ratio: 0.55; border: none; border-radius: 10px; cursor: pointer; box-shadow: inset 0 2px 0 rgba(255,255,255,0.35), inset 0 -6px 10px rgba(0,0,0,0.2), 0 4px 8px rgba(0,0,0,0.3); transition: transform .15s cubic-bezier(.3,1.6,.5,1); }
  .eg-swatch.sel { transform: translateY(-8px); box-shadow: 0 0 0 3px var(--ink), 0 10px 16px rgba(0,0,0,0.4); }
  .eg-dpad { display: grid; grid-template-columns: repeat(3, 56px); grid-template-rows: repeat(2, 48px); gap: 6px; justify-content: center; }
  .eg-dpad .up { grid-column: 2; grid-row: 1; } .eg-dpad .left { grid-column: 1; grid-row: 2; } .eg-dpad .down { grid-column: 2; grid-row: 2; } .eg-dpad .right { grid-column: 3; grid-row: 2; }
  .egg-card .eg-dpad .btn.eg-b { min-height: 0; font-size: 22px; padding: 0; }
  .eg-snake { touch-action: none; display: grid; grid-template-columns: repeat(10, 1fr); gap: 2px; aspect-ratio: 1; padding: 6px; border-radius: 14px; background: radial-gradient(circle, rgba(90,160,70,0.25), rgba(0,0,0,0.3)); box-shadow: inset 0 2px 10px rgba(0,0,0,0.5); }
  .eg-snake i { border-radius: 4px; font-style: normal; font-size: 14px; display: grid; place-items: center; background: rgba(255,255,255,0.03); }
  .eg-snake i.on { border-radius: 40%; background: radial-gradient(circle at 40% 35%, #a8f0a0, #3fae4a 70%); box-shadow: 0 0 6px rgba(80,220,100,0.5); }
  .eg-snake i.head { border-radius: 45%; background: radial-gradient(circle at 30% 35%, #1a1a1a 0 9%, transparent 10%), radial-gradient(circle at 70% 35%, #1a1a1a 0 9%, transparent 10%), radial-gradient(circle at 40% 35%, #c8ffbf, #3fae4a 70%); }
  .eg-snake i.food { animation: egTwinkleMaze 0.8s ease-in-out infinite alternate; }
  .eg-stack { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; padding: 8px; border-radius: 14px; background: rgba(0,0,0,0.3); box-shadow: inset 0 2px 10px rgba(0,0,0,0.5); }
  .eg-stack i { aspect-ratio: 1; border-radius: 5px; background: rgba(255,255,255,0.04); }
  .eg-stack i.on { background: linear-gradient(180deg, color-mix(in srgb, var(--c) 50%, #fff), var(--c)); box-shadow: 0 0 10px var(--c), inset 0 1px 0 rgba(255,255,255,0.5); }
  .eg-mouth { position: absolute; left: 50%; top: 12%; width: 96px; height: 86px; translate: -50% 0; border-radius: 50% 50% 44% 44%; background: radial-gradient(circle at 35% 25%, color-mix(in srgb, var(--c) 50%, #fff), var(--c) 55%, color-mix(in srgb, var(--c) 60%, #000)); box-shadow: 0 8px 14px rgba(0,0,0,0.35); animation: egIdle 2.4s ease-in-out infinite; }
  .eg-mouth .eye { position: absolute; top: 22%; left: 24%; width: 16px; height: 18px; border-radius: 50%; background: radial-gradient(circle at 60% 40%, #111 0 35%, #fff 37%); }
  .eg-mouth .eye.r { left: auto; right: 24%; }
  .eg-mouth .maw { position: absolute; left: 50%; top: 52%; width: 40px; height: 28px; translate: -50% 0; border-radius: 40% 40% 50% 50%; background: radial-gradient(ellipse at 50% 80%, #ff7a8a 0 30%, #5a0f1c 32%); transition: height .15s; }
  .eg-mouth.chomp .maw { animation: egChomp .4s; }
  .eg-mouth.happy .maw { height: 12px; border-radius: 0 0 50% 50%; background: #5a0f1c; }
  .eg-mouth.happy .eye { height: 6px; border-radius: 6px 6px 0 0; background: #111; top: 28%; }
  @keyframes egChomp { 30% { height: 4px; } 60% { height: 30px; } }
  @keyframes egIdle { 50% { transform: translateY(-4px) scale(1.02, 0.98); } }
  .eg-treat { position: absolute; font-size: 30px; cursor: grab; touch-action: none; filter: drop-shadow(0 4px 4px rgba(0,0,0,0.35)); transition: scale .15s; }
  .eg-treat:hover { scale: 1.15; }
  .eg-pond { position: relative; height: 140px; border-radius: 18px; overflow: hidden; background: linear-gradient(180deg, #4aa8d6 0, #2a6f97 45%, #123a56); box-shadow: inset 0 4px 14px rgba(0,0,0,0.45); }
  .eg-waves { position: absolute; left: 0; right: 0; top: 0; height: 14px; background: radial-gradient(circle at 10px -4px, transparent 12px, rgba(255,255,255,0.35) 13px, transparent 15px) 0 0 / 20px 14px repeat-x; animation: egWaves 3s linear infinite; }
  @keyframes egWaves { to { background-position: 20px 0; } }
  .eg-hook { position: absolute; left: 50%; top: -6px; width: 30px; height: 120px; translate: -50% 0; overflow: visible; transform-origin: 50% 0; }
  .eg-pond.cast .eg-hook { animation: egCast .5s; }
  @keyframes egCast { 40% { transform: translateY(16px); } }
  .eg-fish { position: absolute; top: 88px; width: 46px; height: 18px; margin-left: -23px; border-radius: 60% 40% 40% 60% / 50%; background: radial-gradient(circle at 76% 40%, #111 0 6%, transparent 7%), linear-gradient(180deg, color-mix(in srgb, var(--a) 60%, #fff), var(--a)); }
  .eg-fish u { position: absolute; left: -12px; top: 2px; width: 14px; height: 14px; background: var(--a); clip-path: polygon(100% 50%, 0 0, 25% 50%, 0 100%); }
  .eg-bubbles { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; padding: 10px; border-radius: 16px; touch-action: none; background: linear-gradient(135deg, rgba(200,230,255,0.12), rgba(200,230,255,0.04)); box-shadow: inset 0 0 0 1px rgba(255,255,255,0.12); }
  .eg-bubbles i { aspect-ratio: 1; border-radius: 50%; cursor: pointer; background: radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0 9%, rgba(255,255,255,0.3) 12%, rgba(200,230,255,0.12) 45%, rgba(255,255,255,0.28) 72%, rgba(255,255,255,0.08) 100%); box-shadow: inset 0 -4px 8px rgba(255,255,255,0.12), 0 3px 6px rgba(0,0,0,0.25); transition: transform .12s; }
  .eg-bubbles i:hover { transform: scale(1.06); }
  .eg-bubbles i.popped { background: radial-gradient(circle, rgba(255,255,255,0.05), rgba(255,255,255,0.12)); box-shadow: inset 0 2px 4px rgba(0,0,0,0.35); transform: scale(0.8); clip-path: polygon(0 20%, 20% 0, 50% 12%, 80% 0, 100% 22%, 88% 50%, 100% 80%, 76% 100%, 50% 88%, 22% 100%, 0 78%, 12% 50%); cursor: default; }
  .eg-memory { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; perspective: 700px; }
  .eg-mcard { position: relative; aspect-ratio: 3 / 4; padding: 0; border: none; background: none; cursor: pointer; transform-style: preserve-3d; transition: transform .45s cubic-bezier(.3,1.3,.5,1); }
  .eg-mcard:hover:not(.up) { transform: translateY(-3px) rotateY(8deg); }
  .eg-mcard.up { transform: rotateY(180deg); }
  .eg-mcard span { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 10px; backface-visibility: hidden; -webkit-backface-visibility: hidden; font-size: 26px; box-shadow: 0 4px 10px rgba(0,0,0,0.35); }
  .eg-mcard .b { color: transparent; background: radial-gradient(circle, color-mix(in srgb, var(--gold) 50%, #fff) 0 14%, transparent 15%), repeating-linear-gradient(45deg, rgba(255,255,255,0.12) 0 6px, transparent 6px 12px), linear-gradient(135deg, var(--gold), color-mix(in srgb, var(--gold) 55%, #000)); box-shadow: inset 0 0 0 3px rgba(255,255,255,0.35), 0 4px 10px rgba(0,0,0,0.35); }
  .eg-mcard .f { background: linear-gradient(180deg, #ffffff, #ece7da); transform: rotateY(180deg); }
  .eg-mcard.match .f { box-shadow: 0 0 0 3px var(--ok), 0 0 18px var(--ok); animation: egMatch .5s; }
  @keyframes egMatch { 50% { scale: 1.08; } }
  .eg-echo { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 240px; aspect-ratio: 1; margin: 4px auto; padding: 8px; border-radius: 50%; background: #11151a; box-shadow: 0 10px 24px rgba(0,0,0,0.5), inset 0 0 0 4px rgba(255,255,255,0.06); }
  .eg-echo button { border: none; cursor: pointer; background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--c) 55%, #000), color-mix(in srgb, var(--c) 35%, #000)); box-shadow: inset 0 2px 0 rgba(255,255,255,0.12); transition: background .08s, box-shadow .08s, filter .08s; }
  .eg-echo button:nth-child(1) { border-radius: 100% 0 0 0; } .eg-echo button:nth-child(2) { border-radius: 0 100% 0 0; } .eg-echo button:nth-child(3) { border-radius: 0 0 0 100%; } .eg-echo button:nth-child(4) { border-radius: 0 0 100% 0; }
  .eg-echo button.lit, .eg-echo button:active { background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--c) 40%, #fff), var(--c)); box-shadow: 0 0 30px var(--c), inset 0 0 20px rgba(255,255,255,0.5); filter: brightness(1.1); }
  .eg-echo::after { content: ''; position: absolute; left: 50%; top: 50%; width: 34%; height: 34%; translate: -50% -50%; border-radius: 50%; background: radial-gradient(circle at 40% 30%, #3a4048, #11151a); box-shadow: 0 0 0 8px #11151a, inset 0 2px 0 rgba(255,255,255,0.15); pointer-events: none; }
  .eg-ttt { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; padding: 6px; border-radius: 16px; background: color-mix(in srgb, var(--gold) 55%, transparent); box-shadow: 0 8px 20px rgba(0,0,0,0.35); }
  .eg-ttt button { aspect-ratio: 1; padding: 14%; border: none; border-radius: 10px; cursor: pointer; background: color-mix(in srgb, var(--panel) 92%, #000); box-shadow: inset 0 3px 8px rgba(0,0,0,0.4); transition: background .15s; }
  .eg-ttt button:not(.on):hover { background: color-mix(in srgb, var(--panel) 80%, #fff); }
  .eg-ttt svg { width: 100%; height: 100%; overflow: visible; fill: none; stroke-width: 5; stroke-linecap: round; }
  .eg-ttt .x svg { stroke: var(--gold); filter: drop-shadow(0 0 6px var(--gold)); }
  .eg-ttt .o svg { stroke: #7fdcff; filter: drop-shadow(0 0 6px #7fdcff); }
  .eg-ttt path, .eg-ttt circle { stroke-dasharray: 80; stroke-dashoffset: 80; animation: egDraw .35s ease-out forwards; }
  @keyframes egDraw { to { stroke-dashoffset: 0; } }
  .eg-dice { display: flex; justify-content: center; gap: 22px; padding: 18px 0 8px; perspective: 500px; }
  .eg-die { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; width: 72px; height: 72px; padding: 10px; box-sizing: border-box; border-radius: 16px; background: radial-gradient(circle at 30% 25%, #ffffff, #ebe5d6 70%, #cfc6b0); box-shadow: inset 0 -4px 6px rgba(0,0,0,0.15), 0 8px 14px rgba(0,0,0,0.4); }
  .eg-die i { border-radius: 50%; }
  .eg-die i.p { background: radial-gradient(circle at 40% 35%, #555, #111); box-shadow: inset 0 1px 1px rgba(255,255,255,0.3); }
  .eg-die.roll { animation: egRoll .55s cubic-bezier(.3,1.3,.5,1); }
  .eg-die.roll:nth-child(2) { animation-duration: .65s; }
  @keyframes egRoll { 0% { transform: translateY(0) rotateX(0) rotateZ(0); } 40% { transform: translateY(-40px) rotateX(360deg) rotateZ(90deg); } 100% { transform: none; } }
  .eg-dice.pair .eg-die { box-shadow: 0 0 0 3px var(--gold), 0 0 22px var(--gold), 0 8px 14px rgba(0,0,0,0.4); }
  .eg-letter { min-width: 40px; height: 48px; padding: 0 8px; border: none; border-radius: 8px; cursor: pointer; font: inherit; font-size: 24px; font-weight: 900; color: #3a2410; background: linear-gradient(180deg, #f6e3bb, #e2c48c); box-shadow: inset 0 2px 0 rgba(255,255,255,0.6), 0 4px 0 #a8834a, 0 6px 10px rgba(0,0,0,0.3); transition: transform .12s cubic-bezier(.3,1.6,.5,1), opacity .2s; }
  .eg-letter:hover:not(:disabled) { transform: translateY(-3px) rotate(-3deg); }
  .eg-letter:disabled { opacity: 0.25; transform: translateY(4px); box-shadow: 0 0 0 #a8834a; cursor: default; }
  .eg-catch { position: absolute; inset: 0; z-index: 10; background: rgba(0,0,0,0.5); backdrop-filter: blur(3px); cursor: none; touch-action: none; }
  .eg-hud { position: absolute; top: 3vh; left: 50%; transform: translateX(-50%); padding: 6px 22px; border-radius: 999px; font-size: clamp(22px, 2vw, 44px); font-weight: 900; color: var(--gold); background: rgba(0,0,0,0.4); box-shadow: inset 0 0 0 1px rgba(255,255,255,0.15); }
  .eg-basket { position: absolute; bottom: 30px; left: 50%; width: 110px; height: 64px; transform: translateX(-50%); pointer-events: none; }
  .eg-basket i { position: absolute; inset: 0; border-radius: 6px 6px 40px 40px; background: repeating-linear-gradient(45deg, rgba(0,0,0,0.18) 0 6px, transparent 6px 12px), repeating-linear-gradient(-45deg, rgba(0,0,0,0.18) 0 6px, transparent 6px 12px), linear-gradient(180deg, #d9a35a, #8a5a2a); box-shadow: inset 0 6px 0 #6b4220, 0 8px 16px rgba(0,0,0,0.45); }
  .eg-drop { position: absolute; top: 0; font-style: normal; font-size: 44px; pointer-events: none; filter: drop-shadow(0 6px 6px rgba(0,0,0,0.4)); }
  .eg-quit { position: absolute; top: 3vh; right: 3vw; }
  .eg-over { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; animation: fadeIn .3s; }
  .eg-over b { font-size: clamp(40px, 5vw, 100px); color: var(--gold); text-shadow: 0 0 30px color-mix(in srgb, var(--gold) 60%, transparent); }
  `;

  // Which 5 games and 10 toys a theme's page has: always the same ones for the same theme
  const SPOTS = { ground: ['g1', 'g4', 'g2', 'g5', 'g3', 'g6'], hang: ['h1', 'h2'] };
  window.QUIZ_EGG_GAMES = Object.fromEntries(Object.values(GAMES).map((g) => [g.id, { icon: g.icon, name: g.name, how: g.how }]));
  window.QUIZ_EGG_PICK = (theme) => {
    const r = seeded(hash(`egg:${theme}`));
    const games = shuffle(Object.keys(GAMES), r).slice(0, 5);
    const toys = [], used = { ground: 0, hang: 0 };
    for (const id of shuffle(Object.keys(TOYS), r)) { if (toys.length >= 10) break; const k = TOYS[id].box; if (k) { if (used[k] >= SPOTS[k].length) continue; used[k] += 1; } toys.push(id); }
    return { games, toys };
  };

  // Creatures that fly stay in the sky; the others walk on the ground
  const FLIERS = new Set(['🐝', '🦋', '🦉', '🐦', '🛸', '👻', '🦇', '🐞', '🪄', '🧚', '🐉', '🎈', '🚀']);
  // Emoji animals face left unless listed; front-facing ones are never mirrored
  const FACE_RIGHT = new Set(['🐌', '🦎', '🚀', '🪄']);
  const FACE_FRONT = new Set(['🐞', '🦋', '🐸', '🦉', '🦊', '🐙', '🦀', '📜', '🗝️', '🔮', '🎩', '🧭', '👻', '🛸', '🤖', '🍒', '⛄', '🧝', '🐭', '🦇', '🧚', '🎈', '🐛']);
  const facing = (who, dir) => (FACE_FRONT.has(who) ? false : FACE_RIGHT.has(who) ? dir < 0 : dir > 0) ? ' scaleX(-1)' : '';
  const LURES = ['🐞', '🦋', '🐌', '🐝', '🦔', '🐸', '🦉', '🐿️', '🐢', '🦊', '🐙', '🦀', '🐧', '🐇', '📜', '🗝️', '🔮', '🎩', '🧭', '🪄'];

  // ---- The landscape: layered hills fading into the sky, drawn scenery and the life living in it ----
  const rgb = (c) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = '#000'; x.fillStyle = c; const v = x.fillStyle; return v[0] === '#' ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) : (v.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); };
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
  const glowA = (c, a) => `rgba(${rgb(c).join(',')},${a})`;
  // Animals that live in the scene, only for the look: [creature, how it moves]
  const CRITTERS = {
    pines: [['🦌', 'graze'], ['🐇', 'hop'], ['🦌', 'graze']],
    woods: [['🦔', 'walk'], ['🐇', 'hop'], ['🐈', 'sit']],
    meadow: [['🐑', 'graze'], ['🐑', 'graze'], ['🐇', 'hop']],
    city: [['🐈', 'walk'], ['🐕', 'walk']],
    palms: [],
    hills: [['🐇', 'hop'], ['🦔', 'walk']],
  };
  const SCENE_CSS = `
    .egg-scene .eg-smoke { transform-box: fill-box; transform-origin: center; animation: egSmoke 6s linear infinite; opacity: 0; }
    @keyframes egSmoke { 0% { transform: translate(0, 0) scale(0.5); opacity: 0; } 15% { opacity: 0.35; } 100% { transform: translate(40px, -110px) scale(2.6); opacity: 0; } }
    .egg-scene .eg-blades { animation: egSpin 9s linear infinite; }
    @keyframes egSpin { to { transform: rotate(360deg); } }
    .egg-scene .eg-win.tw { animation: egWin 7s steps(1) infinite; }
    @keyframes egWin { 40% { opacity: 0.15; } 70% { opacity: 1; } }
    .egg-scene .eg-mist { animation: egMist 14s ease-in-out infinite alternate; }
    @keyframes egMist { from { opacity: 0.45; transform: translateX(-30px); } to { opacity: 1; transform: translateX(30px); } }
    .egg-scene .eg-glowwin { animation: egFlicker 3s ease-in-out infinite alternate; }
    @keyframes egFlicker { 50% { opacity: 0.75; } }
  `;

  function buildScene(page, kit, c) {
    if (!document.getElementById('egg-scene-css')) { const st = el('style'); st.id = 'egg-scene-css'; st.textContent = SCENE_CSS + (typeof scalePx === 'function' ? scalePx(TOY_CSS + GAME_CSS) : TOY_CSS + GAME_CSS); document.head.appendChild(st); }
    const sc = kit.scene || {};
    const kind = CRITTERS[sc.kind] ? sc.kind : 'woods';
    const orb = sc.orb || 'moon', glow = sc.glow || c.colors[0];
    const [back, front] = kit.ground && kit.ground.length >= 2 ? kit.ground : ['#2f6b45', '#163a27'];
    const sky = getComputedStyle(document.documentElement).getPropertyValue('--bg1').trim() || '#0b1020';
    const R = seeded(hash(`scene:${kit.theme}`)), rr = (a, b) => rand(a, b, R);
    const W = 1920, H = 400, FRONT = 228;
    const ridge = (base, amp) => { const ph = [R() * 6.28, R() * 6.28, R() * 6.28], f = [1 + R(), 2.5 + R() * 2, 6 + R() * 5]; return (x) => base - amp * (0.6 * Math.sin((x / W) * 6.28 * f[0] + ph[0]) + 0.3 * Math.sin((x / W) * 6.28 * f[1] + ph[1]) + 0.1 * Math.sin((x / W) * 6.28 * f[2] + ph[2])); };
    const hillPath = (y) => { let d = `M-40,${H} `; for (let x = -40; x <= W + 40; x += 16) d += `L${x},${y(x).toFixed(1)} `; return `${d}L${W + 40},${H} Z`; };
    const flat = kind === 'palms' || kind === 'city';
    // Farther hills take on the sky's colour and lose contrast
    const L = [
      { y: ridge(kind === 'palms' ? 120 : 95, kind === 'palms' ? 60 : 34), fill: mix(back, sky, 0.62), k: 0.38 },
      { y: ridge(140, kind === 'palms' ? 40 : 26), fill: mix(back, sky, 0.32), k: 0.6 },
      { y: ridge(184, flat ? 8 : 20), fill: back, k: 0.8 },
      { y: flat ? () => FRONT : ridge(FRONT, 12), fill: front, k: 1 },
    ];
    const pine = (x, y, h) => { const w = h * 0.6, p = [[0, -h], [0.34, -0.62], [0.16, -0.62], [0.46, -0.32], [0.24, -0.32], [0.58, -0.06], [0.07, -0.06], [0.07, 0.04]]; const pts = [...p.map(([a, b], i) => i ? [x + a * w, y + b * h] : [x, y + b]), ...p.slice(1).reverse().map(([a, b]) => [x - a * w, y + b * h])]; return `<path d="M${pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' L')} Z"/>`; };
    const tree = (x, y, h) => `<rect x="${(x - h * 0.04).toFixed(1)}" y="${(y - h * 0.5).toFixed(1)}" width="${(h * 0.08).toFixed(1)}" height="${(h * 0.52).toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${(y - h * 0.7).toFixed(1)}" r="${(h * 0.3).toFixed(1)}"/><circle cx="${(x - h * 0.2).toFixed(1)}" cy="${(y - h * 0.5).toFixed(1)}" r="${(h * 0.21).toFixed(1)}"/><circle cx="${(x + h * 0.2).toFixed(1)}" cy="${(y - h * 0.53).toFixed(1)}" r="${(h * 0.2).toFixed(1)}"/>`;
    const palm = (x, y, h) => { const lean = rr(-0.25, 0.25) * h, tx = x + lean, ty = y - h; const F = [[-0.55, 0.12], [-0.42, -0.16], [-0.12, -0.26], [0.18, -0.24], [0.46, -0.12], [0.56, 0.16]]; return `<path d="M${x},${y} Q${(x + lean * 0.2).toFixed(1)},${(y - h * 0.5).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}" fill="none" stroke="currentColor" stroke-width="${(h * 0.045).toFixed(1)}" stroke-linecap="round"/>${F.map(([a, b]) => { const ex = tx + a * h, ey = ty + b * h, mx = (tx + ex) / 2, my = (ty + ey) / 2 - h * 0.12; return `<path d="M${tx.toFixed(1)},${ty.toFixed(1)} Q${mx.toFixed(1)},${(my - h * 0.05).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} Q${mx.toFixed(1)},${(my + h * 0.05).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} Z"/>`; }).join('')}`; };
    const cabin = (x, y, s) => `<rect x="${x - s / 2}" y="${y - s * 0.6}" width="${s}" height="${s * 0.64}"/><path d="M${x - s * 0.64},${y - s * 0.56} L${x},${y - s * 1.06} L${x + s * 0.64},${y - s * 0.56} Z"/><rect x="${x + s * 0.2}" y="${y - s * 1.02}" width="${s * 0.13}" height="${s * 0.32}"/>`;
    const cabinLight = (x, y, s) => `<rect class="eg-glowwin" x="${x - s * 0.3}" y="${y - s * 0.42}" width="${s * 0.22}" height="${s * 0.18}" fill="#ffd27a"/><circle cx="${x - s * 0.19}" cy="${y - s * 0.33}" r="${s * 0.5}" fill="url(#eg-warm)"/>${[0, 2, 4].map((d) => `<circle class="eg-smoke" cx="${x + s * 0.265}" cy="${y - s * 1.06}" r="${s * 0.09}" fill="${glowA('#ffffff', 0.5)}" style="animation-delay:-${d}s"/>`).join('')}`;
    const windmill = (x, y, h) => [`<path d="M${x - h * 0.11},${y + 2} L${x - h * 0.05},${y - h} L${x + h * 0.05},${y - h} L${x + h * 0.11},${y + 2} Z"/>`, `<g class="eg-blades" style="transform-origin:${x}px ${y - h}px">${[0, 90, 180, 270].map((a) => `<path transform="rotate(${a} ${x} ${y - h})" d="M${x - h * 0.03},${y - h} L${x - h * 0.06},${y - h - h * 0.62} L${x + h * 0.05},${y - h - h * 0.62} L${x + h * 0.03},${y - h} Z"/>`).join('')}</g><circle cx="${x}" cy="${y - h}" r="${h * 0.05}"/>`];
    const lamp = (x, y, h) => `<rect x="${x - 2}" y="${y - h}" width="4" height="${h + 2}"/><path d="M${x},${y - h} q14,-6 22,4" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="${x + 22}" cy="${y - h + 6}" r="4" fill="#ffe2a0"/><circle cx="${x + 22}" cy="${y - h + 6}" r="40" fill="url(#eg-warm)"/>`;
    // What stands on each layer, in the layer's own colour; lights go on top
    const across = (from, to, gap, fn) => { let s = ''; for (let x = from + rr(0, gap[0]); x < to; x += rr(gap[0], gap[1])) s += fn(x); return s; };
    // What moves is drawn on its own small layer over the still landscape, so the landscape is drawn once
    const shapes = [], lights = [];
    let moving = '';
    L.forEach((ly, i) => {
      const k = ly.k, at = (x) => ly.y(x) + 3;
      let s = '', li = '';
      if (kind === 'pines') s += across(-20, W + 20, i === 3 ? [140, 340] : [30 * k, 80 * k], (x) => pine(x, at(x), rr(55, 120) * k));
      if (kind === 'woods') s += across(-20, W + 20, i === 3 ? [200, 420] : [45 * k, 110 * k], (x) => (R() < 0.3 ? pine(x, at(x), rr(60, 110) * k) : tree(x, at(x), rr(50, 100) * k)));
      if (kind === 'meadow' && i > 0) s += across(-20, W + 20, [160, 420], (x) => tree(x, at(x), rr(60, 110) * k));
      if (kind === 'hills' && i > 1) s += across(-20, W + 20, [240, 520], (x) => tree(x, at(x), rr(40, 80) * k));
      if (kind === 'palms' && i >= 2) s += across(-20, W + 20, i === 3 ? [90, 160] : [120, 260], (x) => (i === 3 && x > 420 && x < 1500 ? '' : palm(x, at(x), rr(110, 200) * k)));
      if (kind === 'city' && i < 2) {
        for (let x = -20; x < W + 20; x += rr(14, 34) * (i ? 1.6 : 1)) {
          const w = rr(34, 80) * (i ? 1.3 : 0.9), h = rr(50, 190) * (i ? 0.9 : 1.25), y = at(x + w / 2) + 8;
          s += `<rect x="${x.toFixed(1)}" y="${(y - h).toFixed(1)}" width="${w.toFixed(1)}" height="${(h + 12).toFixed(1)}"/>`;
          if (R() < 0.18) s += `<rect x="${(x + w / 2 - 1).toFixed(1)}" y="${(y - h - 26).toFixed(1)}" width="2" height="26"/>`;
          for (let wy = y - h + 8; wy < y - 6; wy += i ? 13 : 10) for (let wx = x + 5; wx < x + w - 5; wx += i ? 10 : 8) if (R() < 0.2) {
            const tw = R() < 0.2, rect = `x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${i ? 4 : 3}" height="${i ? 5 : 4}"`;
            if (tw && i === 1 && wy + 5 < L[2].y(wx)) moving += `<rect class="eg-win tw" fill="#ffd98a" ${rect} style="animation-delay:-${rr(0, 7).toFixed(1)}s"/>`; else li += `<rect class="eg-win" ${rect}/>`;
          }
          x += w;
        }
      }
      if (kind === 'city' && i === 2) s += across(-20, W + 20, [70, 160], (x) => tree(x, at(x), rr(30, 50)));
      if (kind === 'city' && i === 3) for (let x = 140; x < W; x += 300) { s += lamp(x, at(x), 110); }
      if ((kind === 'woods' && i === 2) || (kind === 'pines' && i === 2)) {
        // Two cabins, one to each side, in the theme's own wall colour when it has one
        [kind === 'woods' ? 1460 : 470, kind === 'woods' ? 420 : 1700].forEach((x, n) => { const sz = n ? 56 : 70; moving += `<g fill="${sc.cabin || ly.fill}">${cabin(x, at(x), sz)}</g>` + cabinLight(x, at(x), sz); });
      }
      // A string of warm lanterns sagging between posts along the front hill
      if (sc.lanterns && i === 3) for (let x0 = 60; x0 < W - 200; x0 += 520) { const x1 = x0 + 420, y0 = at(x0) - 70, y1 = at(x1) - 70, mid = (y0 + y1) / 2 + 36; moving += `<path d="M${x0},${y0} Q${(x0 + x1) / 2},${mid + 36} ${x1},${y1}" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="1.2"/><rect x="${x0 - 2}" y="${y0}" width="4" height="72" fill="${ly.fill}"/><rect x="${x1 - 2}" y="${y1}" width="4" height="72" fill="${ly.fill}"/>` + Array.from({ length: 11 }, (_, j) => { const t = (j + 1) / 12, px = x0 + (x1 - x0) * t, py = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * (mid + 36) + t * t * y1; return `<circle class="eg-glowwin" cx="${px.toFixed(1)}" cy="${(py + 4).toFixed(1)}" r="4" fill="#ffd27a"/><circle cx="${px.toFixed(1)}" cy="${(py + 4).toFixed(1)}" r="16" fill="url(#eg-warm)"/>`; }).join(''); }
      if (kind === 'meadow' && i < 2) { const x = i ? 1470 : 430, [tower, blades] = windmill(x, at(x), i ? 120 : 80); s += tower; moving += `<g fill="${ly.fill}">${blades}</g>`; }
      if ((kind === 'meadow' || kind === 'woods' || kind === 'hills') && i === 3) { let d = ''; for (let x = -20; x < W + 20; x += rr(4, 9)) { const y = at(x) - 2, h = rr(5, 14); d += `M${x.toFixed(1)},${y.toFixed(1)} q${rr(-2, 2).toFixed(1)},${(-h / 2).toFixed(1)} ${rr(-4, 4).toFixed(1)},${(-h).toFixed(1)} `; } s += `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`; }
      shapes.push(s); lights.push(li);
    });
    // The moon, the sun, or a striped sun for a retro night
    const ox = sc.orbX || 1430;
    // Over a city the moon rides above the rooftops; the landscape may draw above its own top edge
    const oy = kind === 'city' ? -190 : orb === 'retro' ? 150 : orb === 'sun' ? 40 : -50;
    const orbSvg = orb === 'none' ? '' : orb === 'retro'
      ? `<circle cx="${ox}" cy="130" r="160" fill="url(#eg-retro)" mask="url(#eg-stripes)"/>`
      : orb === 'sun'
        ? `<circle cx="${ox}" cy="${oy}" r="150" fill="url(#eg-moonglow)"/><circle cx="${ox}" cy="${oy}" r="58" fill="${sc.sun || '#fff6d6'}"/>`
        : `<circle cx="${ox}" cy="${oy}" r="${(sc.moonR || 44) * 3}" fill="url(#eg-moonglow)"/><circle cx="${ox}" cy="${oy}" r="${sc.moonR || 44}" fill="url(#eg-moon)" opacity="0.92"/>`;
    const stripes = Array.from({ length: 6 }, (_, i) => `<rect x="${ox - 180}" y="${40 + i * 20 + i * i}" width="360" height="${8 + i * 1.5}" fill="#000"/>`).join('');
    const mist = (y, a) => `<rect x="-80" y="${y - 40}" width="${W + 160}" height="90" fill="url(#eg-mist)" opacity="${a}"/>`;
    const grid = kind === 'palms' ? `<g class="eg-grid" stroke="${glowA(glow, 0.55)}" stroke-width="1.5">${Array.from({ length: 25 }, (_, j) => `<line x1="${W / 2 + (j - 12) * 34}" y1="${FRONT}" x2="${W / 2 + (j - 12) * 260}" y2="${H}"/>`).join('')}${Array.from({ length: 10 }, () => `<line x1="-40" x2="${W + 40}" y1="${FRONT}" y2="${FRONT}"/>`).join('')}</g>` : '';
    const svg = `<svg class="eg-land" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
      <radialGradient id="eg-halo"><stop offset="0" stop-color="${glowA(glow, orb === 'sun' ? 0.5 : 0.32)}"/><stop offset="1" stop-color="${glowA(glow, 0)}"/></radialGradient>
      <radialGradient id="eg-moon" cx="0.4" cy="0.38"><stop offset="0" stop-color="${sc.moon || '#fffdf0'}"/><stop offset="1" stop-color="${mix(sc.moon || '#e9e4cf', glow, 0.2)}"/></radialGradient>
      <radialGradient id="eg-moonglow"><stop offset="0.3" stop-color="${glowA(sc.moon || '#fffbe8', 0.35)}"/><stop offset="1" stop-color="${glowA(sc.moon || '#fffbe8', 0)}"/></radialGradient>
      <radialGradient id="eg-warm"><stop offset="0" stop-color="rgba(255,200,110,0.4)"/><stop offset="1" stop-color="rgba(255,200,110,0)"/></radialGradient>
      <linearGradient id="eg-retro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe94d"/><stop offset="0.55" stop-color="#ff8a3c"/><stop offset="1" stop-color="${glow}"/></linearGradient>
      <linearGradient id="eg-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${glowA(mix(glow, '#ffffff', 0.5), 0)}"/><stop offset="0.5" stop-color="${glowA(mix(glow, '#ffffff', 0.5), 0.16)}"/><stop offset="1" stop-color="${glowA(mix(glow, '#ffffff', 0.5), 0)}"/></linearGradient>
      <mask id="eg-stripes"><rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/>${stripes}</mask>
    </defs>${orbSvg}${L.map((ly, i) => `<g fill="${ly.fill}" color="${ly.fill}"><path d="${hillPath(ly.y)}" stroke="${glowA(glow, 0.18 + i * 0.05)}" stroke-width="1.5"/>${shapes[i]}</g><g fill="#ffd98a">${lights[i]}</g>${i < 2 ? mist(L[i + 1].y(W / 2) - 10, 0.75 - i * 0.25) : ''}`).join('')}</svg>`;
    const over = `<svg class="eg-land eg-moving" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${moving}${grid}</svg>`;
    const scene = el('div', 'egg-scene', `<div class="eg-horizon"></div>${svg}${over}`);
    scene.style.setProperty('--glow', glow);
    page.style.setProperty('--rim', glowA(mix(glow, '#ffffff', 0.35), 0.75));
    page.prepend(scene);
    page.appendChild(el('div', 'egg-vignette'));

    // Where the front hill starts, in page pixels
    const scale = () => Math.max(innerWidth / W, (innerHeight * 0.4) / H);
    const groundTop = () => innerHeight - (H - FRONT) * scale();
    const every = (ms, fn) => { const id = setInterval(() => { if (!c.alive()) { clearInterval(id); return; } try { fn(); } catch (e) { /* Skipped */ } }, ms); };
    const sky2 = el('div', 'eg-sky'); scene.insertBefore(sky2, scene.querySelector('svg'));
    const life = el('div', 'eg-life'); scene.appendChild(life);
    // The orb's glow lives in the sky so it fades out softly above the hills
    const halo = el('i', 'eg-halo'); halo.style.setProperty('--h', glowA(glow, orb === 'none' ? 0 : orb === 'sun' ? 0.45 : 0.3)); sky2.appendChild(halo);
    const land = scene.querySelector('svg');
    const placeHalo = () => { if (!page.isConnected) { removeEventListener('resize', placeHalo); return; } const m = land.getScreenCTM(); if (!m) return; const cy = oy, r = (orb === 'moon' ? 260 : 340) * m.a; halo.style.cssText += `;left:${(m.a * ox + m.e).toFixed(0)}px;top:${(m.d * cy + m.f).toFixed(0)}px;width:${(r * 2).toFixed(0)}px;height:${(r * 2).toFixed(0)}px`; };
    requestAnimationFrame(placeHalo); addEventListener('resize', placeHalo);
    const night = orb !== 'sun', few = document.documentElement.classList.contains('phone') ? 0.45 : 1;
    // Stars twinkle in a night sky
    // Stars twinkle in a night sky and snow drifts down, both drawn on canvases in one loop
    const stars = night ? Array.from({ length: Math.round(110 * few) }, () => ({ x: rand(0, 1), y: rand(0, 1) ** 1.6 * 0.62, s: rand(1, 2.8), d: rand(2, 6), p: rand(0, 6.28), o: rand(0.3, 0.9) })) : [];
    const flakes = kind === 'pines' ? Array.from({ length: Math.round(90 * few) }, () => ({ x: rand(-0.05, 1), y: rand(-0.02, 1.04), s: rand(2, 6), v: 1.04 / rand(10, 22), w: rand(-0.06, 0.06), p: rand(0, 6.28), o: rand(0.35, 0.9) })) : [];
    const sprite = (() => { const c2 = el('canvas'); c2.width = c2.height = 32; const x = c2.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c2; })();
    const canvas = (cls, parent, before) => { const cv = el('canvas', cls); parent.insertBefore(cv, before || null); return { cv, x: cv.getContext('2d') }; };
    const starCv = stars.length ? canvas('eg-skycv', sky2) : null, snowCv = flakes.length ? canvas('eg-skycv', scene, life) : null;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const fit = (k) => { if (!k) return; const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); if (k.cv.width !== w || k.cv.height !== h) { k.cv.width = w; k.cv.height = h; } };
    let skyAt = 0;
    const drawSky = (now) => {
      if (now - skyAt < 33) return;
      const dt = Math.min(0.1, (now - skyAt) / 1000); skyAt = now; const t = now / 1000;
      if (starCv) { fit(starCv); const { cv, x } = starCv; x.clearRect(0, 0, cv.width, cv.height); stars.forEach((o) => { const tw = 0.5 + 0.5 * Math.sin((t / o.d) * 6.28 + o.p), a = o.o * (0.12 + 0.88 * tw), r = o.s * dpr * (0.6 + 0.4 * tw) * 2.2; x.globalAlpha = a; x.drawImage(sprite, o.x * cv.width - r, o.y * cv.height - r, r * 2, r * 2); }); }
      if (snowCv) { fit(snowCv); const { cv, x } = snowCv; x.clearRect(0, 0, cv.width, cv.height); flakes.forEach((o) => { o.y += o.v * dt; if (o.y > 1.04) { o.y = -0.02; o.x = rand(-0.05, 1); } const r = o.s * dpr * 0.9; x.globalAlpha = o.o; x.drawImage(sprite, (o.x + Math.sin(t * 0.6 + o.p) * o.w) * cv.width - r, o.y * cv.height - r, r * 2, r * 2); }); }
    };
    // A star shoots across now and then
    if (night) every(7000, () => { if (Math.random() < 0.45) streak(sky2, false); });

    // Fireworks far over the city
    if (kind === 'city') every(2600, () => { if (Math.random() < 0.35) return; const x = rand(8, 92) * innerWidth / 100, y = rand(18, 46) * innerHeight / 100, col = pick(c.colors); for (let i = 0; i < 22; i++) { const d = el('i', 'eg-fw'); d.style.cssText = `left:${x}px;top:${y}px;background:${col};box-shadow:0 0 6px ${col}`; sky2.appendChild(d); const a = (i / 22) * 6.28, r = rand(50, 90) * scale(); d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 30}px) scale(0.3)`, opacity: 0 }], { duration: 1800, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => d.remove(); } });
    // A flock of birds crosses the sky
    if (kind === 'woods' || kind === 'meadow' || kind === 'hills') {
      const flock = () => {
        const f = el('div', 'eg-flock'), n = int(3, 6), ltr = Math.random() < 0.5;
        f.style.setProperty('--bird', night ? glowA(mix(glow, '#ffffff', 0.4), 0.55) : 'rgba(20,24,40,0.7)');
        for (let i = 0; i < n; i++) { const b = el('i', 'eg-bird', '<svg viewBox="0 0 24 10"><path d="M1,7 Q6,1 12,6 Q18,1 23,7"/></svg>'); b.style.cssText = `left:${i * 26}px;top:${Math.abs(i - n / 2) * 12}px;animation-delay:-${rand(0, 0.5).toFixed(2)}s;--sz:${rand(0.8, 1.15).toFixed(2)}`; f.appendChild(b); }
        const y = rand(14, 36) * innerHeight / 100; f.style.top = `${y}px`;
        sky2.appendChild(f);
        f.animate([{ transform: `translate(${ltr ? -12 : 112}vw, 0)${ltr ? '' : ' scaleX(-1)'}` }, { transform: `translate(${ltr ? 40 : 60}vw, -3vh)${ltr ? '' : ' scaleX(-1)'}` }, { transform: `translate(${ltr ? 112 : -12}vw, 1vh)${ltr ? '' : ' scaleX(-1)'}` }], { duration: rand(24000, 34000) }).onfinish = () => f.remove();
      };
      setTimeout(flock, 2500); every(20000, flock);
    }
    // Fireflies, butterflies or floating motes near the grass
    const floaters = [];
    const addFloater = (cls, n, col) => { for (let i = 0; i < n; i++) { const f = el('i', cls); if (col) f.style.setProperty('--c', col(i)); f.style.animationDelay = `-${rand(0, 3).toFixed(1)}s`; life.appendChild(f); floaters.push({ f, x: rand(0.03, 0.97), y: rand(0.62, 0.95), ax: rand(20, 70), ay: rand(10, 30), sx: rand(0.2, 0.5), sy: rand(0.3, 0.7), p: rand(0, 6.28) }); } };
    if (kind === 'woods') addFloater('eg-ff', Math.round(18 * few), () => '#fff2a0');
    if (kind === 'hills') addFloater('eg-ff', Math.round(14 * few), () => mix(glow, '#ffffff', 0.4));
    if (kind === 'meadow') addFloater('eg-bfly', 5, (i) => c.colors[i % c.colors.length]);
    // Animals going about their day on the grass
    const critters = (sc.critters || CRITTERS[kind]).map(([who, how], i) => {
      const e = el('i', `eg-critter ${how}`, `<span>${who}</span>`);
      life.appendChild(e);
      return { e, who, how, x: rand(0.08, 0.92) * innerWidth, lane: rand(0.015, 0.07), dir: Math.random() < 0.5 ? -1 : 1, rest: int(60, 300), go: 0, size: { '🦌': 46, '🐑': 38, '🐕': 34, '🐈': 30 }[who] || 26 };
    });
    let t = 0;
    c.loop(() => {
      t += 1 / 60;
      if (starCv || snowCv) drawSky(performance.now());
      const gt = groundTop();
      floaters.forEach((o) => { o.f.style.transform = `translate(${(o.x * innerWidth + Math.sin(t * o.sx + o.p) * o.ax).toFixed(0)}px, ${(o.y * innerHeight + Math.sin(t * o.sy + o.p * 2) * o.ay).toFixed(0)}px)`; });
      critters.forEach((o) => {
        const speed = { graze: 0.3, hop: 1.5, walk: 0.55, sit: 0 }[o.how];
        if (o.go > 0) { o.go -= 1; o.x += o.dir * speed; if (o.x < 40 || o.x > innerWidth - 40) o.dir = -o.dir; if (o.go === 0) o.rest = int(o.how === 'walk' ? 40 : 120, o.how === 'walk' ? 160 : 420); }
        else if (speed && --o.rest <= 0) { o.go = int(o.how === 'hop' ? 40 : 120, o.how === 'hop' ? 100 : 400); if (Math.random() < 0.35) o.dir = -o.dir; }
        o.e.classList.toggle('moving', o.go > 0);
        const s = `${((0.85 + o.lane * 4) * o.size * Math.min(1.4, scale())).toFixed(0)}px`;
        if (o.fs !== s) { o.fs = s; o.e.style.fontSize = s; }
        o.e.style.transform = `translate(${o.x.toFixed(0)}px, ${(gt + o.lane * innerHeight).toFixed(0)}px)${facing(o.who, o.dir)}`;
      });
      if (kind === 'palms') { const ls = scene.querySelectorAll('.eg-grid line'); for (let j = 0; j < 10; j++) { const v = ((j + (t * 0.35) % 1) / 10) ** 2, y = FRONT + (H - FRONT) * v; ls[25 + j].setAttribute('y1', y.toFixed(1)); ls[25 + j].setAttribute('y2', y.toFixed(1)); } }
    });
    return { groundTop };
  }
  // A shooting star: a bright head with a fading tail, flying down across the sky
  function streak(into, clickable, onHit) {
    const m = el(clickable ? 'button' : 'i', 'eg-shoot', '<i></i>');
    const x0 = rand(30, 110) * innerWidth / 100, y0 = rand(0, 28) * innerHeight / 100, dx = -rand(0.5, 0.9) * innerWidth, dy = rand(0.15, 0.32) * innerHeight;
    m.style.cssText = `left:${x0}px;top:${y0}px`;
    m.firstChild.style.transform = `rotate(${(Math.atan2(dy, dx) * 180 / Math.PI + 180).toFixed(1)}deg)`;
    if (onHit) m.addEventListener('pointerdown', (e) => { onHit(e); m.remove(); });
    into.appendChild(m);
    m.animate([{ transform: 'translate(0,0)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.75 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: clickable ? 3200 : rand(1100, 1800), easing: 'cubic-bezier(.3,.1,.7,1)' }).onfinish = () => m.remove();
  }

  // ---- Synth sounds for the toys: noise, a small room echo and the instruments ----
  const SYN = new WeakMap();
  function syn(a) {
    let x = SYN.get(a);
    if (x) return x;
    const noise = a.createBuffer(1, Math.floor(a.sampleRate * 1.5), a.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.1 ? 1 : 0.55);
    const room = a.createBuffer(2, Math.floor(a.sampleRate * 1.4), a.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const r = room.getChannelData(ch); for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / r.length, 3.5); }
    const out = a.createDynamicsCompressor(), verb = a.createConvolver(), wet = a.createGain();
    out.threshold.value = -10; out.ratio.value = 4; out.connect(a.destination);
    verb.buffer = room; wet.gain.value = 0.22; verb.connect(wet).connect(out);
    x = { noise, out, verb };
    SYN.set(a, x);
    return x;
  }
  // Sends a node to the output, with some of it to the room echo
  const send = (a, node, echo = 0) => { const x = syn(a); node.connect(x.out); if (echo) { const g = a.createGain(); g.gain.value = echo; node.connect(g).connect(x.verb); } };
  // A burst of noise through a filter, with a fast attack and an exponential fade
  function hiss(a, t, len, vol, type, f, q = 0.8, echo = 0, f2) {
    const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    src.buffer = syn(a).noise; src.playbackRate.value = rand(0.9, 1.1);
    fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + len); fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(fl).connect(g); send(a, g, echo);
    src.start(t, rand(0, 0.8)); src.stop(t + len + 0.02);
    return fl;
  }
  // An oscillator whose pitch glides from f to f2 while it fades
  function osc(a, t, len, vol, type, f, f2, glide, echo = 0, attack = 0.002) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + (glide || len));
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); send(a, g, echo); o.start(t); o.stop(t + len + 0.02);
  }
  const SOUNDS = {
    // Bubble wrap or a balloon: a crackly snap over a short low thump
    pop(a, big) {
      const t = a.currentTime, len = big ? rand(0.16, 0.22) : rand(0.05, 0.08);
      const src = a.createBufferSource(), bp = a.createBiquadFilter(), hp = a.createBiquadFilter(), g = a.createGain();
      src.buffer = syn(a).noise; src.playbackRate.value = rand(0.85, 1.15);
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(big ? rand(900, 1400) : rand(1800, 3000), t); bp.frequency.exponentialRampToValueAtTime(big ? 400 : 900, t + len); bp.Q.value = 0.8;
      hp.type = 'highpass'; hp.frequency.value = big ? 150 : 400;
      g.gain.setValueAtTime(big ? 0.55 : 0.4, t); g.gain.exponentialRampToValueAtTime(big ? 0.12 : 0.06, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(bp).connect(hp).connect(g).connect(a.destination);
      src.start(t, rand(0, 0.05)); src.stop(t + len + 0.02);
      const o = a.createOscillator(), og = a.createGain(), th = big ? 0.1 : 0.04;
      o.type = 'sine'; o.frequency.setValueAtTime(big ? 190 : 320, t); o.frequency.exponentialRampToValueAtTime(big ? 45 : 110, t + th);
      og.gain.setValueAtTime(big ? 0.4 : 0.22, t); og.gain.exponentialRampToValueAtTime(0.0001, t + th);
      o.connect(og).connect(a.destination); o.start(t); o.stop(t + th + 0.02);
    },
    // A gear tooth catching: a metal tick with a short ring
    tick(a, k) {
      const t = a.currentTime, v = 0.3 + 0.7 * k;
      hiss(a, t, 0.008, v, 'highpass', 2500);
      hiss(a, t, 0.035, v * 0.8, 'bandpass', rand(3000, 3600), 12);
      osc(a, t, 0.02, v * 0.5, 'triangle', rand(700, 800), 500);
    },
    // A piano note: a hammer knock and string partials that fade, the high ones first
    piano(a, f) {
      const t = a.currentTime, lp = a.createBiquadFilter(), bus = a.createGain();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 2.5, t + 0.6);
      bus.gain.value = 1; bus.connect(lp); send(a, lp, 0.6);
      [1, 2, 3, 4, 5, 6].forEach((n) => {
        const fn = f * n * Math.sqrt(1 + 0.0004 * n * n), len = 1.8 / Math.pow(n, 0.7);
        [-1.5, 1.5].forEach((cents) => {
          const o = a.createOscillator(), g = a.createGain();
          o.frequency.value = fn * Math.pow(2, cents / 1200);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12 / Math.pow(n, 1.1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
          o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.05);
        });
      });
      hiss(a, t, 0.03, 0.05, 'lowpass', f * 4, 0.7);
    },
    // A glass orb: a soft struck glass with bar-like partials and a long ring
    glass(a, f) {
      const t = a.currentTime;
      [[1, 0.16, 2.4], [2.76, 0.06, 1.2], [5.4, 0.03, 0.6], [8.93, 0.015, 0.3]].forEach(([m, v, len]) => osc(a, t, len, v, 'sine', f * m, 0, 0, 0.9, 0.006));
      osc(a, t, 2.4, 0.05, 'sine', f * 1.003, 0, 0, 0.9, 0.006);
    },
    // Drums: kick, snare, tom and crash
    kick(a) { const t = a.currentTime; osc(a, t, 0.45, 0.9, 'sine', 160, 42, 0.12, 0.15); hiss(a, t, 0.012, 0.25, 'highpass', 3000); },
    snare(a) { const t = a.currentTime; osc(a, t, 0.12, 0.35, 'triangle', 200, 150, 0.1, 0.3); hiss(a, t, 0.22, 0.8, 'highpass', 1500, 0.7, 0.4); hiss(a, t, 0.08, 0.5, 'bandpass', 3500, 1.5); },
    tom(a) { const t = a.currentTime; osc(a, t, 0.4, 0.6, 'sine', 150, 95, 0.3, 0.35); hiss(a, t, 0.05, 0.12, 'bandpass', 1200, 1); },
    crash(a) {
      const t = a.currentTime, hp = a.createBiquadFilter(), g = a.createGain();
      hp.type = 'highpass'; hp.frequency.value = 6500; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      hp.connect(g); send(a, g, 0.5);
      [205.3, 304.4, 369.6, 522.7, 540, 800].forEach((f) => { const o = a.createOscillator(); o.type = 'square'; o.frequency.value = f * 1.7; o.connect(hp); o.start(t); o.stop(t + 1.45); });
      hiss(a, t, 1.6, 0.3, 'highpass', 5000, 0.5, 0.5, 8000);
    },
    // Air rushing past, rising or falling
    whoosh(a, up) { const t = a.currentTime; hiss(a, t, 0.9, 0.35, 'bandpass', up ? 300 : 2500, 1.2, 0.3, up ? 2500 : 300); },
    // A deep boom with a rumble
    boom(a) { const t = a.currentTime; osc(a, t, 1.1, 0.9, 'sine', 90, 30, 0.8, 0.4); hiss(a, t, 0.9, 0.5, 'lowpass', 900, 0.7, 0.5, 120); },
    // A rising sparkle of bell notes
    sparkle(a, f = 1047) { const t0 = a.currentTime; [1, 1.25, 1.5, 2, 2.5, 3].forEach((m, i) => { const t = t0 + i * 0.06; osc(a, t, 0.7, 0.07, 'sine', f * m, 0, 0, 0.8, 0.004); osc(a, t, 0.35, 0.03, 'sine', f * m * 2.01, 0, 0, 0.8, 0.004); }); },
    // Firework crackle: many tiny snaps
    crackle(a) { const t = a.currentTime; for (let i = 0; i < 26; i++) hiss(a, t + rand(0, 0.6), 0.01, rand(0.15, 0.4), 'highpass', rand(2000, 5000), 0.7, 0.3); },
    // One note of a tune: bell, glass, piano or chip
    note(a, [f, kind]) { if (kind === 'chip') { osc(a, a.currentTime, 0.18, 0.08, 'square', f, 0, 0, 0.2); return; } if (kind === 'piano') { SOUNDS.piano(a, f); return; } if (kind === 'glass') { SOUNDS.glass(a, f); return; } const t = a.currentTime; osc(a, t, 1.2, 0.18, 'sine', f, 0, 0, 0.6, 0.004); osc(a, t, 0.6, 0.06, 'sine', f * 2, 0, 0, 0.6, 0.004); osc(a, t, 0.3, 0.03, 'sine', f * 3, 0, 0, 0.6, 0.004); },
    // Beads in a glass jar
    rattle(a, k) { const t = a.currentTime; for (let i = 0; i < 3 + Math.round(k * 4); i++) hiss(a, t + rand(0, 0.05), 0.012, rand(0.4, 0.8) * (0.5 + k), 'bandpass', rand(3500, 7000), 3); },
  };

  // ---- The main element's tricks: clicking it plays one of five, picked at random ----
  // Each takes f = { art, fx, cx, cy, colors, items, notes, sound(name, arg), burst(n, big, x, y), ring(col, delay), later(ms, fn) } and returns how long it runs
  const fly = (f, html, cls = '') => { const e = el('i', `egg-fx-it ${cls}`, html); f.fx.appendChild(e); return e; };
  const gone = (anim, e) => { anim.onfinish = () => e.remove(); };
  const FX = {
    // Spins twice with a whoosh and lands with a ring of sparks
    spin(f) {
      f.art.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(360deg) scale(1.3)', offset: 0.5 }, { transform: 'rotate(720deg) scale(1)' }], { duration: 1400, easing: 'cubic-bezier(.5,0,.3,1)' });
      f.sound('whoosh', true);
      f.later(1300, () => { f.ring(); f.ring(null, 120); f.burst(30, true); f.sound('sparkle'); });
      return 2000;
    },
    // A blinding flash, rays of light turning around it and three waves of sparks
    supernova(f) {
      const rays = fly(f, '', 'egg-fx-rays'); rays.style.cssText = `left:${f.cx}px;top:${f.cy}px;--c:${f.colors[0]}`;
      gone(rays.animate([{ transform: 'translate(-50%,-50%) scale(0) rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-50%) scale(3) rotate(120deg)', opacity: 0 }], { duration: 2400, easing: 'ease-out' }), rays);
      const flash = fly(f, '', 'egg-fx-flash'); gone(flash.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }), flash);
      f.art.animate([{ filter: 'brightness(3) drop-shadow(0 0 80px #fff)', transform: 'scale(1.15)' }, { filter: 'none', transform: 'scale(1)' }], { duration: 1200, easing: 'ease-out' });
      f.sound('boom'); f.later(80, () => f.sound('sparkle', 1568));
      [0, 250, 500].forEach((d, i) => f.later(d, () => { f.burst(26, true); f.ring(f.colors[i % f.colors.length]); }));
      return 2400;
    },
    // Its own things rain down over the whole room
    rain(f) {
      for (let i = 0; i < 60; i++) f.later(rand(0, 2200), () => {
        const e = fly(f, pick(f.items)), x = rand(0, innerWidth), d = rand(1600, 2800), r = rand(-540, 540);
        e.style.cssText = `left:${x}px;top:-60px;font-size:${rand(28, 60).toFixed(0)}px`;
        gone(e.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: `translate(${rand(-80, 80)}px, ${innerHeight + 120}px) rotate(${r}deg)` }], { duration: d, easing: 'cubic-bezier(.4,0,.8,.6)' }), e);
        if (Math.random() < 0.3) f.sound('tick', 0.1);
      });
      f.sound('sparkle', 784);
      return 3200;
    },
    // Rockets shoot out of it and burst into fireworks around the room
    fireworks(f) {
      for (let k = 0; k < 6; k++) f.later(k * 380, () => {
        const tx = rand(0.12, 0.88) * innerWidth, ty = rand(0.12, 0.45) * innerHeight, col = pick(f.colors), rk = fly(f, '', 'egg-fx-rocket');
        rk.style.cssText = `left:${f.cx}px;top:${f.cy}px;--c:${col}`; f.sound('whoosh', true);
        const go = rk.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${tx - f.cx}px, ${ty - f.cy}px)` }], { duration: 650, easing: 'cubic-bezier(.2,.7,.4,1)' });
        go.onfinish = () => { rk.remove(); f.sound('pop', true); f.later(120, () => f.sound('crackle'));
          for (let i = 0; i < 34; i++) { const s = fly(f, '', 'egg-fx-spark'), a = (i / 34) * Math.PI * 2, d = rand(80, 200); s.style.cssText = `left:${tx}px;top:${ty}px;--c:${i % 3 ? col : pick(f.colors)}`;
            gone(s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 60}px) scale(0.3)`, opacity: 0 }], { duration: rand(1000, 1500), easing: 'cubic-bezier(.1,.8,.3,1)' }), s); } };
      });
      return 3400;
    },
    // A ring of its things circles it, widening, then flies off in every direction
    orbit(f) {
      const n = 12, its = Array.from({ length: n }, (_, i) => { const e = fly(f, f.items[i % f.items.length]); e.style.cssText = `left:${f.cx}px;top:${f.cy}px;font-size:44px`; return e; });
      const t0 = performance.now(), R = Math.min(innerWidth, innerHeight) * 0.36;
      f.sound('whoosh', true);
      const step = () => {
        const t = (performance.now() - t0) / 1000; if (!f.art.isConnected) return;
        const out = t > 2.2 ? (t - 2.2) * 2.4 : 0, r = R * Math.min(1, t / 1.2) * (1 + out * out);
        its.forEach((e, i) => { const a = (i / n) * Math.PI * 2 + t * 3; e.style.transform = `translate(-50%,-50%) translate(${(Math.cos(a) * r).toFixed(0)}px, ${(Math.sin(a) * r * 0.8).toFixed(0)}px) rotate(${(t * 200).toFixed(0)}deg)`; e.style.opacity = String(Math.max(0, 1 - out)); });
        if (t < 2.7) requestAnimationFrame(step); else its.forEach((e) => e.remove());
      };
      requestAnimationFrame(step);
      f.later(2200, () => { f.sound('sparkle'); f.ring(); });
      return 2800;
    },
    // Jumps and slams down: the room shakes, waves run out and every creature hops
    quake(f) {
      f.art.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2, 0.75)', offset: 0.15 }, { transform: 'translateY(-22vh) scale(0.9, 1.15)', offset: 0.5 }, { transform: 'translateY(0) scale(1.35, 0.7)', offset: 0.8 }, { transform: 'scale(1)' }], { duration: 1200, easing: 'ease-in-out' });
      f.sound('whoosh', true);
      f.later(960, () => {
        f.sound('boom'); f.sound('kick');
        f.page.animate([0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ transform: `translate(${i % 2 ? 9 : -9}px, ${i % 3 ? 6 : -6}px)` })).concat([{ transform: 'none' }]), { duration: 500 });
        [0, 150, 300].forEach((d) => f.ring(null, d));
        f.page.querySelectorAll('.egg-lure span, .eg-critter span').forEach((e, i) => { const t = getComputedStyle(e).translate, [x = '0px', y = '0px'] = t === 'none' ? [] : t.split(' '); e.animate([{ translate: `${x} ${y}` }, { translate: `${x} calc(${y} - 70px)` }, { translate: `${x} ${y}` }], { duration: 600, delay: i * 30, easing: 'ease-out' }); });
      });
      return 1900;
    },
    // Plays its tune; notes float up from it as it bounces to the beat
    tune(f) {
      const [notes, kind] = f.notes;
      notes.forEach(([n, at], i) => f.later(at * 1000, () => {
        f.sound('note', [n, kind]);
        f.art.animate([{ transform: 'scale(1)' }, { transform: `scale(1.08) rotate(${i % 2 ? 4 : -4}deg)` }, { transform: 'scale(1)' }], { duration: 260 });
        const e = fly(f, pick(['♪', '♫', '♩', '♬']), 'egg-fx-note'); e.style.cssText = `left:${f.cx + rand(-120, 120)}px;top:${f.cy - 60}px;--c:${pick(f.colors)}`;
        gone(e.animate([{ transform: 'translate(-50%,0) scale(0.4)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(calc(-50% + ${rand(-140, 140)}px), -38vh) scale(1.3) rotate(${rand(-30, 30)}deg)`, opacity: 0 }], { duration: 2200, easing: 'ease-out' }), e);
      }));
      return (notes[notes.length - 1][1] + 1) * 1000;
    },
    // Grows huge, wobbles and bursts into a shower of confetti over the room
    confetti(f) {
      f.art.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6) rotate(-6deg)', offset: 0.5 }, { transform: 'scale(1.5) rotate(6deg)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 1300, easing: 'ease-in-out' });
      f.sound('whoosh', true);
      f.later(900, () => {
        f.sound('pop', true); f.sound('sparkle', 1319); f.burst(30, true);
        for (let i = 0; i < 140; i++) { const e = fly(f, '', 'egg-fx-paper'), x = rand(0, innerWidth); e.style.cssText = `left:${x}px;top:-20px;--c:${pick(f.colors)};width:${rand(8, 14).toFixed(0)}px;height:${rand(14, 22).toFixed(0)}px`;
          gone(e.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${rand(-60, 60)}px, ${innerHeight * 0.5}px) rotate(${rand(200, 500)}deg) rotateX(360deg)`, offset: 0.5 }, { transform: `translate(${rand(-120, 120)}px, ${innerHeight + 40}px) rotate(${rand(500, 900)}deg) rotateX(720deg)` }], { duration: rand(2400, 3600), delay: rand(0, 500), easing: 'linear', fill: 'backwards' }), e); }
      });
      return 3600;
    },
    // Its things swirl in from the edges of the room and it glows as it takes them in
    vortex(f) {
      f.sound('whoosh', false);
      for (let i = 0; i < 30; i++) {
        const a = rand(0, Math.PI * 2), R = Math.hypot(innerWidth, innerHeight) * 0.55, e = fly(f, pick(f.items)); e.style.cssText = `left:${f.cx}px;top:${f.cy}px;font-size:${rand(26, 46).toFixed(0)}px`;
        const pts = [1, 0.66, 0.33, 0].map((k, j) => { const b = a + j * 1.2; return { transform: `translate(-50%,-50%) translate(${(Math.cos(b) * R * k).toFixed(0)}px, ${(Math.sin(b) * R * k).toFixed(0)}px) scale(${(0.3 + k).toFixed(2)})`, opacity: k ? 1 : 0 }; });
        gone(e.animate(pts, { duration: 1500, delay: rand(0, 400), easing: 'ease-in', fill: 'backwards' }), e);
      }
      f.later(1500, () => { f.art.animate([{ filter: 'brightness(2.2) drop-shadow(0 0 70px #fff)', transform: 'scale(1.2)' }, { filter: 'none', transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' }); f.burst(34, true); f.ring(); f.sound('sparkle', 1568); f.sound('kick'); });
      return 2600;
    },
    // Spotlights sweep the room to a beat while it dances
    disco(f) {
      const lights = f.colors.slice(0, 5).map((col, i) => { const e = fly(f, '', 'egg-fx-spot'); e.style.cssText = `--c:${col};left:${(i + 0.5) * 20}vw;top:-20vh`; return e; });
      lights.forEach((e, i) => gone(e.animate([{ transform: `rotate(${i % 2 ? 35 : -35}deg)`, opacity: 0 }, { opacity: 0.8, offset: 0.1 }, { transform: `rotate(${i % 2 ? -35 : 35}deg)`, offset: 0.5 }, { transform: `rotate(${i % 2 ? 35 : -35}deg)`, opacity: 0.8, offset: 0.9 }, { opacity: 0 }], { duration: 3400, easing: 'ease-in-out' }), e));
      for (let b = 0; b < 8; b++) f.later(b * 400, () => { f.sound(b % 2 ? 'snare' : 'kick'); f.art.animate([{ transform: 'scale(1) rotate(0)' }, { transform: `scale(1.1) rotate(${b % 2 ? 8 : -8}deg)` }, { transform: 'scale(1)' }], { duration: 380 }); });
      f.later(3200, () => { f.sound('crash'); f.burst(24, true); });
      return 3500;
    },
  };
  // Five tricks for a theme without its own list, always the same for that theme
  const fxFor = (theme) => shuffle(Object.keys(FX), seeded(hash(`fx:${theme}`))).slice(0, 5);
  // A short public-domain tune when a theme has none
  const TUNE = [[[523, 0], [659, 0.2], [784, 0.4], [1047, 0.6], [784, 0.9], [1047, 1.1]], 'bell'];

  window.QUIZ_EGG_TOYS = (page, kit) => {
    const pickSet = window.QUIZ_EGG_PICK(kit.theme || 'page');
    const play = (fn) => { try { fn(); } catch (e) { /* No sound */ } };
    const layer = el('div', 'egg-toys'), eco = el('div', 'egg-eco');
    page.append(layer, eco);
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
      pop: (big = false) => play(() => (kit.ac ? SOUNDS.pop(kit.ac(), big) : kit.tone(rand(800, 1300), 0, 0.05, 'square', 0.05))),
      // Plays an instrument sound, or the plain beep when the page has no sound engine for it
      sound: (name, arg, plain) => play(() => (kit.ac ? SOUNDS[name](kit.ac(), arg) : plain && plain())),
      buzz: () => { play(() => kit.tone(140, 0.02, 0.35, 'sawtooth', 0.06)); const card = page.querySelector('.egg-window.open .egg-card:not([hidden])'); if (card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); } },
      key: (f) => keys.push(f),
      loop: (f) => loops.push(f),
      burst,
    };
    const { groundTop } = buildScene(page, kit, c);
    const frame = () => { if (!page.isConnected) return; loops.forEach((f) => { try { f(); } catch (e) { /* A broken toy stops alone */ } }); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);

    function burst(x, y, n = 16, big = false) {
      for (let i = 0; i < n; i++) {
        const s = el('i', 'egg-spark', Math.random() < 0.3 ? '✦' : '');
        const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2), d = rand(60, big ? 260 : 150);
        s.style.cssText = `left:${x}px;top:${y}px;--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px;--c:${pick(c.colors)};--s:${rand(0.6, 1.4).toFixed(2)}`;
        layer.appendChild(s); setTimeout(() => s.remove(), 1100);
      }
    }
    page.addEventListener('pointerdown', (e) => { if (e.target !== page && !e.target.classList.contains('egg-toys')) return; burst(e.clientX, e.clientY); c.beep(pick(NOTES) / 2, 0.25, 'triangle', 0.08); });
    // Every string rings its own note
    c.strings.forEach((s, i) => s.addEventListener('pointerdown', () => c.ding(NOTES[i % NOTES.length], 1.2)));

    // The page's toys; the ones that need a spot get a corner of their own
    const at = { ground: 0, hang: 0 };
    const gnd = () => page.style.setProperty('--gnd', `${Math.round(innerHeight - groundTop() - innerHeight * 0.035)}px`);
    gnd(); const onResize = () => { if (!page.isConnected) { removeEventListener('resize', onResize); return; } gnd(); }; addEventListener('resize', onResize);
    pickSet.toys.forEach((id) => {
      const t = TOYS[id];
      let box = null;
      if (t.box) { box = el('div', `egg-spot ${t.box} ${SPOTS[t.box][at[t.box]++]}`); box.dataset.toy = id; page.appendChild(box); }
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
      if (built[g]) built[g].classList.add('won');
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
        const card = el('section', 'egg-card', `<h4><span class="eg-ico" aria-hidden="true">${GAMES[g].icon}</span><span class="eg-title">${GAMES[g].name}<small class="eg-how">${GAMES[g].how}</small></span><button class="egg-x" title="Close" aria-label="Close">✕</button></h4><div class="eg-stamp" aria-hidden="true"><b>Solved!</b></div>`);
        card.querySelector('.egg-x').addEventListener('click', () => { card.hidden = true; win.classList.remove('open'); });
        const body = el('div', 'eg-body'); card.appendChild(body); win.appendChild(card);
        try { GAMES[g].build(body, c, () => won(g)); } catch (e) { body.textContent = 'This game is resting.'; }
        built[g] = card;
      }
      built[g].hidden = false; built[g].classList.remove('won'); win.classList.add('open');
      c.ding(1568, 0.4);
    };
    const R = seeded(hash(`lure:${kit.theme}`)), pool = shuffle(kit.lures && kit.lures.length >= 5 ? [...kit.lures] : LURES, R);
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
        l.insertAdjacentHTML('beforeend', '<i class="zz">z<b>z</b></i>');
        if (flies) { o.y = groundTop() + lane; l.classList.replace('flier', 'walker'); }
        let t = null;
        l.addEventListener('pointerenter', () => { t = setTimeout(() => { o.awake = true; l.classList.add('awake'); c.beep(880, 0.1); }, 1200); });
        l.addEventListener('pointerleave', () => clearTimeout(t));
      }
      if (kind === 'peek') {
        const east = k % 2 === 1;
        o.x = east ? innerWidth - 30 : 30; o.dir = east ? -1 : 1; if (!flies) o.y = groundTop() + lane; l.classList.add(east ? 'east' : 'west');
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
        l.style.transform = `translate(${o.x.toFixed(0)}px, ${o.y.toFixed(0)}px)${facing(who, o.dir)}`;
      });
    });

    progress();
    // The main element's tricks: { fx, items, notes } entries from the theme, or a name, or the theme's own function
    const fxLayer = el('div', 'egg-fx'); page.appendChild(fxLayer);
    const acts = (Array.isArray(kit.actions) && kit.actions.length ? kit.actions : fxFor(kit.theme || 'page')).map((x) => (typeof x === 'string' ? { fx: x } : typeof x === 'function' ? { run: x } : x)).filter((x) => x && (x.run || FX[x.fx]));
    let lastAct = -1, busyTill = 0;
    function artAct() {
      const art = page.querySelector('.egg-art'); if (!art || !acts.length) return;
      if (performance.now() < busyTill) { art.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.94)' }, { transform: 'scale(1)' }], { duration: 200 }); return; }
      let i = Math.floor(Math.random() * acts.length); if (acts.length > 1 && i === lastAct) i = (i + 1 + Math.floor(Math.random() * (acts.length - 1))) % acts.length;
      lastAct = i;
      const r = art.getBoundingClientRect(), a = acts[i];
      const f = { art, fx: fxLayer, page, cx: r.left + r.width / 2, cy: r.top + r.height / 2, colors: c.colors, items: a.items && a.items.length ? a.items : c.symbols, notes: a.notes ? [a.notes, a.sound || 'bell'] : TUNE,
        sound: (name, arg) => play(() => kit.ac && SOUNDS[name](kit.ac(), arg)), later: (ms, fn) => setTimeout(() => { if (page.isConnected) try { fn(); } catch (e) { /* A broken trick stops alone */ } }, ms),
        burst: (n, big, x, y) => burst(x == null ? r.left + r.width / 2 : x, y == null ? r.top + r.height / 2 : y, n, big),
        ring: (col, delay = 0) => f.later(delay, () => { const e = el('i', 'egg-fx-ring'); e.style.cssText = `left:${f.cx}px;top:${f.cy}px;--c:${col || pick(c.colors)}`; fxLayer.appendChild(e); gone(e.animate([{ transform: 'translate(-50%,-50%) scale(0.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(5)', opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(.2,.8,.4,1)' }), e); }),
        tone: kit.tone, bell: kit.bell, rand, pick, el };
      let ms = 2000;
      try { ms = a.run ? a.run(f) || 2500 : FX[a.fx](f); } catch (e) { /* A broken trick does nothing */ }
      busyTill = performance.now() + Math.min(ms, 4000);
    }
    return { openGame, artAct };
  };
})();
