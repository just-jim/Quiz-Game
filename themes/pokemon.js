(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["pokemon"] = {
  name: "Pokémon",
  css: `
  /* Palette: twilight blue sky, capture-ball red and electric yellow */
  :root {
    --bg1: #0b1640; --bg2: #2a5bb8;
    --cell1: #d8261c; --cell2: #7a0f0a;
    --pine1: #2a5bb8; --pine2: #13306e;
    --gold: #ffd21f; --gold-deep: #c99a00;
    --ink: #fffdf5; --muted: #b8c6ec;
    --ok: #5fe08a; --bad: #ff6b5e; --pu: #7fe3ff;
    --panel: #12245a; --panel-2: #0f1e4c; --veil: rgba(11,22,64,0.88); --veil-strong: rgba(11,22,64,0.95);
  }
  body { background: linear-gradient(160deg, #2f66c4 0%, #1a3a8a 45%, #0b1640 100%) fixed; }
  /* One energy-type colour per column */
  .board > [data-col="0"] { --accent: #ff5a3c; }
  .board > [data-col="1"] { --accent: #3f9bff; }
  .board > [data-col="2"] { --accent: #4fd26a; }
  .board > [data-col="3"] { --accent: #ffd21f; }
  .board > [data-col="4"] { --accent: #ff6fc0; }
  .board > [data-col="5"] { --accent: #6fe6e0; }
  /* Category headers: dark glass with the type colour on top */
  .cat {
    background: linear-gradient(180deg, color-mix(in srgb, var(--accent, #ff5a3c) 28%, #13306e), #0f1e4c);
    border-top-color: var(--accent, #ff5a3c); --cat-edge: var(--accent, #ff5a3c); color: #fffdf5;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.08), 0 8px 20px rgba(0,0,0,0.35);
  }
  /* Glossy type-coloured squares with yellow values */
  .cell {
    background:
      radial-gradient(ellipse at 50% 18%, rgba(255,255,255,0.22) 0%, transparent 45%),
      linear-gradient(180deg, color-mix(in srgb, var(--accent, #ff5a3c) 70%, #1a1a2e) 0%, color-mix(in srgb, var(--accent, #ff5a3c) 35%, #0b1030) 100%);
    color: #ffd21f;
    text-shadow: 0 3px 0 #1d2a6b, 0 0 18px rgba(0,0,0,0.55);
    box-shadow: inset 0 0 0 3px rgba(20,24,60,0.55), inset 0 2px 0 rgba(255,255,255,0.25), 0 8px 20px rgba(0,0,0,0.4);
  }
  .cell:hover:not(:disabled) { box-shadow: inset 0 0 0 3px #ffd21f, 0 10px 26px rgba(0,0,0,0.5); }
  .cell.done { background: rgba(255,255,255,0.04); box-shadow: inset 0 0 0 1px rgba(255,255,255,0.06); }
  .btn.primary { background: linear-gradient(180deg, #ff4a3a, #c81e14); border-color: #ff6b5e; color: #fffdf5; box-shadow: 0 6px 18px rgba(216,38,28,0.35); }
  .btn.primary:hover:not(:disabled) { background: linear-gradient(180deg, #ff6050, #d8261c); }
  .team.picking { border-color: var(--gold); background: rgba(255,210,31,0.12); }
  /* Clouds drifting by */
  #decor-back .pk-cloud { position: absolute; left: -30vw; width: var(--w); height: calc(var(--w) * 0.34); border-radius: 999px; background: #fff; animation: pkCloud linear infinite; filter: blur(2px); }
  #decor-back .pk-cloud::before, #decor-back .pk-cloud::after { content: ''; position: absolute; bottom: 30%; border-radius: 50%; background: #fff; }
  #decor-back .pk-cloud::before { left: 16%; width: 40%; height: 130%; }
  #decor-back .pk-cloud::after { left: 46%; width: 34%; height: 100%; }
  @keyframes pkCloud { to { transform: translateX(160vw); } }
  html.phone #decor-back .pk-cloud { display: none; }
  #overlay { background: radial-gradient(ellipse at 50% 30%, #2f66c4, #13306e 50%, #0b1640 85%); }
  @keyframes flash { from { background: #8a1410; } to { background: #0b1640; } }
  /* Capture balls drifting up behind the board */
  #decor-back .ball {
    position: absolute; bottom: -90px; border-radius: 50%;
    width: var(--s); height: var(--s);
    background: linear-gradient(180deg, #e3350d 0 45%, #1a1a1a 45% 55%, #f4f4f4 55% 100%);
    box-shadow: inset 0 0 0 3px #1a1a1a, inset -6px -8px 0 rgba(0,0,0,0.12);
    animation: drift linear infinite;
  }
  #decor-back .ball::after {
    content: ''; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    width: 30%; height: 30%; border-radius: 50%; background: #f4f4f4; box-shadow: 0 0 0 3px #1a1a1a;
  }
  @keyframes drift { to { transform: translate(var(--drift), -120vh) rotate(var(--spin)); } }
  /* A ball being swirled stops drifting and lights up; let go, it floats back */
  #decor-back .ball { transition: translate 0.5s cubic-bezier(.3,1.4,.5,1), opacity 0.3s; }
  #decor-back .ball.held { animation-play-state: paused; opacity: 0.95 !important; transition: opacity 0.2s; }
  /* The easter egg page: a giant capture ball, with small ones on the strings */
  #egg { --egg-cord: rgba(255,255,255,0.35); background: radial-gradient(ellipse at 50% 92%, rgba(255,180,90,0.35), transparent 55%), radial-gradient(ellipse at 50% 80%, rgba(120,80,170,0.35), transparent 60%), linear-gradient(180deg, #2f66c4 0%, #1e3a8a 45%, #0b1640 100%); }
  #egg .egg-cloud b { background: #fff; opacity: 0.18; }
  /* Electric sparks among the balls on the strings */
  #egg .egg-side i:has(.pk-bolt) { background: none; box-shadow: none; width: 28px; height: 28px; }
  #egg .egg-side i:has(.pk-bolt)::after { display: none; }
  #egg .pk-bolt { display: block; font-size: 26px; line-height: 28px; text-align: center; filter: drop-shadow(0 0 6px #ffd21f); }
  #egg .egg-ball { background-image: radial-gradient(circle at 35% 25%, rgba(255,255,255,0.35), transparent 30%), linear-gradient(180deg, #e3350d 0 45%, #1a1a1a 45% 55%, #f4f4f4 55% 100%); }
  #egg .egg-vignette { background: radial-gradient(ellipse at 50% 45%, transparent 60%, rgba(11,22,64,0.6)); }
  #egg .egg-side i:nth-child(3n) { width: 34px; height: 34px; } #egg .egg-side i:nth-child(4n) { width: 20px; height: 20px; }
  #egg .egg-side i { filter: drop-shadow(0 3px 4px rgba(0,0,0,0.35)); }
  .egg-ball, #egg .egg-side i {
    border-radius: 50%;
    background: linear-gradient(180deg, #e3350d 0 45%, #1a1a1a 45% 55%, #f4f4f4 55% 100%);
    box-shadow: inset 0 0 0 3px #1a1a1a, inset -6px -8px 0 rgba(0,0,0,0.12);
  }
  .egg-ball { position: relative; display: block; width: min(44vh, 58vw); height: min(44vh, 58vw); box-shadow: inset 0 0 0 calc(min(44vh, 58vw) * 0.04) #1a1a1a, inset -24px -30px 0 rgba(0,0,0,0.14), 0 0 60px rgba(255,210,31,0.35); animation: eggWobble 3.2s ease-in-out infinite; }
  .egg-ball::after, #egg .egg-side i::after {
    content: ''; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    width: 30%; height: 30%; border-radius: 50%; background: #f4f4f4; box-shadow: 0 0 0 3px #1a1a1a;
  }
  .egg-ball::after { box-shadow: 0 0 0 calc(min(44vh, 58vw) * 0.035) #1a1a1a, 0 0 24px #fff8; }
  @keyframes eggWobble { 0%, 60%, 100% { transform: rotate(0); } 70% { transform: rotate(-12deg); } 80% { transform: rotate(10deg); } 90% { transform: rotate(-5deg); } }
  #egg .egg-side i { width: 26px; height: 26px; }
  /* A capture ball before the quiz name */
  .pk-title-ball { position: relative; display: inline-block; width: 0.8em; height: 0.8em; vertical-align: -0.04em; border-radius: 50%; background: linear-gradient(180deg, #e3350d 0 45%, #1a1a1a 45% 55%, #f4f4f4 55% 100%); box-shadow: inset 0 0 0 0.07em #1a1a1a; }
  .pk-title-ball::after { content: ''; position: absolute; left: 50%; top: 50%; width: 30%; height: 30%; transform: translate(-50%, -50%); border-radius: 50%; background: #f4f4f4; box-shadow: 0 0 0 0.06em #1a1a1a; }
  /* Electric sparks twinkling here and there */
  #decor-back .spark { position: absolute; font-style: normal; animation: zap 2.6s ease-in-out infinite; }
  @keyframes zap { 0%, 70%, 100% { opacity: 0; transform: scale(0.6); } 80% { opacity: 0.35; transform: scale(1.1); } 90% { opacity: 0.15; transform: scale(0.9); } }
`,
  icons: { title: '<span class="pk-title-ball" aria-hidden="true"></span>', winner: "🏆", tie: "⚡" },
  // Swirling one of the floating capture balls round six times opens a page with a giant one
  egg: {
    hint: "Grab one of the faint capture balls floating up in the background and swirl it round in circles, six times.",
    riddle: "Round and round the drifting one goes. Six times dizzy, and the secret shows.",
    symbols: ["⚡", "🔥", "💧", "🌿", "⭐", "🥚"],
    drop: "⚡",
    artifact: { icon: "🥇", name: "The champion medal" },
    actions: [
      { fx: "spin" },
      { fx: "quake" },
      { fx: "orbit", items: ["⭐", "⚡", "🍃", "🔥", "💧"] },
      { fx: "vortex", items: ["⚡", "⭐", "✨"] },
      { fx: "tune", sound: "chip", notes: [[784, 0], [784, 0.15], [784, 0.3], [1047, 0.5], [988, 0.8], [880, 1.0], [784, 1.2], [1175, 1.5], [1568, 1.8]] },
    ],
    lures: ["🐛", "🐦", "🐭", "🐢", "🦎", "🐸"],
    words: ["catch", "trainer", "spark", "thunder", "battle", "evolve", "berry", "badge", "journey", "rival"],
    item: (i, s) => ((i + s) % 4 === 3 ? '<b class="pk-bolt">⚡</b>' : ''),
    ground: ["#2e6b3f", "#1f4d3a"],
    scene: { kind: "hills", orb: "sun", orbX: 1500, sun: "#ffc060", glow: "#ff7a3c" },
    art: '<span class="egg-ball" aria-label="Capture ball"></span>',
  },
  confetti: ["#e3350d", "#ffffff", "#ffd21f", "#3f9bff", "#4fd26a", "#ff6fc0"],
  sounds: {
    powerup({ tone }) {
      // Original chiptune item jingle: a fast rising run and a held high note
      [988, 1175, 1319, 1568, 1976].forEach((f, i) => tone(f, i * 0.07, 0.09, 'square', 0.06));
      tone(2349, 0.38, 0.45, 'square', 0.05);
      tone(1175, 0.38, 0.45, 'triangle', 0.08);
    },
    fanfare({ tone }) {
      // Original 8-bit victory motif with a bass line
      const melody = [[784, 1], [784, 0.5], [784, 0.5], [988, 1], [880, 0.5], [784, 0.5],
                      [880, 1], [1047, 1], [988, 0.5], [880, 0.5], [784, 0.5], [880, 0.5], [1175, 2.5]];
      const bass = [[196, 2], [247, 2], [220, 2], [262, 1], [294, 3]];
      const beat = 0.2;
      let t = 0;
      melody.forEach(([f, len]) => { tone(f, t, len * beat * 0.9, 'square', 0.06); t += len * beat; });
      t = 0;
      bass.forEach(([f, len]) => { tone(f, t, len * beat * 0.95, 'triangle', 0.1); t += len * beat; });
    },
  },
  decorate({ back, egg }) {
    // Capture balls floating upward
    const balls = Array.from({ length: 14 }, () => {
      const size = 26 + Math.random() * 40;
      const dur = 22 + Math.random() * 20;
      return `<i class="ball" style="left:${Math.random() * 96}%;--s:calc(${size.toFixed(0)}px * var(--k));opacity:${(0.1 + Math.random() * 0.12).toFixed(2)};--drift:calc(${((Math.random() - 0.5) * 160).toFixed(0)}px * var(--k));--spin:${Math.random() < 0.5 ? '-' : ''}${(180 + Math.random() * 360).toFixed(0)}deg;animation-duration:${dur.toFixed(1)}s;animation-delay:${(-Math.random() * dur).toFixed(1)}s"></i>`;
    }).join('');
    // Scattered electric sparks
    const sparks = Array.from({ length: 12 }, () => `<i class="spark" style="left:${(Math.random() * 96).toFixed(1)}%;top:${(Math.random() * 92).toFixed(1)}%;font-size:calc(${(18 + Math.random() * 22).toFixed(0)}px * var(--k));animation-delay:${(-Math.random() * 2.6).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 2).toFixed(1)}s">⚡</i>`).join('');
    // Soft clouds drifting across the evening sky
    const clouds = Array.from({ length: 5 }, (_, i) => `<div class="pk-cloud" style="top:${(6 + i * 11 + Math.random() * 6).toFixed(1)}%;--w:calc(${(140 + Math.random() * 160).toFixed(0)}px * var(--k));animation-duration:${(90 + Math.random() * 70).toFixed(0)}s;animation-delay:${(-Math.random() * 160).toFixed(0)}s;opacity:${(0.05 + Math.random() * 0.07).toFixed(2)}"></div>`).join('');
    back.innerHTML = clouds + balls + sparks;

    // A ball under the pointer can be held and swirled; six full turns open the easter egg
    if (!egg) return;
    let held = null;
    const ballAt = (x, y) => [...back.querySelectorAll('.ball')].find((b) => {
      const r = b.getBoundingClientRect();
      return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) <= r.width / 2 + 6;
    });
    // Only while a ball is held does a touch stop the page from scrolling, so scrolling never waits on this
    const noScroll = (e) => { if (e.cancelable) e.preventDefault(); };
    const drop = () => { if (!held) return; held.ball.classList.remove('held'); held.ball.style.translate = ''; held = null; removeEventListener('touchmove', noScroll); };
    egg.on('pointerdown', (e) => {
      if (e.button > 0 || !egg.free(e)) return;
      const ball = ballAt(e.clientX, e.clientY); if (!ball) return;
      e.preventDefault();
      held = { ball, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, dir: null, turn: 0 };
      addEventListener('touchmove', noScroll, { passive: false });
      ball.classList.add('held');
    });
    egg.on('pointermove', (e) => {
      if (!held) return;
      const dx = e.clientX - held.x, dy = e.clientY - held.y;
      held.ball.style.translate = `${e.clientX - held.x0}px ${e.clientY - held.y0}px`;
      if (Math.hypot(dx, dy) < 6) return;
      // How far the pointer's direction turned, summed: one circle is a full turn
      const dir = Math.atan2(dy, dx);
      if (held.dir !== null) { let d = dir - held.dir; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; held.turn += d; }
      held.dir = dir; held.x = e.clientX; held.y = e.clientY;
      if (Math.abs(held.turn) >= Math.PI * 12) { drop(); egg.open(); }
    });
    egg.on('pointerup', drop);
    egg.on('pointercancel', drop);
  },
};
