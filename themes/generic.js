(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["generic"] = {
  name: "Generic",
  css: `
  /* Palette: Tokyo Night, a clean midnight with soft neon accents */
  :root {
    --bg1: #101118; --bg2: #1a1b26;
    --cell1: #2b3050; --cell2: #1f2335;
    --pine1: #2b3050; --pine2: #1f2335;
    --gold: #e0af68; --gold-deep: #c0904d;
    --ink: #c8d3f5; --muted: #8b93bf;
    --ok: #9ece6a; --bad: #f7768e; --pu: #7dcfff;
    --panel: #1b1d2b; --panel-2: #161722; --veil: rgba(16,17,24,0.88); --veil-strong: rgba(16,17,24,0.95);
  }
  body { background: #101118; }
  /* One accent colour per column */
  .board > [data-col="0"] { --accent: #7aa2f7; }
  .board > [data-col="1"] { --accent: #bb9af7; }
  .board > [data-col="2"] { --accent: #7dcfff; }
  .board > [data-col="3"] { --accent: #9ece6a; }
  .board > [data-col="4"] { --accent: #ff9e64; }
  .board > [data-col="5"] { --accent: #f7768e; }
  /* Category headers: dark glass with the column colour on top */
  .cat {
    background: linear-gradient(180deg, color-mix(in srgb, var(--accent, #7aa2f7) 16%, #1f2335), #1a1b26);
    border-top-color: var(--accent, #7aa2f7); --cat-edge: var(--accent, #7aa2f7); color: #e1e7ff;
    box-shadow: inset 0 0 0 1px rgba(200,211,245,0.06), 0 8px 20px rgba(0,0,0,0.35);
  }
  /* Glass squares: a hairline edge, a faint lit top and the value in the column colour */
  .cell {
    background:
      linear-gradient(180deg, color-mix(in srgb, var(--accent, #7aa2f7) 12%, transparent), transparent 55%),
      linear-gradient(180deg, #23263a 0%, #1b1d2b 100%);
    color: var(--accent, var(--gold));
    text-shadow: 0 0 22px color-mix(in srgb, var(--accent, #7aa2f7) 45%, transparent), 0 2px 0 rgba(0,0,0,0.4);
    box-shadow: inset 0 0 0 1px rgba(200,211,245,0.08), inset 0 1px 0 rgba(255,255,255,0.06), 0 8px 20px rgba(0,0,0,0.35);
  }
  .cell:hover:not(:disabled) { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent, #7aa2f7) 60%, transparent), 0 10px 26px rgba(0,0,0,0.45); }
  .cell.done { background: rgba(200,211,245,0.03); box-shadow: inset 0 0 0 1px rgba(200,211,245,0.04); }
  /* Setup sections, team cards and popups as frosted panels with a hairline edge */
  .setup section { background: rgba(31,35,53,0.62); box-shadow: inset 0 0 0 1px rgba(200,211,245,0.07), 0 12px 30px rgba(0,0,0,0.25); backdrop-filter: blur(12px); }
  .team { background: rgba(31,35,53,0.7); border-color: rgba(200,211,245,0.07); backdrop-filter: blur(12px); }
  .team.picking { border-color: var(--gold); background: rgba(224,175,104,0.12); }
  .modal { border-color: rgba(200,211,245,0.1); box-shadow: 0 30px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.04); }
  .btn { border-color: rgba(200,211,245,0.14); background: rgba(200,211,245,0.07); }
  .btn:hover:not(:disabled) { background: rgba(200,211,245,0.14); }
  .btn.primary { background: linear-gradient(180deg, #e8bb7a, #e0af68); border-color: #e0af68; color: #1a1b26; box-shadow: 0 6px 18px rgba(224,175,104,0.25); }
  .btn.primary:hover:not(:disabled) { background: linear-gradient(180deg, #f0c78a, #e6b874); }
  #overlay { background: radial-gradient(ellipse at 50% 35%, #262a42, #101118 72%); }
  @keyframes flash { from { background: #4a1f2e; } to { background: #101118; } }
  /* Still glows and a faint dot grid behind everything */
  #decor-back .glow { position: absolute; border-radius: 50%; filter: blur(130px); opacity: 0.22; }
  #decor-back .dots {
    position: absolute; inset: 0;
    background-image: radial-gradient(rgba(200,211,245,0.09) 1px, transparent 1.5px); background-size: 28px 28px;
    -webkit-mask-image: radial-gradient(ellipse at 50% 30%, #000 20%, transparent 75%); mask-image: radial-gradient(ellipse at 50% 30%, #000 20%, transparent 75%);
  }
  /* A corner clicked in the easter egg's order glows for a moment */
  .gen-corner { position: fixed; z-index: 95; width: 120px; height: 120px; margin: -60px; border-radius: 50%; pointer-events: none; background: radial-gradient(circle, rgba(187,154,247,0.55), transparent 70%); animation: genCorner 0.7s ease-out forwards; }
  @keyframes genCorner { from { transform: scale(0.3); opacity: 1; } to { transform: scale(1.4); opacity: 0; } }
  /* The easter egg page: a glowing orb with soft dots on the strings */
  #egg { --egg-cord: rgba(169,177,214,0.4); }
  .egg-orb { display: block; width: min(40vh, 56vw); height: min(40vh, 56vw); border-radius: 50%; background: radial-gradient(circle at 35% 30%, #ffffff, #bb9af7 35%, #7aa2f7 70%, #3b4a8a); box-shadow: 0 0 80px rgba(122,162,247,0.6), inset -20px -30px 60px rgba(0,0,0,0.25); animation: genOrb 6s ease-in-out infinite; }
  @keyframes genOrb { 50% { filter: hue-rotate(40deg); } }
  #egg .egg-side i { width: 16px; height: 16px; border-radius: 50%; background: var(--c); box-shadow: 0 0 12px var(--c); }

`,
  // Clicking the four corners of the screen in turn, clockwise, opens a page with a glowing orb
  egg: {
    hint: "Click the four corners of the screen in turn, clockwise from the top left, within eight seconds.",
    riddle: "Follow the clock's own path, from where every story starts, and visit all four of its far-off parts.",
    art: '<span class="egg-orb" aria-label="Orb"></span>',
    symbols: ["🔷", "🟣", "🟢", "🟠", "⭐", "💠"],
    drop: "⭐",
    artifact: { icon: "💎", name: "The perfect diamond" },
    actions: [
      { fx: "supernova" },
      { fx: "vortex", items: ["🔷", "💠", "⭐", "🟣"] },
      { fx: "orbit", items: ["💎", "🔷", "✨"] },
      { fx: "tune", sound: "glass", notes: [[784, 0], [988, 0.25], [1175, 0.5], [1568, 0.75], [1175, 1.15], [1319, 1.4], [1568, 1.65]] },
      { fx: "fireworks" },
    ],
    lures: ["🐞", "🦋", "🐌", "🐝", "🐢", "🦔"],
    words: ["quiz", "smart", "answer", "puzzle", "secret", "clever", "bright", "winner", "riddle", "trivia"],
    ground: ["#3a4670", "#1a2038"],
    scene: { kind: "hills", orb: "moon", glow: "#bb9af7" },
    colors: ["#7aa2f7", "#bb9af7", "#7dcfff", "#9ece6a", "#e0af68"],
  },
  icons: { title: "", winner: "🏆", tie: "🤝" },
  confetti: ["#7aa2f7", "#bb9af7", "#7dcfff", "#9ece6a", "#ff9e64", "#f7768e", "#e0af68"],
  sounds: {
    powerup({ tone, bell }) {
      // Quick shimmer, then a rising major-seventh arpeggio
      for (let k = 0; k < 6; k++) tone(1760 + k * 120, k * 0.03, 0.07, 'triangle', 0.05);
      [1047, 1319, 1568, 1976, 2093].forEach((f, i) => bell(f, 0.2 + i * 0.08, i === 4 ? 1.2 : 0.4));
    },
    fanfare({ bell }) {
      // Original motif: two rising phrases and a held chord
      [[523, 0, 0.5], [659, 0.16, 0.5], [784, 0.32, 0.6], [659, 0.56, 0.4], [784, 0.72, 0.5], [988, 0.88, 0.6],
       [1047, 1.12, 1.8], [784, 1.12, 1.8], [523, 1.12, 1.8]].forEach(([f, t, d]) => bell(f, t, d));
    },
  },
  decorate({ back, egg }) {
    // Two still colour glows over a faint dot grid
    back.innerHTML = '<i class="dots"></i>'
      + '<i class="glow" style="left:-14vw;top:-22vh;width:54vw;height:54vw;background:#7aa2f7"></i>'
      + '<i class="glow" style="right:-16vw;bottom:-26vh;width:58vw;height:58vw;background:#bb9af7"></i>';

    // The corners in order, top left first; a wrong corner or a slow click starts again
    if (!egg) return;
    let next = 0, first = 0;
    egg.on('pointerdown', (e) => {
      if (e.button > 0 || !egg.free(e)) return;
      const zone = Math.min(140, innerWidth * 0.12, innerHeight * 0.16), left = e.clientX < zone, right = e.clientX > innerWidth - zone, top = e.clientY < zone, bottom = e.clientY > innerHeight - zone;
      const corner = top && left ? 0 : top && right ? 1 : bottom && right ? 2 : bottom && left ? 3 : -1;
      if (corner < 0) return;
      if (next && Date.now() - first > 8000) next = 0;
      if (corner !== next) { next = 0; if (corner !== 0) return; }
      if (next === 0) first = Date.now();
      const ring = document.createElement('i');
      ring.className = 'gen-corner'; ring.style.left = `${e.clientX}px`; ring.style.top = `${e.clientY}px`;
      document.body.appendChild(ring); setTimeout(() => ring.remove(), 800);
      next += 1;
      if (next === 4) { next = 0; egg.open(); }
    });
  },
};
