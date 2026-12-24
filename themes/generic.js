(window.QUIZ_THEMES = window.QUIZ_THEMES || {})["generic"] = {
  name: "Generic",
  css: `
  /* Palette: Catppuccin Mocha */
  :root {
    --bg1: #11111b; --bg2: #1e1e2e;
    --cell1: #45475a; --cell2: #313244;
    --pine1: #45475a; --pine2: #313244;
    --gold: #f9e2af; --gold-deep: #e5c890;
    --ink: #cdd6f4; --muted: #a6adc8;
    --ok: #a6e3a1; --bad: #f38ba8; --pu: #89dceb;
    --panel: #1e1e2e; --panel-2: #181825; --veil: rgba(17,17,27,0.88); --veil-strong: rgba(17,17,27,0.94);
  }
  /* One accent colour per column */
  .board > .cat:nth-child(6n+1), .board > .cell:nth-child(6n+1) { --accent: #89b4fa; --accent-soft: rgba(137,180,250,0.18); }
  .board > .cat:nth-child(6n+2), .board > .cell:nth-child(6n+2) { --accent: #cba6f7; --accent-soft: rgba(203,166,247,0.18); }
  .board > .cat:nth-child(6n+3), .board > .cell:nth-child(6n+3) { --accent: #fab387; --accent-soft: rgba(250,179,135,0.18); }
  .board > .cat:nth-child(6n+4), .board > .cell:nth-child(6n+4) { --accent: #a6e3a1; --accent-soft: rgba(166,227,161,0.18); }
  .board > .cat:nth-child(6n+5), .board > .cell:nth-child(6n+5) { --accent: #89dceb; --accent-soft: rgba(137,220,235,0.18); }
  .board > .cat:nth-child(6n+6), .board > .cell:nth-child(6n+6) { --accent: #f5c2e7; --accent-soft: rgba(245,194,231,0.18); }
  /* Category headers tinted with their column colour */
  .cat {
    background: linear-gradient(180deg, var(--accent-soft, rgba(255,255,255,0.08)), rgba(49,50,68,0.55));
    border-top-color: var(--accent, #b4befe); color: #cdd6f4;
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.05), 0 6px 16px rgba(0,0,0,0.35);
  }
  /* Soft slate squares with a coloured base line */
  .cell {
    background: linear-gradient(180deg, #34364a 0%, #282a3b 100%);
    color: var(--accent, var(--gold));
    text-shadow: 0 2px 12px rgba(0,0,0,0.4);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.07), inset 0 -4px 0 var(--accent, #b4befe), 0 6px 16px rgba(0,0,0,0.35);
  }
  .cell.done { box-shadow: none; }
  #overlay { background: radial-gradient(ellipse at center, #313244, #11111b 75%); }
  @keyframes flash { from { background: #5c2434; } to { background: #11111b; } }
  /* Two soft colour glows behind everything */
  #decor-back .glow { position: absolute; border-radius: 50%; filter: blur(110px); opacity: 0.2; }
`,
  icons: { title: "", powerup: "⚡", winner: "🏆", tie: "🤝" },
  confetti: ["#89b4fa", "#cba6f7", "#fab387", "#a6e3a1", "#89dceb", "#f5c2e7", "#f9e2af"],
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
  decorate({ back }) {
    // Two soft colour glows
    back.innerHTML = '<i class="glow" style="left:-12vw;top:-18vh;width:52vw;height:52vw;background:#cba6f7"></i>'
      + '<i class="glow" style="right:-14vw;bottom:-24vh;width:58vw;height:58vw;background:#89b4fa"></i>';
  },
};
