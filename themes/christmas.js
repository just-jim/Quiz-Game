(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["christmas"] = {
  name: "Christmas",
  css: `
  /* Palette */
  :root {
    --bg1: #07130e; --bg2: #134330;
    --cell1: #a0142c; --cell2: #5a0816;
    --pine1: #1f7a4d; --pine2: #0e4a2e;
    --gold: #ffd166; --gold-deep: #c79300;
    --ink: #fffaf2; --muted: #b9cbbf;
    --ok: #4cd98a; --bad: #ff6b6b; --pu: #7fdcff;
    --panel: #0f2a20; --panel-2: #0d2419; --veil: rgba(7,19,14,0.88); --veil-strong: rgba(7,19,14,0.94);
  }
  /* Room for the light string */
  .setup { padding-top: 70px; }
  .settings { top: 66px; }
  .top-space { height: 58px; }
  /* A warm glow low in the sky behind the hills, and solid team cards in front of them */
  #decor-back::before { content: ''; position: absolute; left: -10%; right: -10%; bottom: -25vh; height: 70vh; background: radial-gradient(ellipse at 50% 100%, rgba(255,196,120,0.16), rgba(255,140,120,0.05) 45%, transparent 70%); }
  /* A soft moon over the left of the sky */
  #decor-back .xm-moon { position: absolute; left: 7%; top: 16%; width: 64px; height: 64px; border-radius: 50%; background: radial-gradient(circle at 38% 36%, #fffdf2, #e6e9f0 70%); box-shadow: 0 0 40px 14px rgba(230,240,255,0.22), 0 0 140px 60px rgba(200,220,255,0.08); }
  .team { background: linear-gradient(180deg, #17382a, #0d241a); box-shadow: inset 0 0 0 1px rgba(255,209,102,0.16), 0 6px 18px rgba(0,0,0,0.45); }
  .team.picking { background: linear-gradient(rgba(255,209,102,0.12), rgba(255,209,102,0.12)), linear-gradient(180deg, #17382a, #0d241a); }
  /* Category headers with a snow cap */
  .cat { background: radial-gradient(ellipse at 50% 25%, #6e0a1b 0%, #4a0612 55%, #2a030a 100%); border-top-color: #f4fbff; --cat-edge: #f4fbff; }
  /* Red velvet with a soft sheen and darkened edges */
  .cell {
    background:
      radial-gradient(ellipse at 50% 30%, rgba(255,120,140,0.18) 0%, transparent 45%),
      radial-gradient(ellipse at 50% 40%, #b0152f 0%, #840d22 45%, #4a0612 100%);
  }
  #overlay { background: radial-gradient(ellipse at center, #1b5a3d, #07130e 75%); }
  @keyframes flash { from { background: #6b0f14; } to { background: #07130e; } }
  /* Falling snow */
  #decor-back i { position: absolute; top: -20px; color: #fff; font-style: normal; animation: snowfall linear infinite; }
  @keyframes snowfall { to { transform: translate(var(--drift), 108vh) rotate(360deg); } }
  /* String of lights */
  .lights { position: relative; height: 58px; }
  .lights svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .lights path { fill: none; stroke: #1c221e; stroke-width: 2px; vector-effect: non-scaling-stroke; }
  .lights i {
    position: absolute; top: calc(var(--y) + 3px); transform: translateX(-50%);
    width: 20px; height: 20px; border-radius: 50%;
    background: var(--c); animation: twinkle 1.4s ease-in-out infinite alternate; animation-delay: var(--d);
  }
  .lights i::before {
    content: ''; position: absolute; top: -6px; left: 50%; transform: translateX(-50%);
    width: 55%; height: 7px; border-radius: 2px; background: #1c221e;
  }
  @keyframes twinkle { from { opacity: 0.35; } to { opacity: 1; } }
  /* Each bulb's glow is its own layer that comes and goes with the twinkle, so the graphics chip draws it */
  .lights i::after, .lights-side i::after, #egg .egg-side i::after {
    content: ''; position: absolute; inset: 0; border-radius: 50%; pointer-events: none;
    box-shadow: 0 0 16px 4px var(--c); animation: glowPulse 1.4s ease-in-out infinite alternate; animation-delay: var(--d); will-change: opacity;
  }
  @keyframes glowPulse { from { opacity: 0; } to { opacity: 1; } }
  /* Phones keep the bulbs' fade only: a soft glow on every moving bulb makes dragging the string slow there */
  html.phone .lights i::after, html.phone .lights-side i::after, html.phone #egg .egg-side i::after { display: none; }
  #decor-top { left: -60px; right: -60px; }
  /* Two more strings hanging down the sides, on the main menu only */
  .lights-side { display: none; position: absolute; width: 40px; pointer-events: none; }
  html[data-phase="setup"] .lights-side { display: block; }
  /* Phones keep their sides free for the menu */
  html.phone[data-phase="setup"] .lights-side { display: none; }
  .lights-side.left { left: 40px; --turn: -90deg; }
  .lights-side.right { right: 40px; --turn: 90deg; }
  .lights-side svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .lights-side path { fill: none; stroke: #1c221e; stroke-width: 2px; vector-effect: non-scaling-stroke; }
  .lights-side i {
    position: absolute; width: 20px; height: 20px; border-radius: 50%; transform: translate(-50%, -50%) rotate(calc(var(--a, 0deg) + var(--turn))) translateY(13px);
    background: var(--c); animation: twinkle 1.4s ease-in-out infinite alternate; animation-delay: var(--d);
  }
  .lights-side i::before {
    content: ''; position: absolute; top: -6px; left: 50%; transform: translateX(-50%);
    width: 55%; height: 7px; border-radius: 2px; background: #1c221e;
  }
  /* The easter egg page: bulbs on dark cables around the tree */
  #egg { --egg-cord: rgba(212,175,55,0.38); background: radial-gradient(ellipse at 50% 100%, rgba(255,190,80,0.12), transparent 55%), radial-gradient(ellipse at 80% 0%, rgba(160,200,255,0.1), transparent 50%), linear-gradient(180deg, #0b2a1f 0%, #143a2d 60%, #123a2c 100%); }
  #egg .eg-glowwin { fill: #ffcf6b; filter: drop-shadow(0 0 8px #ffb347); }
  /* The room's windows glow like candles in the snow */
  #egg .egg-scene .eg-glowwin { fill: #ffc861; }
  .egg-art { filter: drop-shadow(0 0 50px rgba(255,209,102,0.45)); }
  .xt-star { transform-origin: 100px 34px; animation: xtStar 2.4s ease-in-out infinite; }
  @keyframes xtStar { 50% { transform: scale(1.12) rotate(8deg); } }
  .xt-balls circle { animation: xtBauble 1.6s ease-in-out infinite alternate; }
  @keyframes xtBauble { from { opacity: 0.8; } to { opacity: 1; } }
  .xt-balls circle:nth-child(2n) { animation-delay: -0.8s; }
  .xt-balls circle:nth-child(3n) { animation-delay: -0.4s; }
  #egg .egg-side i {
    width: 20px; height: 20px; border-radius: 50%; transform: translate(-50%, -50%) rotate(calc(var(--a, 0deg) + var(--turn, -90deg))) translateY(13px);
    background: var(--c); animation: twinkle 1.4s ease-in-out infinite alternate; animation-delay: var(--d);
  }
  #egg .egg-side i.odd { --turn: 90deg; }
  #egg .egg-side i::before {
    content: ''; position: absolute; top: -6px; left: 50%; transform: translateX(-50%);
    width: 55%; height: 7px; border-radius: 2px; background: #1c221e;
  }
`,
  icons: { title: "🎄", winner: "🎅", tie: "🎄" },
  // Pulling the string of lights down to the bottom of the screen opens a page with a big tree
  egg: {
    hint: "Grab the string of lights at the top of the screen and pull it all the way down to the bottom.",
    riddle: "Stars on a wire dream of sleeping on the floor. Tuck them in, and a tree will open the door.",
    art: '<svg viewBox="0 0 200 250" class="xt-tree" aria-label="Christmas tree"><defs><linearGradient id="xtG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4fd18a"/><stop offset="0.55" stop-color="#1f8a4f"/><stop offset="1" stop-color="#0c4d2c"/></linearGradient><radialGradient id="xtS" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fffbe0"/><stop offset="0.6" stop-color="#ffd54a"/><stop offset="1" stop-color="#e09a00"/></radialGradient></defs><rect x="87" y="208" width="26" height="32" rx="4" fill="#7a4a24"/><rect x="87" y="208" width="10" height="32" rx="3" fill="#94603a"/><path d="M100 38 L146 102 L126 102 L166 158 L140 158 L186 214 L14 214 L60 158 L34 158 L74 102 L54 102 Z" fill="url(#xtG)" stroke="#0c4d2c" stroke-width="3" stroke-linejoin="round"/><path d="M100 38 L74 102 L54 102 L100 50Z M60 158 L34 158 L74 108Z M14 214 L60 164 L44 214Z" fill="#ffffff" opacity="0.12"/><path d="M62 104 Q100 124 140 100" fill="none" stroke="#ffd166" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/><path d="M44 160 Q100 186 158 156" fill="none" stroke="#ffd166" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/><path d="M26 210 Q100 236 176 206" fill="none" stroke="#ffd166" stroke-width="3.5" stroke-linecap="round" opacity="0.6"/><g class="xt-balls"><circle cx="82" cy="94" r="6" fill="#ff4d4d"/><circle cx="118" cy="112" r="6" fill="#7fdcff"/><circle cx="70" cy="146" r="7" fill="#ffd166"/><circle cx="128" cy="168" r="7" fill="#ff8fd8"/><circle cx="98" cy="174" r="6" fill="#4cd98a"/><circle cx="56" cy="196" r="7" fill="#7fdcff"/><circle cx="150" cy="198" r="7" fill="#ff4d4d"/><circle cx="102" cy="138" r="6" fill="#ff8fd8"/></g><path class="xt-star" d="M100 6 L108 26 L129 27 L113 40 L118 61 L100 49 L82 61 L87 40 L71 27 L92 26Z" fill="url(#xtS)" stroke="#c98c11" stroke-width="2" stroke-linejoin="round"/></svg>',
    symbols: ["🎄", "🎅", "⛄", "🎁", "🔔", "⭐"],
    drop: "🎁",
    artifact: { icon: "🔔", name: "The golden bell" },
    actions: [
      { fx: "rain", items: ["❄️", "🎁", "⭐", "🍬", "❄️"] },
      // Jingle Bells, public domain
      { fx: "tune", sound: "bell", notes: [[659, 0], [659, 0.22], [659, 0.44], [659, 0.88], [659, 1.1], [659, 1.32], [659, 1.76], [784, 1.98], [523, 2.2], [587, 2.48], [659, 2.7]] },
      { fx: "supernova" },
      { fx: "orbit", items: ["🔔", "⭐", "🎁"] },
      { fx: "confetti" },
    ],
    lures: ["🦉", "🦊", "⛄", "🧝", "🐧", "🦌"],
    words: ["snow", "gift", "tree", "star", "bell", "elf", "candy", "reindeer", "sleigh", "holly"],
    ground: ["#4f6b66", "#a9bab6"],
    scene: { kind: "pines", orb: "moon", orbX: 260, moon: "#f4f6f0", moonR: 32, cabin: "#3a2a22", glow: "#ffbe50" },
    colors: ["#ff4d4d", "#ffd166", "#4cd98a", "#7fdcff", "#ff8fd8"],
  },
  confetti: ["#c8323a", "#1f7a4d", "#ffd166", "#ffffff", "#7fdcff"],
  sounds: {
    powerup({ tone, bell }) {
      // Sleigh-bell shimmer, then a rising bell arpeggio
      for (let k = 0; k < 10; k++) tone(2400 + (k % 3) * 300, k * 0.035, 0.08, 'triangle', 0.06);
      [784, 988, 1175, 1568].forEach((f, i) => bell(f, 0.3 + i * 0.1, i === 3 ? 1.4 : 0.5));
    },
    fanfare({ bell }) {
      // Opening of "We Wish You a Merry Christmas" (traditional)
      const D = 587, E = 659, Fs = 740, G = 784, A = 880, B = 988;
      const notes = [[D, 1], [G, 1], [G, 0.5], [A, 0.5], [G, 0.5], [Fs, 0.5], [E, 1], [E, 1],
                     [E, 1], [A, 1], [A, 0.5], [B, 0.5], [A, 0.5], [G, 0.5], [Fs, 1], [D, 1.5]];
      const beat = 0.3;
      let t = 0;
      notes.forEach(([f, len]) => { bell(f, t, Math.max(0.5, len * beat * 2)); t += len * beat; });
    },
  },
  decorate({ back, top, egg }) {
    // Gentle snowfall behind the board
    const flakes = ['❄', '❅', '❆', '•'];
    back.innerHTML = Array.from({ length: 45 }, () => {
      const size = 8 + Math.random() * 16;
      return `<i style="left:${Math.random() * 100}%;font-size:calc(${size}px * var(--k));opacity:${0.1 + Math.random() * 0.2};--drift:calc(${(Math.random() - 0.5) * 120}px * var(--k));animation-duration:${8 + Math.random() * 10}s;animation-delay:${-Math.random() * 18}s">${flakes[Math.floor(Math.random() * flakes.length)]}</i>`;
    }).join('');
    back.insertAdjacentHTML('afterbegin', '<div class="xm-moon"></div>');
    const LAND = { kind: 'pines', snow: true, sky: '#0a1c15', ground: ['#1f4034', '#5f7a86'], glow: '#ffe2b0', orb: '', height: 290, seed: 25 };
    // A landscape along the bottom (themes/lib/landscape.js), behind the rest of the decorations
    let land = null;
    const gen = back.dataset.gen = String((+back.dataset.gen || 0) + 1);
    const landscape = () => {
      if (back.dataset.gen !== gen) return;
      if (window.QUIZ_LANDSCAPE) { land = window.QUIZ_LANDSCAPE(back, LAND); return; }
      if (!document.querySelector('script[data-landscape]')) { const sc = document.createElement('script'); sc.src = 'themes/lib/landscape.js'; sc.dataset.landscape = '1'; document.head.appendChild(sc); }
      setTimeout(landscape, 120);
    };
    landscape();

    // String of twinkling lights on one arching cable, redrawn when the window resizes
    const W = 1000, H = 58, hook = 4, ctrl = 44;
    // The string can be grabbed and stretched (themes/lib/rope.js)
    const rope = () => {
      const strip = top.querySelector('.lights');
      if (strip && window.QUIZ_ROPE) {
        window.QUIZ_ROPE(strip, { hook, ctrl, W, H, onPull: egg && egg.open });
        if (window.QUIZ_ROPE_HANG) top.querySelectorAll('.lights-side').forEach((side) => window.QUIZ_ROPE_HANG(side, { W: 20, H: 1000 }));
      }
      else if (strip && !document.querySelector('script[data-rope]')) {
        const s = document.createElement('script');
        s.src = 'themes/lib/rope.js'; s.dataset.rope = '1'; s.onload = rope;
        document.head.appendChild(s);
      }
    };
    const lights = (n) => {
      const colors = ['#ff4d4d', '#ffd166', '#4cd98a', '#7fdcff', '#ff8fd8'];
      // One cable arching from edge to edge, in pixels of the 58px strip
      const cableY = (t) => (1 - t) * (1 - t) * hook + 2 * t * (1 - t) * ctrl + t * t * hook;
      const d = `M0,${hook} Q${W / 2},${ctrl} ${W},${hook}`;
      const bulbs = Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        return `<i style="left:${t * 100}%;--y:calc(${cableY(t).toFixed(1)}px * var(--k));--c:${colors[i % colors.length]};--d:${(i % 4) * -0.35}s"></i>`;
      }).join('');
      return `<div class="lights"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}"/></svg>${bulbs}</div>`;
    };
    // A string hanging down one side from where the top string crosses the screen's edge (y, in px of the strip)
    const sideLights = (n, side, y) => {
      const colors = ['#7fdcff', '#ff4d4d', '#4cd98a', '#ffd166', '#ff8fd8'];
      const bulbs = Array.from({ length: n }, (_, i) => `<i style="top:${(((i + 0.5) / n) * 100).toFixed(2)}%;left:50%;--c:${colors[(i + (side === 'right' ? 2 : 0)) % colors.length]};--d:${(i % 4) * -0.35}s"></i>`).join('');
      return `<div class="lights-side ${side}" style="top:calc(${y.toFixed(1)}px * var(--k));height:calc(100vh - ${(y + 44).toFixed(1)}px * var(--k))"><svg viewBox="0 0 20 1000" preserveAspectRatio="none"><path d="M10,0 L10,1000"/></svg>${bulbs}</div>`;
    };
    const spacing = 64;
    let count = 0;
    const draw = () => {
      // Before the page has its size the strip has no width yet, so it waits a frame
      const w = top.clientWidth;
      if (!w) { requestAnimationFrame(draw); return; }
      const k = parseFloat(getComputedStyle(top).getPropertyValue('--k')) || 1;
      const n = Math.max(8, Math.round(w / (spacing * k))), m = Math.max(4, Math.round(innerHeight / (spacing * 1.3 * k)));
      // The top string runs 60px past each edge, so it crosses the screen's edge at t = 60px of its width
      const t = (60 * k) / w, edgeY = (1 - t) * (1 - t) * hook + 2 * t * (1 - t) * ctrl + t * t * hook;
      if (`${n}|${m}|${edgeY.toFixed(1)}` === count) return;
      count = `${n}|${m}|${edgeY.toFixed(1)}`;
      top.innerHTML = lights(n) + sideLights(m, 'left', edgeY) + sideLights(m, 'right', edgeY);
      rope();
    };
    draw();
    return { resize: () => { draw(); if (land) land.redraw(); } };
  },
};
