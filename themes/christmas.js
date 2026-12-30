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
  /* Category headers with a snow cap */
  .cat { background: radial-gradient(ellipse at 50% 25%, #6e0a1b 0%, #4a0612 55%, #2a030a 100%); border-top-color: #f4fbff; }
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
    background: var(--c); box-shadow: 0 0 16px 4px var(--c); animation: twinkle 1.4s ease-in-out infinite alternate; animation-delay: var(--d);
  }
  .lights i::before {
    content: ''; position: absolute; top: -6px; left: 50%; transform: translateX(-50%);
    width: 55%; height: 7px; border-radius: 2px; background: #1c221e;
  }
  @keyframes twinkle { from { opacity: 0.35; box-shadow: none; } to { opacity: 1; } }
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
    background: var(--c); box-shadow: 0 0 16px 4px var(--c); animation: twinkle 1.4s ease-in-out infinite alternate; animation-delay: var(--d);
  }
  .lights-side i::before {
    content: ''; position: absolute; top: -6px; left: 50%; transform: translateX(-50%);
    width: 55%; height: 7px; border-radius: 2px; background: #1c221e;
  }
  /* The easter egg page: bulbs on dark cables around the tree */
  #egg { --egg-cord: #1c221e; }
  .egg-art { filter: drop-shadow(0 0 50px rgba(255,209,102,0.55)); }
  #egg .egg-side i {
    width: 20px; height: 20px; border-radius: 50%; transform: translate(-50%, -50%) rotate(calc(var(--a, 0deg) + var(--turn, -90deg))) translateY(13px);
    background: var(--c); box-shadow: 0 0 16px 4px var(--c); animation: twinkle 1.4s ease-in-out infinite alternate; animation-delay: var(--d);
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
    art: "🎄",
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
    return { resize: draw };
  },
};
