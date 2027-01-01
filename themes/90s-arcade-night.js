(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["90s-arcade-night"] = {
  name: "90s Arcade Night",
  css: `
  /* Palette: arcade black with neon magenta, cyan and coin yellow */
  :root {
    --bg1: #07031a; --bg2: #1e0a45;
    --cell1: #3a0f73; --cell2: #1a0640;
    --pine1: #0f5e78; --pine2: #08324a;
    --gold: #ffe94d; --gold-deep: #d4b300;
    --ink: #fdfbff; --muted: #b8b0de;
    --ok: #4dffa6; --bad: #ff5c8a; --pu: #3df2ff;
    --panel: #160738; --panel-2: #12052e; --veil: rgba(7,3,26,0.88); --veil-strong: rgba(7,3,26,0.94);
  }
  /* Category headers with a neon cyan rim */
  .cat { background: linear-gradient(180deg, #12043a, #2b0b5e); border-top-color: #3df2ff; --cat-edge: #3df2ff; }
  /* Cabinet-button squares with a neon magenta edge */
  .cell {
    background:
      radial-gradient(ellipse at 50% 0%, rgba(255,60,200,0.22) 0%, transparent 55%),
      linear-gradient(180deg, #3a0f73 0%, #1a0640 100%);
    box-shadow: inset 0 0 0 2px rgba(255,60,200,0.7), inset 0 -5px 0 rgba(0,0,0,0.4), 0 0 14px rgba(255,60,200,0.35), 0 4px 14px rgba(0,0,0,0.5);
  }
  .cell.done { box-shadow: none; }
  #overlay { background: radial-gradient(ellipse at center, #2b0d63, #07031a 75%); }
  @keyframes flash { from { background: #6e0a3c; } to { background: #07031a; } }
  /* A faint CRT glass over everything: scanlines and a soft curve of darkness at the edges */
  body::after { content: ''; position: fixed; inset: 0; z-index: 1; pointer-events: none;
    background: repeating-linear-gradient(180deg, rgba(0,0,0,0.16) 0 1px, transparent 1px 3px), radial-gradient(ellipse at 50% 50%, transparent 60%, rgba(0,0,0,0.35) 100%); }
  /* Neon signs: the quiz name and the headers glow like tubes */
  .setup h1, .title { text-shadow: 0 0 6px rgba(255,60,200,0.9), 0 0 22px rgba(255,60,200,0.55), 0 0 42px rgba(61,242,255,0.35); }
  .cat { text-shadow: 0 0 8px rgba(61,242,255,0.75); box-shadow: 0 -2px 18px rgba(61,242,255,0.25), inset 0 0 0 1px rgba(61,242,255,0.25); }
  .cell { text-shadow: 0 0 10px rgba(255,233,77,0.6), 0 3px 0 #4a0a6e; }
  .cell:hover:not(:disabled) { box-shadow: inset 0 0 0 2px #3df2ff, 0 0 24px rgba(61,242,255,0.55), 0 4px 14px rgba(0,0,0,0.5); }
  /* Pixel stars blinking in the sky */
  #decor-back .st { position: absolute; width: 3px; height: 3px; background: #fdfbff; animation: arcadeBlink steps(2) infinite; }
  html.phone body::after { display: none; }
  /* Solid cabinet-dark team cards over the grid, the one choosing lit in coin yellow */
  .team { background: linear-gradient(180deg, #1d0a46, #120530); box-shadow: inset 0 0 0 1px rgba(61,242,255,0.25), 0 0 16px rgba(255,60,200,0.18); }
  .team.picking { background: linear-gradient(rgba(255,233,77,0.12), rgba(255,233,77,0.12)), linear-gradient(180deg, #1d0a46, #120530); box-shadow: inset 0 0 0 1px rgba(255,233,77,0.5), 0 0 22px rgba(255,233,77,0.3); }
  /* Neon grid floor */
  #decor-back .floor {
    position: absolute; left: -50%; right: -50%; bottom: 0; height: 42vh;
    overflow: hidden;
    transform: perspective(380px) rotateX(62deg); transform-origin: 50% 100%;
    opacity: 0.35;
    -webkit-mask-image: linear-gradient(to top, #000 30%, transparent 100%); mask-image: linear-gradient(to top, #000 30%, transparent 100%);
  }
  /* The grid moves on its own layer, one line's step at a time, so the graphics chip draws it */
  #decor-back .floor::before {
    content: ''; position: absolute; left: 0; right: 0; top: -60px; bottom: 0;
    background:
      linear-gradient(rgba(255,60,200,0.55) 2px, transparent 2px) 0 0 / 100% 60px,
      linear-gradient(90deg, rgba(61,242,255,0.4) 2px, transparent 2px) 0 0 / 80px 100%;
    animation: arcadeFloor 2.4s linear infinite; will-change: transform;
  }
  @keyframes arcadeFloor { to { transform: translateY(60px); } }
  /* Horizon glow */
  #decor-back .horizon {
    position: absolute; left: 0; right: 0; bottom: 30vh; height: 2px;
    background: #ff3cc8; box-shadow: 0 0 30px 10px rgba(255,60,200,0.35); opacity: 0.5;
  }
  /* Drifting pixel sprites */
  #decor-back .px { position: absolute; color: var(--c); font-style: normal; opacity: 0.16; animation: arcadeBob ease-in-out infinite alternate; }
  @keyframes arcadeBob { to { transform: translateY(-26px); } }
  /* A zapped invader flashes and vanishes for a while */
  #decor-back .px.zapped { animation: arcadeZap 0.5s ease-out forwards; }
  @keyframes arcadeZap { 0% { opacity: 1; transform: scale(1.6); filter: drop-shadow(0 0 14px #fff); } 100% { opacity: 0; transform: scale(0.2); } }
  /* The easter egg page: a giant invader with neon sprites on the strings */
  #egg .egg-cloud { display: none; }
  #egg .egg-lure span { font-size: 1.5em; filter: drop-shadow(0 0 8px #ff3cc8); }
  /* The room sits behind the same CRT glass as the game */
  #egg::after { content: ''; position: absolute; inset: 0; z-index: 4; pointer-events: none; background: repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0 2px, transparent 2px 4px), radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.5) 100%); }
  html.phone #egg::after { display: none; }
  #egg .egg-dandelion { filter: hue-rotate(160deg) saturate(2) drop-shadow(0 0 6px #3df2ff); }
  #egg { --egg-cord: rgba(61,242,255,0.45); background: radial-gradient(ellipse at 50% 55%, #2b0d63, #07031a 75%); }
  .egg-art { filter: drop-shadow(0 0 40px #ff3cc8) drop-shadow(0 0 70px rgba(61,242,255,0.55)); }
  .ar-alien { animation: arStep 1s steps(2) infinite; }
  @keyframes arStep { 50% { transform: translateX(3%) skewX(-3deg); } }
  .ar-eyes { animation: arcadeBlink 2.2s steps(2) infinite; }
  #egg .egg-side i { color: var(--c); font-size: 26px; text-shadow: 0 0 12px var(--c); animation: arcadeBlink 1.1s steps(2) infinite; animation-delay: var(--d); }
  @keyframes arcadeBlink { 50% { opacity: 0.45; } }
`,
  icons: { title: "🕹️", winner: "🏆", tie: "🎮" },
  // Zapping the three space invaders in the background, quickly, opens a page with a giant one
  egg: {
    hint: "Three faint space invaders 👾 float in the background. Click all three, one after another, within ten seconds.",
    riddle: "Three visitors from far away hide where the neon plays. Send them all home before ten ticks slip away.",
    art: '<svg viewBox="-0.5 -0.5 14 10" class="ar-alien" shape-rendering="crispEdges" aria-label="Pixel alien"><defs><linearGradient id="arG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7be0"/><stop offset="1" stop-color="#9b6bff"/></linearGradient></defs><g fill="url(#arG)"><rect x="4" y="0" width="1.02" height="1.02"/><rect x="5" y="0" width="1.02" height="1.02"/><rect x="6" y="0" width="1.02" height="1.02"/><rect x="7" y="0" width="1.02" height="1.02"/><rect x="8" y="0" width="1.02" height="1.02"/><rect x="2" y="1" width="1.02" height="1.02"/><rect x="3" y="1" width="1.02" height="1.02"/><rect x="4" y="1" width="1.02" height="1.02"/><rect x="5" y="1" width="1.02" height="1.02"/><rect x="6" y="1" width="1.02" height="1.02"/><rect x="7" y="1" width="1.02" height="1.02"/><rect x="8" y="1" width="1.02" height="1.02"/><rect x="9" y="1" width="1.02" height="1.02"/><rect x="10" y="1" width="1.02" height="1.02"/><rect x="1" y="2" width="1.02" height="1.02"/><rect x="2" y="2" width="1.02" height="1.02"/><rect x="3" y="2" width="1.02" height="1.02"/><rect x="4" y="2" width="1.02" height="1.02"/><rect x="5" y="2" width="1.02" height="1.02"/><rect x="6" y="2" width="1.02" height="1.02"/><rect x="7" y="2" width="1.02" height="1.02"/><rect x="8" y="2" width="1.02" height="1.02"/><rect x="9" y="2" width="1.02" height="1.02"/><rect x="10" y="2" width="1.02" height="1.02"/><rect x="11" y="2" width="1.02" height="1.02"/><rect x="0" y="3" width="1.02" height="1.02"/><rect x="1" y="3" width="1.02" height="1.02"/><rect x="2" y="3" width="1.02" height="1.02"/><rect x="5" y="3" width="1.02" height="1.02"/><rect x="6" y="3" width="1.02" height="1.02"/><rect x="7" y="3" width="1.02" height="1.02"/><rect x="10" y="3" width="1.02" height="1.02"/><rect x="11" y="3" width="1.02" height="1.02"/><rect x="12" y="3" width="1.02" height="1.02"/><rect x="0" y="4" width="1.02" height="1.02"/><rect x="1" y="4" width="1.02" height="1.02"/><rect x="2" y="4" width="1.02" height="1.02"/><rect x="5" y="4" width="1.02" height="1.02"/><rect x="6" y="4" width="1.02" height="1.02"/><rect x="7" y="4" width="1.02" height="1.02"/><rect x="10" y="4" width="1.02" height="1.02"/><rect x="11" y="4" width="1.02" height="1.02"/><rect x="12" y="4" width="1.02" height="1.02"/><rect x="0" y="5" width="1.02" height="1.02"/><rect x="1" y="5" width="1.02" height="1.02"/><rect x="2" y="5" width="1.02" height="1.02"/><rect x="3" y="5" width="1.02" height="1.02"/><rect x="4" y="5" width="1.02" height="1.02"/><rect x="5" y="5" width="1.02" height="1.02"/><rect x="6" y="5" width="1.02" height="1.02"/><rect x="7" y="5" width="1.02" height="1.02"/><rect x="8" y="5" width="1.02" height="1.02"/><rect x="9" y="5" width="1.02" height="1.02"/><rect x="10" y="5" width="1.02" height="1.02"/><rect x="11" y="5" width="1.02" height="1.02"/><rect x="12" y="5" width="1.02" height="1.02"/><rect x="2" y="6" width="1.02" height="1.02"/><rect x="3" y="6" width="1.02" height="1.02"/><rect x="4" y="6" width="1.02" height="1.02"/><rect x="8" y="6" width="1.02" height="1.02"/><rect x="9" y="6" width="1.02" height="1.02"/><rect x="10" y="6" width="1.02" height="1.02"/><rect x="1" y="7" width="1.02" height="1.02"/><rect x="2" y="7" width="1.02" height="1.02"/><rect x="5" y="7" width="1.02" height="1.02"/><rect x="6" y="7" width="1.02" height="1.02"/><rect x="7" y="7" width="1.02" height="1.02"/><rect x="10" y="7" width="1.02" height="1.02"/><rect x="11" y="7" width="1.02" height="1.02"/><rect x="0" y="8" width="1.02" height="1.02"/><rect x="1" y="8" width="1.02" height="1.02"/><rect x="11" y="8" width="1.02" height="1.02"/><rect x="12" y="8" width="1.02" height="1.02"/></g><g fill="#3df2ff" class="ar-eyes"><rect x="3.3" y="3.3" width="1.4" height="1.4"/><rect x="8.3" y="3.3" width="1.4" height="1.4"/></g></svg>',
    symbols: ["👾", "🕹️", "🍒", "💎", "🚀", "⭐"],
    drop: "🍒",
    artifact: { icon: "🕹️", name: "The golden joystick" },
    actions: [
      { fx: "disco" },
      { fx: "rain", items: ["👾", "🍒", "🪙", "⭐"] },
      { fx: "quake" },
      { fx: "tune", sound: "chip", notes: [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.6], [1047, 0.72], [1319, 0.84], [1568, 1.08], [1319, 1.2], [1568, 1.32], [2093, 1.56]] },
      { fx: "vortex", items: ["👾", "🛸", "⭐"] },
    ],
    lures: ["👾", "🛸", "🤖", "🕹️", "👽", "🚀"],
    words: ["pixel", "arcade", "joystick", "score", "coin", "level", "retro", "neon", "bonus", "player"],
    ground: ["#3a1070", "#12042e"],
    scene: { kind: "palms", orb: "retro", orbX: 960, glow: "#ff3cc8" },
    colors: ["#ff3cc8", "#3df2ff", "#ffe94d", "#4dffa6", "#9b6bff"],
    item: (i) => ["◆", "▲", "●", "■"][i % 4],
  },
  confetti: ["#ff3cc8", "#3df2ff", "#ffe94d", "#4dffa6", "#ffffff", "#9b6bff"],
  sounds: {
    powerup({ tone }) {
      // Coin blip, then a fast rising chip arpeggio
      tone(988, 0, 0.06, 'square', 0.1);
      tone(1319, 0.06, 0.18, 'square', 0.1);
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.3 + i * 0.05, i === 6 ? 0.4 : 0.06, 'square', 0.07));
    },
    fanfare({ tone }) {
      // Original high-score jingle
      const C = 523, E = 659, G = 784, A = 880, C2 = 1047, D2 = 1175, E2 = 1319, G2 = 1568;
      const notes = [[G, 0.5], [C2, 0.5], [E2, 0.5], [G2, 1], [E2, 0.5], [G2, 1.5],
                     [A, 0.5], [C2, 0.5], [D2, 0.5], [E2, 1], [D2, 0.5], [C2, 2]];
      const beat = 0.16;
      let t = 0;
      notes.forEach(([f, len]) => {
        tone(f, t, len * beat * 0.9, 'square', 0.08);
        tone(f / 4, t, len * beat * 0.9, 'triangle', 0.1);
        t += len * beat;
      });
      tone(C, t, 0.6, 'triangle', 0.12);
    },
  },
  decorate({ back, egg }) {
    const sprites = ['👾', '⭐', '◆', '▲', '●', '■'];
    const colors = ['#ff3cc8', '#3df2ff', '#ffe94d', '#4dffa6', '#9b6bff'];
    const px = Array.from({ length: 16 }, (_, i) =>
      `<i class="px" style="left:${3 + Math.random() * 94}%;top:${4 + Math.random() * 55}%;font-size:calc(${16 + Math.random() * 22}px * var(--k));--c:${colors[i % colors.length]};animation-duration:${3 + Math.random() * 3}s;animation-delay:${-Math.random() * 4}s">${sprites[i % sprites.length]}</i>`).join('');
    const stars = Array.from({ length: 40 }, () => `<i class="st" style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() * 60).toFixed(1)}%;opacity:${(0.25 + Math.random() * 0.5).toFixed(2)};animation-duration:${(0.8 + Math.random() * 2.4).toFixed(1)}s;animation-delay:${(-Math.random() * 3).toFixed(1)}s"></i>`).join('');
    back.innerHTML = `${stars}<div class="horizon"></div><div class="floor"></div>${px}`;

    // Each invader clicked is zapped; all of them within ten seconds open the easter egg
    if (!egg) return;
    const invaders = () => [...back.querySelectorAll('.px')].filter((el) => el.textContent === '👾');
    let started = 0, timer = null;
    const restore = () => { invaders().forEach((el) => el.classList.remove('zapped')); started = 0; };
    egg.on('pointerdown', (e) => {
      if (e.button > 0 || !egg.free(e)) return;
      const hit = invaders().find((el) => { const r = el.getBoundingClientRect(); return !el.classList.contains('zapped') && e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8; });
      if (!hit) return;
      if (!started) { started = Date.now(); clearTimeout(timer); timer = setTimeout(restore, 10000); }
      hit.classList.add('zapped');
      if (invaders().every((el) => el.classList.contains('zapped'))) { clearTimeout(timer); setTimeout(restore, 1200); egg.open(); }
    });
  },
};
