(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["cozy-green"] = {
  name: "Flags",
  css: `
  /* Palette: deep pine green with red velvet squares and warm gold */
  :root {
    --bg1: #07130e; --bg2: #134330;
    --cell1: #a0142c; --cell2: #5a0816;
    --pine1: #1f7a4d; --pine2: #0e4a2e;
    --gold: #ffd166; --gold-deep: #c79300;
    --ink: #fffaf2; --muted: #b9cbbf;
    --ok: #4cd98a; --bad: #ff6b6b; --pu: #7fdcff;
    --panel: #0f2a20; --panel-2: #0d2419; --veil: rgba(7,19,14,0.88); --veil-strong: rgba(7,19,14,0.94);
  }
  /* Room for the string of flags */
  .setup { padding-top: 76px; }
  .settings { top: 72px; }
  .top-space { height: 64px; }
  /* Category headers with a gold rim */
  .cat { background: radial-gradient(ellipse at 50% 25%, #6e0a1b 0%, #4a0612 55%, #2a030a 100%); border-top-color: #ffd166; --cat-edge: #ffd166; }
  /* Red velvet with a soft sheen and darkened edges */
  .cell {
    background:
      radial-gradient(ellipse at 50% 30%, rgba(255,120,140,0.18) 0%, transparent 45%),
      radial-gradient(ellipse at 50% 40%, #b0152f 0%, #840d22 45%, #4a0612 100%);
  }
  #overlay { background: radial-gradient(ellipse at center, #1b5a3d, #07130e 75%); }
  @keyframes flash { from { background: #6b0f14; } to { background: #07130e; } }
  /* A soft warm glow behind the page */
  #decor-back .glow { position: absolute; border-radius: 50%; filter: blur(120px); opacity: 0.16; }
  /* String of triangular party flags */
  .bunting { position: relative; height: 64px; }
  .bunting svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .bunting path { fill: none; stroke: #e9dcc0; stroke-opacity: 0.55; stroke-width: 2px; vector-effect: non-scaling-stroke; }
  .bunting i {
    position: absolute; top: var(--y); width: 30px; height: 34px; margin-left: -15px;
    transform-origin: 50% 0; transform: rotate(var(--a));
    background: linear-gradient(180deg, rgba(255,255,255,0.18), transparent 60%), var(--c);
    clip-path: polygon(0 0, 100% 0, 50% 100%);
    filter: drop-shadow(0 3px 3px rgba(0,0,0,0.35));
  }
  #decor-top { left: -40px; right: -40px; }
  /* Two more strings of flags hanging down the sides, on the main menu only */
  .bunting-side { display: none; position: absolute; width: 40px; pointer-events: none; }
  html[data-phase="setup"] .bunting-side { display: block; }
  /* Phones keep their sides free for the menu */
  html.phone[data-phase="setup"] .bunting-side { display: none; }
  .bunting-side.left { left: 20px; --turn: -90deg; }
  .bunting-side.right { right: 20px; --turn: 90deg; }
  .bunting-side svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .bunting-side path { fill: none; stroke: #e9dcc0; stroke-opacity: 0.55; stroke-width: 2px; vector-effect: non-scaling-stroke; }
  .bunting-side i {
    position: absolute; width: 30px; height: 34px; margin-left: -15px;
    transform-origin: 50% 0; transform: rotate(calc(var(--a, 0deg) + var(--turn)));
    background: linear-gradient(180deg, rgba(255,255,255,0.18), transparent 60%), var(--c);
    clip-path: polygon(0 0, 100% 0, 50% 100%);
    filter: drop-shadow(0 3px 3px rgba(0,0,0,0.35));
  }
  /* The easter egg page: strings of flags around a big die */
  #egg .egg-side i { scale: 0.8; }
  #egg { --egg-cord: rgba(201,164,90,0.5); background: radial-gradient(ellipse at 50% 85%, rgba(255,170,80,0.35), transparent 60%), linear-gradient(180deg, #07140e 0%, #10301f 60%, #1d3a24 100%); }
  #egg .egg-scene .eg-glowwin { fill: #ffc861; filter: drop-shadow(0 0 7px #ffb347); }
  #egg .egg-scene .eg-smoke { fill: rgba(255,220,170,0.3); filter: blur(2px); }
  .egg-art { filter: drop-shadow(0 0 50px rgba(255,209,102,0.35)); }
  .cz-die { animation: czRoll 7s ease-in-out infinite; }
  @keyframes czRoll { 0%, 80%, 100% { transform: rotate(0); } 86% { transform: rotate(-10deg) translateY(-12px); } 92% { transform: rotate(6deg); } }
  #egg .egg-side i {
    width: 30px; height: 34px; margin-left: -15px;
    transform-origin: 50% 0; transform: rotate(calc(var(--a, 0deg) + var(--turn, -90deg)));
    background: linear-gradient(180deg, rgba(255,255,255,0.18), transparent 60%), var(--c);
    clip-path: polygon(0 0, 100% 0, 50% 100%);
    filter: drop-shadow(0 3px 3px rgba(0,0,0,0.35));
  }
  #egg .egg-side i.odd { --turn: 90deg; }
`,
  icons: { title: "🎲", winner: "🏆", tie: "🤝" },
  // Pulling the flags down to the bottom of the screen opens a page with a big die
  egg: {
    hint: "Grab the string of flags at the top of the screen and pull it all the way down to the bottom.",
    riddle: "Colours in a row flutter far up high. Some secrets are only found when you aim low.",
    art: '<svg viewBox="0 0 200 200" class="cz-die" aria-label="Die"><g stroke-linejoin="round" stroke-width="12"><path d="M100 20 L180 62 L100 104 L20 62Z" fill="#fffaf0" stroke="#fffaf0"/><path d="M20 62 L100 104 L100 190 L20 148Z" fill="#e6dac3" stroke="#e6dac3"/><path d="M100 104 L180 62 L180 148 L100 190Z" fill="#cdbd9f" stroke="#cdbd9f"/></g><path d="M20 62 L100 104 L180 62" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.6"/><ellipse cx="100" cy="62" rx="15" ry="8.5" fill="#c8323a"/><g fill="#2a2a2a"><ellipse cx="44" cy="100" rx="8" ry="10" transform="rotate(27 44 100)"/><ellipse cx="76" cy="152" rx="8" ry="10" transform="rotate(27 76 152)"/><ellipse cx="120" cy="115" rx="8" ry="10" transform="rotate(-27 120 115)"/><ellipse cx="140" cy="126" rx="8" ry="10" transform="rotate(-27 140 126)"/><ellipse cx="160" cy="137" rx="8" ry="10" transform="rotate(-27 160 137)"/></g></svg>',
    symbols: ["🎲", "☕", "🧸", "🍪", "🕯️", "🧶"],
    drop: "🍪",
    artifact: { icon: "🕯️", name: "The everlasting candle" },
    actions: [
      { fx: "spin" },
      { fx: "rain", items: ["🎲", "🍂", "🍁", "🃏"] },
      // Für Elise, public domain
      { fx: "tune", sound: "piano", notes: [[659, 0], [622, 0.18], [659, 0.36], [622, 0.54], [659, 0.72], [494, 0.9], [587, 1.08], [523, 1.26], [440, 1.44]] },
      { fx: "quake" },
      { fx: "fireworks" },
    ],
    lures: ["🐈", "🐕", "🦔", "🐌", "🐇", "🦊"],
    words: ["dice", "tea", "cozy", "board", "cards", "blanket", "cookie", "candle", "game", "friends"],
    ground: ["#3f7a52", "#1f4a30"],
    scene: { kind: "woods", orb: "moon", orbX: 300, moonR: 36, cabin: "#3b2a1f", lanterns: true, glow: "#ffb86b" },
    colors: ["#c8323a", "#ffd166", "#1f7a4d", "#fffaf2", "#7fdcff", "#e8833a"],
  },
  confetti: ["#c8323a", "#1f7a4d", "#ffd166", "#fffaf2", "#7fdcff"],
  sounds: {
    powerup({ tone, bell }) {
      // A warm chime, then a rising arpeggio
      for (let k = 0; k < 5; k++) tone(1568 + k * 196, k * 0.04, 0.09, 'triangle', 0.05);
      [784, 988, 1175, 1568].forEach((f, i) => bell(f, 0.25 + i * 0.1, i === 3 ? 1.4 : 0.5));
    },
    fanfare({ bell }) {
      // Original motif: a skipping phrase that lands on a held chord
      [[587, 0, 0.4], [740, 0.15, 0.4], [880, 0.3, 0.5], [740, 0.5, 0.35], [880, 0.65, 0.4], [988, 0.8, 0.5],
       [1175, 1.05, 1.8], [880, 1.05, 1.8], [587, 1.05, 1.8]].forEach(([f, t, d]) => bell(f, t, d));
    },
  },
  decorate({ back, top, egg }) {
    // One soft warm glow and one green glow, still
    back.innerHTML = '<i class="glow" style="left:-10vw;top:-20vh;width:50vw;height:50vw;background:#ffd166"></i>'
      + '<i class="glow" style="right:-12vw;bottom:-25vh;width:55vw;height:55vw;background:#1f7a4d"></i>';

    // Flags hanging from one sagging string, each turned along it, redrawn when the window resizes
    const W = 1000, H = 64, hook = 4, ctrl = 46;
    // The string can be grabbed and stretched (themes/lib/rope.js)
    const rope = () => {
      const strip = top.querySelector('.bunting');
      if (strip && window.QUIZ_ROPE) {
        window.QUIZ_ROPE(strip, { hook, ctrl, W, H, turn: true, onPull: egg && egg.open });
        if (window.QUIZ_ROPE_HANG) top.querySelectorAll('.bunting-side').forEach((side) => window.QUIZ_ROPE_HANG(side, { W: 20, H: 1000 }));
      }
      else if (strip && !document.querySelector('script[data-rope]')) {
        const s = document.createElement('script');
        s.src = 'themes/lib/rope.js'; s.dataset.rope = '1'; s.onload = rope;
        document.head.appendChild(s);
      }
    };
    const flags = (n, width) => {
      const colors = ['#c8323a', '#ffd166', '#1f7a4d', '#fffaf2', '#7fdcff', '#e8833a'];
      const cableY = (t) => (1 - t) * (1 - t) * hook + 2 * t * (1 - t) * ctrl + t * t * hook;
      const slope = (t) => 2 * (1 - t) * (ctrl - hook) + 2 * t * (hook - ctrl);
      const d = `M0,${hook} Q${W / 2},${ctrl} ${W},${hook}`;
      const k = parseFloat(getComputedStyle(top).getPropertyValue('--k')) || 1;
      return `<div class="bunting"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}"/></svg>${Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n, a = Math.atan2(slope(t) * k, width) * 180 / Math.PI;
        return `<i style="left:${t * 100}%;--y:calc(${cableY(t).toFixed(1)}px * var(--k));--a:${a.toFixed(1)}deg;--c:${colors[i % colors.length]}"></i>`;
      }).join('')}</div>`;
    };
    // A string of flags hanging down one side from where the top string crosses the screen's edge (y, in px of the strip)
    const sideFlags = (n, side, y) => {
      const colors = ['#ffd166', '#1f7a4d', '#c8323a', '#7fdcff', '#fffaf2', '#e8833a'];
      const items = Array.from({ length: n }, (_, i) => `<i style="top:${(((i + 0.5) / n) * 100).toFixed(2)}%;left:50%;--c:${colors[(i + (side === 'right' ? 3 : 0)) % colors.length]}"></i>`).join('');
      return `<div class="bunting-side ${side}" style="top:calc(${y.toFixed(1)}px * var(--k));height:calc(100vh - ${(y + 44).toFixed(1)}px * var(--k))"><svg viewBox="0 0 20 1000" preserveAspectRatio="none"><path d="M10,0 L10,1000"/></svg>${items}</div>`;
    };
    const spacing = 46;
    let count = 0, width = 0;
    const draw = () => {
      // Before the page has its size the strip has no width yet, so it waits a frame
      const w = top.clientWidth;
      if (!w) { requestAnimationFrame(draw); return; }
      const k = parseFloat(getComputedStyle(top).getPropertyValue('--k')) || 1;
      const n = Math.max(8, Math.round(w / (spacing * k))), m = Math.max(4, Math.round(innerHeight / (spacing * 1.4 * k)));
      // The top string runs 40px past each edge, so it crosses the screen's edge at t = 40px of its width
      const t = (40 * k) / w, edgeY = (1 - t) * (1 - t) * hook + 2 * t * (1 - t) * ctrl + t * t * hook;
      if (`${n}|${m}|${edgeY.toFixed(1)}` === count && w === width) return;
      count = `${n}|${m}|${edgeY.toFixed(1)}`; width = w;
      top.innerHTML = flags(n, w) + sideFlags(m, 'left', edgeY) + sideFlags(m, 'right', edgeY);
      rope();
    };
    draw();
    return { resize: draw };
  },
};
