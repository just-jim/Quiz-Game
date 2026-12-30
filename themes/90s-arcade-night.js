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
  .cat { background: linear-gradient(180deg, #12043a, #2b0b5e); border-top-color: #3df2ff; }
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
  /* Neon grid floor */
  #decor-back .floor {
    position: absolute; left: -50%; right: -50%; bottom: 0; height: 42vh;
    background:
      linear-gradient(rgba(255,60,200,0.55) 2px, transparent 2px) 0 0 / 100% 60px,
      linear-gradient(90deg, rgba(61,242,255,0.4) 2px, transparent 2px) 0 0 / 80px 100%;
    transform: perspective(380px) rotateX(62deg); transform-origin: 50% 100%;
    opacity: 0.35; animation: arcadeFloor 2.4s linear infinite;
    -webkit-mask-image: linear-gradient(to top, #000 30%, transparent 100%); mask-image: linear-gradient(to top, #000 30%, transparent 100%);
  }
  @keyframes arcadeFloor { to { background-position: 0 60px, 0 0; } }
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
  #egg { --egg-cord: rgba(61,242,255,0.45); background: radial-gradient(ellipse at 50% 55%, #2b0d63, #07031a 75%); }
  .egg-art { filter: drop-shadow(0 0 30px #ff3cc8) drop-shadow(0 0 70px rgba(61,242,255,0.6)); }
  #egg .egg-side i { color: var(--c); font-size: 26px; text-shadow: 0 0 12px var(--c); animation: arcadeBlink 1.1s steps(2) infinite; animation-delay: var(--d); }
  @keyframes arcadeBlink { 50% { opacity: 0.45; } }
`,
  icons: { title: "🕹️", winner: "🏆", tie: "🎮" },
  // Zapping the three space invaders in the background, quickly, opens a page with a giant one
  egg: {
    hint: "Three faint space invaders 👾 float in the background. Click all three, one after another, within ten seconds.",
    art: "👾",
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
    back.innerHTML = `<div class="horizon"></div><div class="floor"></div>${px}`;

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
