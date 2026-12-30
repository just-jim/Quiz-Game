(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["new-years-eve"] = {
  name: "New Year's Eve",
  css: `
  /* Palette: midnight blue with champagne gold */
  :root {
    --bg1: #04050d; --bg2: #151b3d;
    --cell1: #26306a; --cell2: #141a40;
    --pine1: #26306a; --pine2: #141a40;
    --gold: #f5c451; --gold-deep: #c8962a;
    --ink: #fbf7ee; --muted: #aab1d4;
    --ok: #5fe0a0; --bad: #ff6b81; --pu: #a8e8ff;
    --panel: #0e1330; --panel-2: #0b1029; --veil: rgba(4,5,13,0.88); --veil-strong: rgba(4,5,13,0.94);
  }
  /* Category headers with a gold rim */
  .cat { background: linear-gradient(180deg, #0b0f26, #182055); border-top-color: #f5c451; }
  /* Midnight squares with a gold hairline and a soft gleam on top */
  .cell {
    background:
      radial-gradient(ellipse at 50% 0%, rgba(245,196,81,0.18) 0%, transparent 55%),
      linear-gradient(180deg, #1d2654 0%, #10163a 100%);
    box-shadow: inset 0 0 0 1px rgba(245,196,81,0.35), inset 0 -4px 0 rgba(0,0,0,0.35), 0 4px 14px rgba(0,0,0,0.45);
  }
  .cell.done { box-shadow: none; }
  #overlay { background: radial-gradient(ellipse at center, #1b2358, #04050d 75%); }
  @keyframes flash { from { background: #4d1030; } to { background: #04050d; } }
  /* Twinkling stars */
  #decor-back .star { position: absolute; width: 2px; height: 2px; border-radius: 50%; background: #fff; animation: nyeTwinkle ease-in-out infinite alternate; }
  @keyframes nyeTwinkle { from { opacity: 0.15; } to { opacity: 0.9; } }
  /* Fireworks: each burst flies out, fades, then waits for its next turn */
  #decor-back .fw { position: absolute; width: 0; height: 0; }
  #decor-back .fw i {
    position: absolute; left: 0; top: 0; width: 7px; height: 7px; margin: -3.5px; border-radius: 50%;
    background: var(--c); box-shadow: 0 0 10px 3px var(--c); opacity: 0;
    animation: nyeBurst var(--dur) ease-out infinite; animation-delay: var(--dl);
  }
  @keyframes nyeBurst {
    0% { opacity: 0; transform: rotate(var(--a)) translateY(0) scale(0.4); }
    3% { opacity: 1; }
    28% { opacity: 0; transform: rotate(var(--a)) translateY(calc(-1 * var(--r))) scale(1); }
    100% { opacity: 0; transform: rotate(var(--a)) translateY(calc(-1 * var(--r))) scale(1); }
  }
  /* The countdown to midnight while an empty spot is held */
  .nye-count { position: fixed; z-index: 95; transform: translate(-50%, -130%); pointer-events: none; font-size: 64px; font-weight: 900; color: #f5c451; text-shadow: 0 0 24px rgba(245,196,81,0.8), 0 4px 12px rgba(0,0,0,0.6); }
  .nye-count b { display: inline-block; animation: nyeTick 1s ease-out; }
  @keyframes nyeTick { from { transform: scale(1.8); opacity: 0; } }
  /* The easter egg page: glasses raised, with golden stars on the strings */
  #egg { --egg-cord: rgba(245,196,81,0.45); background: radial-gradient(ellipse at 50% 55%, #1b2358, #04050d 75%); }
  .egg-art { filter: drop-shadow(0 0 50px rgba(245,196,81,0.6)); }
  #egg .egg-side i { color: var(--c); font-size: 26px; text-shadow: 0 0 14px var(--c); animation: nyeTwinkle 1.2s ease-in-out infinite alternate; animation-delay: var(--d); }
`,
  // Holding an empty spot through a countdown to midnight opens a page with raised glasses
  egg: {
    hint: "Press and hold an empty spot of the screen, keeping still, and count down to midnight: it takes ten seconds.",
    art: "🥂",
    colors: ["#f5c451", "#ff9ec4", "#a8e8ff", "#fff3c4", "#b9a6ff"],
    item: () => "✦",
  },
  icons: { title: "🎆", winner: "🥂", tie: "🎉" },
  confetti: ["#f5c451", "#fff3c4", "#d9dde8", "#ffffff", "#a8e8ff", "#ff9ec4"],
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
  decorate({ back, egg }) {
    const stars = Array.from({ length: 70 }, () =>
      `<i class="star" style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-duration:${2 + Math.random() * 3}s;animation-delay:${-Math.random() * 4}s"></i>`).join('');
    // Five bursts in turn, each in its own spot and colour
    const colors = ['#f5c451', '#ff9ec4', '#a8e8ff', '#fff3c4', '#b9a6ff'];
    const bursts = colors.map((c, k) => {
      const dur = 7 + k * 0.6, r = 110 + Math.random() * 80;
      const sparks = Array.from({ length: 24 }, (_, i) => `<i style="--a:${i * 15}deg"></i>`).join('');
      return `<div class="fw" style="left:${6 + Math.random() * 88}%;top:${8 + Math.random() * 55}%;--c:${c};--r:calc(${r.toFixed(0)}px * var(--k));--dur:${dur}s;--dl:${-(k * 1.5)}s">${sparks}</div>`;
    }).join('');
    back.innerHTML = stars + bursts;

    // Holding the mouse or a finger still on an empty spot counts down from 10 to midnight and opens the easter egg
    if (!egg) return;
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
  },
};
