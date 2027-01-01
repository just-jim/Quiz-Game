(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["new-years-eve"] = {
  name: "New Year's Eve",
  css: `
  /* Palette: a warm midnight of plum and ink, with champagne gold and a touch of rose */
  :root {
    --bg1: #07050f; --bg2: #221634;
    --cell1: #2f2152; --cell2: #170f2c;
    --pine1: #2f2152; --pine2: #170f2c;
    --gold: #f6c96a; --gold-deep: #c9913a;
    --ink: #fff8ec; --muted: #c1b4d2;
    --ok: #6fe3a8; --bad: #ff7a8e; --pu: #ffb3cf;
    --panel: #160f27; --panel-2: #120c21; --veil: rgba(7,5,15,0.88); --veil-strong: rgba(7,5,15,0.94);
  }
  /* Room for the garland */
  .setup { padding-top: 70px; }
  .settings { top: 66px; }
  .top-space { height: 58px; }
  /* Category headers in deep velvet with a champagne rim */
  .cat { background: radial-gradient(ellipse at 50% 0%, #3d2a63 0%, #22163c 55%, #140c26 100%); border-top-color: #f6c96a; --cat-edge: #f6c96a; }
  /* Velvet squares, candle-lit from above, with a gold hairline */
  .cell {
    background:
      radial-gradient(ellipse at 50% -10%, rgba(255,204,120,0.24) 0%, transparent 58%),
      radial-gradient(ellipse at 50% 120%, rgba(255,140,170,0.12) 0%, transparent 60%),
      linear-gradient(180deg, #2c1f4f 0%, #1a1131 100%);
    box-shadow: inset 0 0 0 1px rgba(246,201,106,0.38), inset 0 1px 0 rgba(255,236,190,0.18), inset 0 -4px 0 rgba(0,0,0,0.32), 0 6px 18px rgba(0,0,0,0.45);
  }
  .cell.done { box-shadow: none; }
  /* Solid team cards, so the city behind them doesn't show through */
  .team { background: linear-gradient(180deg, #261a40, #1a1230); box-shadow: inset 0 0 0 1px rgba(246,201,106,0.18), 0 6px 18px rgba(0,0,0,0.5); }
  .team.picking { background: linear-gradient(rgba(255,209,102,0.12), rgba(255,209,102,0.12)), linear-gradient(180deg, #261a40, #1a1230); }
  #overlay { background: radial-gradient(ellipse at 50% 110%, rgba(255,170,90,0.22), transparent 55%), radial-gradient(ellipse at center, #2a1b45, #07050f 78%); }
  @keyframes flash { from { background: #5a1532; } to { background: #07050f; } }
  /* The firework before the quiz name */
  .nye-fw { display: inline-block; width: 0.92em; height: 0.92em; vertical-align: -0.1em; overflow: visible; filter: drop-shadow(0 0 0.07em rgba(255,196,110,0.75)); }
  .nye-fw .rays { transform-origin: 0 0; animation: nyeFwPulse 3.2s ease-in-out infinite; }
  .nye-fw .tw { animation: nyeTwinkle 1.3s ease-in-out infinite alternate; }
  @keyframes nyeFwPulse { 0%, 100% { transform: scale(0.94) rotate(0deg); } 50% { transform: scale(1.04) rotate(4deg); } }
  /* A warm glow over the city, and soft lights out of focus */
  #decor-back .glow { position: absolute; left: -10%; right: -10%; bottom: -30vh; height: 75vh; background: radial-gradient(ellipse at 50% 100%, rgba(255,166,92,0.20), rgba(255,120,160,0.08) 45%, transparent 70%); }
  #decor-back .bokeh { position: absolute; border-radius: 50%; background: radial-gradient(circle, var(--c) 0%, transparent 68%); opacity: 0.32; animation: nyeFloat var(--dur) ease-in-out infinite alternate; animation-delay: var(--dl); }
  @keyframes nyeFloat { from { transform: translate(0, 0) scale(1); opacity: 0.18; } to { transform: translate(var(--dx), var(--dy)) scale(1.15); opacity: 0.4; } }
  /* Twinkling stars */
  #decor-back .star { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #fff6e0; animation: nyeTwinkle ease-in-out infinite alternate; }
  @keyframes nyeTwinkle { from { opacity: 0.15; } to { opacity: 0.95; } }
  /* Gold glitter drifting down */
  #decor-back .glit { position: absolute; top: -12px; width: 4px; height: 4px; background: #ffd98a; transform: rotate(45deg); box-shadow: 0 0 6px rgba(255,217,138,0.9); animation: nyeGlitter linear infinite; }
  @keyframes nyeGlitter { from { transform: translate(0, 0) rotate(45deg); } to { transform: translate(var(--drift), 106vh) rotate(405deg); } }
  /* The city at midnight, its windows lit */
  #decor-back .city { position: absolute; left: 0; right: 0; bottom: 0; }
  #decor-back .city svg { display: block; width: 100%; height: 100%; }
  #decor-back .city .b { fill: #0c0819; }
  #decor-back .city .b2 { fill: #140e26; }
  #decor-back .city .w { fill: #ffcf7f; }
  #decor-back .city .w.tw { animation: nyeTwinkle 2.6s ease-in-out infinite alternate; }
  /* Fireworks: each burst opens, droops as it fades, then waits for its next turn */
  #decor-back .fw { position: absolute; width: 0; height: 0; animation: nyeDroop var(--dur) ease-in infinite; animation-delay: var(--dl); }
  #decor-back .fw i {
    position: absolute; left: 0; top: 0; width: 3px; height: 14px; margin: -7px -1.5px; border-radius: 2px;
    background: linear-gradient(180deg, #fff 0%, var(--c) 45%, transparent 100%); box-shadow: 0 0 6px 1px var(--c); opacity: 0;
    animation: nyeBurst var(--dur) cubic-bezier(0.15, 0.8, 0.3, 1) infinite; animation-delay: var(--dl);
  }
  #decor-back .fw i:nth-child(even) { width: 4px; height: 4px; margin: -2px; border-radius: 50%; background: #fff; }
  #decor-back .fw b { position: absolute; left: -40px; top: -40px; width: 80px; height: 80px; border-radius: 50%; background: radial-gradient(circle, var(--c), transparent 65%); opacity: 0; animation: nyeFlashGlow var(--dur) ease-out infinite; animation-delay: var(--dl); }
  @keyframes nyeBurst {
    0% { opacity: 0; transform: rotate(var(--a)) translateY(0) scale(0.5); }
    2% { opacity: 1; }
    22% { opacity: 0.9; transform: rotate(var(--a)) translateY(calc(-1 * var(--r))) scale(1); }
    34% { opacity: 0; transform: rotate(var(--a)) translateY(calc(-1.08 * var(--r))) scale(0.6); }
    100% { opacity: 0; transform: rotate(var(--a)) translateY(calc(-1.08 * var(--r))) scale(0.6); }
  }
  @keyframes nyeDroop { 0% { transform: translateY(0); } 34%, 100% { transform: translateY(calc(26px * var(--k))); } }
  @keyframes nyeFlashGlow { 0% { opacity: 0; transform: scale(0.4); } 3% { opacity: 0.45; } 18% { opacity: 0; transform: scale(2.2); } 100% { opacity: 0; } }
  /* A gold bead string with mirror balls, stars and the new year in foil numbers */
  .nye-garland { position: relative; height: 58px; }
  .nye-garland svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .nye-garland path { fill: none; stroke: #f6c96a; stroke-width: 4.5px; stroke-linecap: round; stroke-dasharray: 0 8px; vector-effect: non-scaling-stroke; filter: drop-shadow(0 0 3px rgba(246,201,106,0.6)); }
  .nye-garland .orn { position: absolute; top: var(--y); width: 0; height: 0; }
  .nye-garland .orn span { position: absolute; left: 0; top: 0; display: block; transform-origin: 0 0; animation: nyeSway var(--sw) ease-in-out infinite alternate; animation-delay: var(--d); }
  .nye-garland .orn span::before { content: ''; position: absolute; left: -0.5px; top: 0; width: 1px; height: var(--len); background: rgba(255,236,190,0.65); }
  .nye-garland .orn svg { position: absolute; left: 0; top: var(--len); transform: translate(-50%, -1px); display: block; width: 20px; height: 20px; overflow: visible; filter: drop-shadow(0 0 4px rgba(255,205,120,0.75)); }
  .nye-garland .orn.ball svg { width: 17px; height: 17px; filter: drop-shadow(0 0 5px rgba(220,215,255,0.65)); }
  .nye-garland .orn .glint { animation: nyeTwinkle 1.6s ease-in-out infinite alternate; animation-delay: var(--d); }
  /* Foil numbers: shiny gold, puffed like balloons */
  .nye-garland .orn b { position: absolute; left: 0; top: var(--len); transform: translate(-50%, -2px); font-size: 34px; font-weight: 900; line-height: 1; font-style: normal;
    background: linear-gradient(160deg, #fff6d0 0%, #ffd77a 30%, #c98a2c 55%, #ffe7a6 78%, #b8781f 100%); -webkit-background-clip: text; background-clip: text; color: transparent;
    -webkit-text-stroke: 1px rgba(255,240,200,0.5); filter: drop-shadow(0 2px 3px rgba(0,0,0,0.45)) drop-shadow(0 0 6px rgba(255,200,110,0.45)); }
  @keyframes nyeSway { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }
  /* Fireworks sent up by pulling the string go off once */
  #decor-back .fw.once, #decor-back .fw.once i, #decor-back .fw.once b { animation-iteration-count: 1; }
  #decor-top { left: -40px; right: -40px; }
  /* Phones keep the stars and city still and leave out the floating lights */
  html.phone #decor-back .bokeh, html.phone #decor-back .glit { display: none; }
  html.phone .nye-garland .orn span { animation: none; }
  /* The countdown to midnight while an empty spot is held */
  .nye-count { position: fixed; z-index: 95; transform: translate(-50%, -130%); pointer-events: none; font-size: 64px; font-weight: 900; color: #f6c96a; text-shadow: 0 0 24px rgba(246,201,106,0.8), 0 4px 12px rgba(0,0,0,0.6); }
  .nye-count b { display: inline-block; animation: nyeTick 1s ease-out; }
  @keyframes nyeTick { from { transform: scale(1.8); opacity: 0; } }
  /* The easter egg page: glasses raised, with golden stars on the strings */
  #egg { --egg-cord: rgba(246,201,106,0.42); background: radial-gradient(ellipse at 50% 105%, rgba(255,170,90,0.3), transparent 58%), radial-gradient(ellipse at 20% 0%, rgba(255,140,180,0.12), transparent 45%), linear-gradient(180deg, #0a0616 0%, #1d1232 55%, #2c1a3e 100%); }
  /* The room's city glows warm, its windows candle-lit, and clouds turn to soft plum at night */
  #egg .egg-scene .eg-horizon { background: linear-gradient(180deg, transparent 35%, rgba(255,166,92,0.16) 72%, rgba(255,120,160,0.08) 92%); }
  #egg .egg-scene .eg-win { fill: #ffcf7f; }
  #egg .egg-cloud b { background: radial-gradient(circle at 50% 35%, #5a4178, #3a2750 70%, #2b1c3e); opacity: 0.8; }
  /* A gold bead garland along the top of the room */
  #egg::before { content: ''; position: absolute; left: 0; right: 0; top: 6px; height: 14px; z-index: 2; pointer-events: none; background: radial-gradient(circle, #f6c96a 0 5px, transparent 5.6px) 0 50% / 20px 14px repeat-x; height: 16px; filter: drop-shadow(0 0 4px rgba(246,201,106,0.7)); }
  .ny-glasses > g > path:first-child { stroke: #f6c96a; stroke-opacity: 0.85; }
  .ny-glasses > g > path[stroke='#e9f2ff'] { stroke: #f6c96a; }
  .ny-glasses > g > ellipse { stroke: #f6c96a; }
  .egg-art .ny-glasses { filter: drop-shadow(0 0 18px rgba(246,201,106,0.45)); }
  .ny-clink { fill: #f6c96a; }
  /* Soft lights out of focus, like the main screen */
  #egg::after { content: ''; position: absolute; inset: 0; z-index: 0; pointer-events: none; filter: blur(8px); opacity: 0.9;
    background: radial-gradient(circle at 12% 62%, rgba(255,158,196,0.16) 0 60px, transparent 64px), radial-gradient(circle at 24% 40%, rgba(246,201,106,0.14) 0 44px, transparent 48px), radial-gradient(circle at 78% 58%, rgba(246,201,106,0.15) 0 70px, transparent 74px), radial-gradient(circle at 88% 36%, rgba(255,158,196,0.12) 0 40px, transparent 44px), radial-gradient(circle at 66% 72%, rgba(215,166,255,0.12) 0 52px, transparent 56px), radial-gradient(circle at 36% 74%, rgba(246,201,106,0.12) 0 38px, transparent 42px); }
  #egg .egg-vignette { background: radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(7,5,15,0.65)); }
  .egg-art { filter: drop-shadow(0 0 40px rgba(246,201,106,0.55)); }
  .ny-bub circle { animation: nyBub 2.6s linear infinite; }
  @keyframes nyBub { from { transform: translateY(0); opacity: 1; } to { transform: translateY(-70px); opacity: 0; } }
  .ny-clink { transform-origin: 120px 22px; animation: nyClink 1.6s ease-in-out infinite; }
  @keyframes nyClink { 50% { transform: scale(1.4) rotate(20deg); opacity: 0.6; } }
  #egg .egg-side i { color: var(--c); font-size: 26px; text-shadow: 0 0 14px var(--c); animation: nyeTwinkle 1.2s ease-in-out infinite alternate; animation-delay: var(--d); }
`,
  // Holding an empty spot through a countdown to midnight opens a page with raised glasses
  egg: {
    hint: "Press and hold an empty spot of the screen, keeping still, and count down to midnight: it takes ten seconds.",
    riddle: "Patience is golden as the old year ends. Keep perfectly still, and midnight lets you in.",
    art: '<svg viewBox="0 0 240 250" class="ny-glasses" aria-label="Two glasses"><defs><linearGradient id="nyL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset="1" stop-color="#e8a72a"/></linearGradient></defs><g transform="translate(18 0) rotate(-14 60 250)"><path d="M38 20 L82 20 C84 70 78 120 60 140 C42 120 36 70 38 20Z" fill="rgba(255,255,255,0.16)" stroke="#e9f2ff" stroke-width="3"/><path d="M41 52 L79 52 C80 84 75 118 60 134 C45 118 40 84 41 52Z" fill="url(#nyL)"/><g class="ny-bub" fill="#fff8d6"><circle cx="52" cy="120" r="2" style="animation-delay:-0s"/><circle cx="62" cy="110" r="1.6" style="animation-delay:-0.6s"/><circle cx="68" cy="124" r="1.8" style="animation-delay:-1.1s"/><circle cx="56" cy="100" r="1.4" style="animation-delay:-1.6s"/><circle cx="64" cy="128" r="2" style="animation-delay:-2.1s"/></g><path d="M60 140 L60 228" stroke="#e9f2ff" stroke-width="4"/><ellipse cx="60" cy="232" rx="28" ry="7" fill="rgba(255,255,255,0.25)" stroke="#e9f2ff" stroke-width="3"/><path d="M44 26 C44 60 46 92 52 110" stroke="#ffffff" stroke-width="3" opacity="0.45" fill="none" stroke-linecap="round"/></g><g transform="translate(102 0) rotate(14 60 250)"><path d="M38 20 L82 20 C84 70 78 120 60 140 C42 120 36 70 38 20Z" fill="rgba(255,255,255,0.16)" stroke="#e9f2ff" stroke-width="3"/><path d="M41 52 L79 52 C80 84 75 118 60 134 C45 118 40 84 41 52Z" fill="url(#nyL)"/><g class="ny-bub" fill="#fff8d6"><circle cx="52" cy="120" r="2" style="animation-delay:-0s"/><circle cx="62" cy="110" r="1.6" style="animation-delay:-0.6s"/><circle cx="68" cy="124" r="1.8" style="animation-delay:-1.1s"/><circle cx="56" cy="100" r="1.4" style="animation-delay:-1.6s"/><circle cx="64" cy="128" r="2" style="animation-delay:-2.1s"/></g><path d="M60 140 L60 228" stroke="#e9f2ff" stroke-width="4"/><ellipse cx="60" cy="232" rx="28" ry="7" fill="rgba(255,255,255,0.25)" stroke="#e9f2ff" stroke-width="3"/><path d="M44 26 C44 60 46 92 52 110" stroke="#ffffff" stroke-width="3" opacity="0.45" fill="none" stroke-linecap="round"/></g><path class="ny-clink" d="M120 6 L124 18 L136 20 L126 27 L129 39 L120 32 L111 39 L114 27 L104 20 L116 18Z" fill="#fff3c4"/></svg>',
    symbols: ["🥂", "🎆", "🍾", "🕛", "🎉", "✨"],
    drop: "🍾",
    artifact: { icon: "🕛", name: "The midnight clock" },
    actions: [
      { fx: "fireworks" },
      { fx: "confetti" },
      // Auld Lang Syne, public domain
      { fx: "tune", sound: "piano", notes: [[392, 0], [523, 0.36], [523, 0.81], [523, 0.96], [659, 1.26], [587, 1.62], [523, 2.07], [587, 2.22], [659, 2.52]] },
      { fx: "disco" },
      { fx: "rain", items: ["🥂", "🎉", "✨", "🍾"] },
    ],
    lures: ["🦉", "🐈‍⬛", "🎩", "🦋", "🐕", "🪄"],
    words: ["midnight", "toast", "cheers", "fireworks", "sparkle", "countdown", "party", "confetti", "bubbly", "wishes"],
    ground: ["#3b2858", "#221634"],
    scene: { kind: "city", orb: "moon", orbX: 330, moon: "#f3e3c0", moonR: 38, glow: "#f6b25a" },
    colors: ["#f6c96a", "#ff9ec4", "#ffe9b8", "#fff3d6", "#d7a6ff"],
    item: () => "✦",
  },
  // A firework drawn in gold and rose, so it has no square around it like the emoji
  icons: { title: (() => {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i * 22.5 * Math.PI) / 180, long = i % 2 === 0, r1 = long ? 15 : 13, r2 = long ? 44 : 32, c = ['#ffd77a', '#ff9ec4', '#fff3d6', '#f6b25a'][i % 4];
    const x1 = (Math.sin(a) * r1).toFixed(1), y1 = (-Math.cos(a) * r1).toFixed(1), x2 = (Math.sin(a) * r2).toFixed(1), y2 = (-Math.cos(a) * r2).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${long ? 4 : 3}" stroke-linecap="round"/><circle cx="${(Math.sin(a) * (r2 + 5)).toFixed(1)}" cy="${(-Math.cos(a) * (r2 + 5)).toFixed(1)}" r="${long ? 3 : 2.2}" fill="${c}"/>`;
  }).join('');
  const twinkles = [[-30, -38, 2.4, 0], [36, -26, 2, -0.5], [-40, 22, 2, -0.9], [28, 38, 2.4, -0.3]].map(([x, y, r, d]) => `<circle class="tw" cx="${x}" cy="${y}" r="${r}" fill="#fff8e6" style="animation-delay:${d}s"/>`).join('');
  return `<svg class="nye-fw" viewBox="-52 -52 104 104" aria-hidden="true"><g class="rays">${rays}</g><circle r="9" fill="#fff6dc"/><circle r="5" fill="#ffd77a"/>${twinkles}</svg>`;
})(), winner: "🥂", tie: "🎉" },
  confetti: ["#f6c96a", "#fff3d6", "#ffb3cf", "#ffffff", "#e9a2ff", "#ffd77a"],
  sounds: {
    powerup({ tone, bell }) {
      // Cork pop, fizz, then a rising bell arpeggio
      tone(720, 0, 0.05, 'square', 0.12);
      tone(340, 0.03, 0.09, 'sine', 0.16);
      for (let k = 0; k < 12; k++) tone(2600 + ((k * 37) % 5) * 260, 0.1 + k * 0.03, 0.05, 'triangle', 0.04);
      [880, 1109, 1319, 1760].forEach((f, i) => bell(f, 0.45 + i * 0.1, i === 3 ? 1.4 : 0.5));
    },
    fanfare({ bell }) {
      // Opening of "Auld Lang Syne" (traditional)
      const D = 587, G = 784, A = 880, B = 988, D2 = 1175, E2 = 1319;
      const notes = [[D, 1], [G, 1.5], [G, 0.5], [G, 1], [B, 1], [A, 1.5], [G, 0.5], [A, 1], [B, 0.5], [A, 0.5],
                     [G, 1.5], [G, 0.5], [B, 1], [D2, 1], [E2, 3]];
      const beat = 0.32;
      let t = 0;
      notes.forEach(([f, len]) => { bell(f, t, Math.max(0.5, len * beat * 2)); t += len * beat; });
    },
  },
  decorate({ back, top, egg }) {
    const k = () => parseFloat(getComputedStyle(back).getPropertyValue('--k')) || 1;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const stars = Array.from({ length: 80 }, () =>
      `<i class="star" style="left:${rnd(0, 100)}%;top:${rnd(0, 70)}%;animation-duration:${rnd(2, 5).toFixed(1)}s;animation-delay:${(-rnd(0, 4)).toFixed(1)}s;opacity:${rnd(0.3, 1).toFixed(2)}"></i>`).join('');
    const warm = ['rgba(255,190,110,0.9)', 'rgba(255,140,170,0.8)', 'rgba(255,224,160,0.9)', 'rgba(210,160,255,0.7)'];
    const bokeh = Array.from({ length: 16 }, (_, i) => {
      const size = rnd(60, 200);
      return `<i class="bokeh" style="left:${rnd(-5, 95).toFixed(1)}%;top:${rnd(35, 95).toFixed(1)}%;width:calc(${size.toFixed(0)}px * var(--k));height:calc(${size.toFixed(0)}px * var(--k));--c:${warm[i % warm.length]};--dx:calc(${rnd(-60, 60).toFixed(0)}px * var(--k));--dy:calc(${rnd(-50, 20).toFixed(0)}px * var(--k));--dur:${rnd(14, 26).toFixed(1)}s;--dl:${(-rnd(0, 20)).toFixed(1)}s"></i>`;
    }).join('');
    const glitter = Array.from({ length: 22 }, () =>
      `<i class="glit" style="left:${rnd(0, 100).toFixed(1)}%;opacity:${rnd(0.25, 0.6).toFixed(2)};--drift:calc(${rnd(-80, 80).toFixed(0)}px * var(--k));animation-duration:${rnd(14, 24).toFixed(1)}s;animation-delay:${(-rnd(0, 24)).toFixed(1)}s"></i>`).join('');
    // Four bursts in turn, each in its own spot and colour, high above the city
    const colors = ['#ffcf73', '#ff9ec4', '#ffe9b8', '#d7a6ff'];
    const bursts = colors.map((c, i) => {
      const dur = 8 + i * 0.7, r = rnd(90, 150);
      const sparks = Array.from({ length: 28 }, (_, j) => `<i style="--a:${(j * 360 / 28).toFixed(1)}deg"></i>`).join('');
      return `<div class="fw" style="left:${(8 + i * 24 + rnd(0, 12)).toFixed(1)}%;top:${rnd(10, 38).toFixed(1)}%;--c:${c};--r:calc(${r.toFixed(0)}px * var(--k));--dur:${dur}s;--dl:${-(i * 2.1)}s"><b></b>${sparks}</div>`;
    }).join('');
    // The skyline, as wide as the window so its windows stay square
    const city = () => {
      const w = Math.ceil(innerWidth / k()), h = 140, rows = [];
      const layer = (cls, minH, maxH, lit) => {
        let x = -10;
        while (x < w + 10) {
          const bw = rnd(36, 90), bh = rnd(minH, maxH);
          rows.push(`<rect class="${cls}" x="${x.toFixed(0)}" y="${(h - bh).toFixed(0)}" width="${bw.toFixed(0)}" height="${bh.toFixed(0)}"/>`);
          if (Math.random() < 0.18) rows.push(`<rect class="${cls}" x="${(x + bw / 2 - 2).toFixed(0)}" y="${(h - bh - 16).toFixed(0)}" width="3" height="16"/>`);
          if (lit) for (let wy = h - bh + 8; wy < h - 8; wy += 11) for (let wx = x + 6; wx < x + bw - 8; wx += 10) {
            if (Math.random() < 0.22) rows.push(`<rect class="w${Math.random() < 0.15 ? ' tw' : ''}" x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="4" height="5" opacity="${rnd(0.25, 0.7).toFixed(2)}" style="animation-delay:${(-rnd(0, 3)).toFixed(1)}s"/>`);
          }
          x += bw + rnd(-4, 6);
        }
      };
      layer('b2', 50, 110, false);
      layer('b', 25, 85, true);
      return `<div class="city" style="height:calc(${h}px * var(--k))"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice">${rows.join('')}</svg></div>`;
    };
    back.innerHTML = `<div class="glow"></div>${bokeh}${stars}${bursts}${glitter}${city()}`;

    // A gold bead string across the top with mirror balls, stars and the new year in foil numbers; it can be grabbed and stretched (themes/lib/rope.js)
    const W = 1000, H = 58, hook = 4, ctrl = 44;
    const STAR = '<svg viewBox="-10 -10 20 20"><path d="M0-9 2.6-2.8 9.4-2.8 4-1.1 5.8 6.9 0 2.6-5.8 6.9-4-1.1-9.4-2.8-2.6-2.8Z" fill="#f6c96a"/><circle class="glint" cx="-2" cy="-3" r="1.4" fill="#fff8e6"/></svg>';
    const BALL = '<svg viewBox="-10 -10 20 20"><circle r="9" fill="#cfc8e6"/><path d="M-9 0H9M0-9V9M-6.4-6.4 6.4 6.4M-6.4 6.4 6.4-6.4" stroke="#8a80ad" stroke-width="0.8"/><circle r="9" fill="none" stroke="#efeaff" stroke-width="0.8"/><circle class="glint" cx="-3" cy="-3.5" r="2" fill="#fff"/></svg>';
    const now = new Date(), year = String(now.getFullYear() + (now.getMonth() === 11 ? 1 : 0));
    // Pulling the string right down sends up fireworks
    const launch = () => {
      [0, 350, 700].forEach((wait, i) => setTimeout(() => {
        if (!back.isConnected) return;
        const c = colors[(i + Math.floor(Math.random() * 4)) % colors.length], r = rnd(130, 200);
        const el = document.createElement('div');
        el.className = 'fw once';
        el.style.cssText = `left:${rnd(15, 85).toFixed(1)}%;top:${rnd(12, 40).toFixed(1)}%;--c:${c};--r:calc(${r.toFixed(0)}px * var(--k));--dur:2.6s;--dl:0s`;
        el.innerHTML = `<b></b>${Array.from({ length: 32 }, (_, j) => `<i style="--a:${(j * 360 / 32).toFixed(1)}deg"></i>`).join('')}`;
        back.appendChild(el);
        setTimeout(() => el.remove(), 2700);
      }, wait));
    };
    const rope = () => {
      const strip = top.querySelector('.nye-garland');
      if (strip && window.QUIZ_ROPE) window.QUIZ_ROPE(strip, { hook, ctrl, W, H, onPull: launch });
      else if (strip && !document.querySelector('script[data-rope]')) {
        const sc = document.createElement('script');
        sc.src = 'themes/lib/rope.js'; sc.dataset.rope = '1'; sc.onload = rope;
        document.head.appendChild(sc);
      }
    };
    const garland = (n) => {
      const cableY = (t) => (1 - t) * (1 - t) * hook + 2 * t * (1 - t) * ctrl + t * t * hook;
      const mid = Math.floor((n - year.length) / 2);
      const items = Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n, digit = i >= mid && i < mid + year.length ? year[i - mid] : '';
        const kind = digit ? 'num' : i % 2 ? 'ball' : 'star', len = digit ? 6 : kind === 'ball' ? 10 + (i % 3) * 5 : 4 + (i % 4) * 4;
        const body = digit ? `<b>${digit}</b>` : kind === 'ball' ? BALL : STAR;
        return `<i class="orn ${kind}" style="left:${(t * 100).toFixed(2)}%;--y:calc(${cableY(t).toFixed(1)}px * var(--k));--len:calc(${len}px * var(--k));--sw:${(2.6 + (i % 5) * 0.3).toFixed(1)}s;--d:${(-(i % 6) * 0.45).toFixed(2)}s"><span>${body}</span></i>`;
      }).join('');
      return `<div class="nye-garland"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="M0,${hook} Q${W / 2},${ctrl} ${W},${hook}"/></svg>${items}</div>`;
    };
    let drawn = 0;
    const draw = () => {
      const w = top.clientWidth;
      if (!w) { requestAnimationFrame(draw); return; }
      const n = Math.max(9, Math.round(w / (66 * k())));
      if (n === drawn) return;
      drawn = n;
      top.innerHTML = garland(n);
      rope();
    };
    draw();
    let wide = innerWidth;
    const resize = () => { draw(); if (Math.abs(innerWidth - wide) > 40) { wide = innerWidth; const c = back.querySelector('.city'); if (c) c.outerHTML = city(); } };

    // Holding the mouse or a finger still on an empty spot counts down from 10 to midnight and opens the easter egg
    if (!egg) return { resize };
    let hold = null;
    const stop = () => { if (!hold) return; clearInterval(hold.iv); hold.el.remove(); hold = null; };
    egg.on('pointerdown', (e) => {
      if (e.button > 0 || !egg.free(e) || hold) return;
      const el = document.createElement('div');
      el.className = 'nye-count'; el.style.left = `${e.clientX}px`; el.style.top = `${e.clientY}px`;
      hold = { x: e.clientX, y: e.clientY, n: 10, el, iv: null };
      // The count only shows after the first second, so a normal click shows nothing
      hold.iv = setInterval(() => {
        if (!hold) return;
        hold.n -= 1;
        if (hold.n <= 0) { stop(); egg.open(); return; }
        if (!hold.el.isConnected) document.body.appendChild(hold.el);
        hold.el.innerHTML = `<b>${hold.n}</b>`;
      }, 1000);
    });
    egg.on('pointermove', (e) => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 16) stop(); });
    egg.on('pointerup', stop);
    egg.on('pointercancel', stop);
    egg.on('contextmenu', (e) => { if (hold) e.preventDefault(); });
    return { resize };
  },
};
