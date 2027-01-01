// A landscape for a theme's back layer: hills fading into the sky with scenery on them, drawn once as SVG and redrawn on resize.
// window.QUIZ_LANDSCAPE(box, o) adds it to box and returns { redraw }.
// o: { kind: 'pines' | 'meadow' | 'synth' | 'ridges' | 'route', sky, ground: [back, front], glow, orb: 'moon' | 'sun' | 'retro' | '', orbX (0-1),
//      height (px), bottom (CSS length, where it stands), snow, grid (synth's own grid), houseX (0-1), seed }
(() => {
  const CSS = `
    .qz-land { position: absolute; left: 0; right: 0; bottom: 0; pointer-events: none; }
    .qz-land svg { display: block; width: 100%; height: 100%; }
    .qz-land .sm { transform-box: fill-box; transform-origin: center; animation: qzSmoke 7s linear infinite; opacity: 0; }
    @keyframes qzSmoke { 0% { transform: translate(0, 0) scale(0.5); opacity: 0; } 15% { opacity: 0.35; } 100% { transform: translate(30px, -90px) scale(2.6); opacity: 0; } }
    .qz-land .tw { animation: qzTw 5s ease-in-out infinite alternate; }
    @keyframes qzTw { 0%, 40% { opacity: 1; } 60%, 100% { opacity: 0.25; } }
    .qz-land .ff { animation: qzFf 4s ease-in-out infinite alternate; }
    @keyframes qzFf { from { opacity: 0.1; transform: translate(0, 0); } to { opacity: 0.95; transform: translate(14px, -10px); } }
    .qz-land .sway { transform-box: fill-box; transform-origin: 50% 100%; animation: qzSway 3.5s ease-in-out infinite alternate; }
    @keyframes qzSway { from { transform: skewX(-6deg); } to { transform: skewX(6deg); } }
    .qz-land .glowline { animation: qzGlow 3s ease-in-out infinite alternate; }
    @keyframes qzGlow { from { opacity: 0.55; } to { opacity: 1; } }
    html.phone .qz-land .sm, html.phone .qz-land .ff, html.phone .qz-land .sway, html.phone .qz-land .tw { animation: none; }
    html.phone:not([data-phase="setup"]) .qz-land { display: none; }
  `;
  const rgb = (c) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = '#000'; x.fillStyle = c; const v = x.fillStyle; return v[0] === '#' ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)) : (v.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); };
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
  const rgba = (c, a) => `rgba(${rgb(c).join(',')},${a})`;
  const seeded = (n) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };

  function draw(o, Wpx) {
    const R = seeded(o.seed || 7), rr = (a, b) => a + R() * (b - a);
    const W = Math.max(600, Math.round(Wpx)), H = o.height || 230, kind = o.kind || 'ridges';
    const [back, front] = o.ground || ['#2f6b45', '#163a27'], sky = o.sky || '#0b1020', glow = o.glow || '#ffd98a';
    const ridge = (base, amp) => { const ph = [R() * 6.28, R() * 6.28, R() * 6.28], f = [1 + R() * 1.5, 3 + R() * 2, 7 + R() * 5]; return (x) => base - amp * (0.6 * Math.sin((x / 1920) * 6.28 * f[0] + ph[0]) + 0.3 * Math.sin((x / 1920) * 6.28 * f[1] + ph[1]) + 0.1 * Math.sin((x / 1920) * 6.28 * f[2] + ph[2])); };
    const peaks = (base, amp) => { const pts = []; for (let x = -200; x <= W + 260; x += rr(90, 200)) pts.push([x, base - rr(0.2, 1) * amp]); return (x) => { const i = Math.max(1, pts.findIndex((p) => p[0] > x)), a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * ((x - a[0]) / (b[0] - a[0])); }; };
    const path = (y, step = 12) => { let d = `M-40,${H} `; for (let x = -40; x <= W + 40; x += step) d += `L${x},${y(x).toFixed(1)} `; return `${d}L${W + 40},${H} Z`; };
    const synth = kind === 'synth';
    const L = [
      { y: synth ? peaks(H * 0.62, H * 0.2) : ridge(H * 0.38, H * 0.13), t: 0.62, k: 0.4 },
      { y: synth ? peaks(H * 0.72, H * 0.14) : ridge(H * 0.53, H * 0.1), t: 0.36, k: 0.6 },
      { y: ridge(H * 0.72, kind === 'route' ? H * 0.06 : H * 0.07), t: 0.14, k: 0.8 },
      { y: synth ? () => H * 0.86 : ridge(H * 0.88, H * 0.035), t: 0, k: 1 },
    ];
    const fillOf = (ly, i) => (i === 3 ? front : mix(back, sky, ly.t));
    const pine = (x, y, h, snow) => {
      const w = h * 0.55; let s = `<path d="M${x},${(y - h).toFixed(1)} L${(x + w * 0.38).toFixed(1)},${(y - h * 0.6).toFixed(1)} L${(x + w * 0.2).toFixed(1)},${(y - h * 0.6).toFixed(1)} L${(x + w * 0.5).toFixed(1)},${(y - h * 0.28).toFixed(1)} L${(x + w * 0.28).toFixed(1)},${(y - h * 0.28).toFixed(1)} L${(x + w * 0.6).toFixed(1)},${(y - h * 0.02).toFixed(1)} L${(x - w * 0.6).toFixed(1)},${(y - h * 0.02).toFixed(1)} L${(x - w * 0.28).toFixed(1)},${(y - h * 0.28).toFixed(1)} L${(x - w * 0.5).toFixed(1)},${(y - h * 0.28).toFixed(1)} L${(x - w * 0.2).toFixed(1)},${(y - h * 0.6).toFixed(1)} L${(x - w * 0.38).toFixed(1)},${(y - h * 0.6).toFixed(1)} Z"/><rect x="${(x - h * 0.03).toFixed(1)}" y="${(y - h * 0.04).toFixed(1)}" width="${(h * 0.06).toFixed(1)}" height="${(h * 0.08).toFixed(1)}"/>`;
      if (snow) s += `<path fill="#f4f8ff" opacity="0.5" d="M${x},${(y - h).toFixed(1)} L${(x + w * 0.2).toFixed(1)},${(y - h * 0.79).toFixed(1)} L${(x + w * 0.05).toFixed(1)},${(y - h * 0.74).toFixed(1)} L${(x - w * 0.08).toFixed(1)},${(y - h * 0.79).toFixed(1)} L${(x - w * 0.2).toFixed(1)},${(y - h * 0.79).toFixed(1)} Z"/>`;
      return s;
    };
    const tree = (x, y, h) => `<rect x="${(x - h * 0.04).toFixed(1)}" y="${(y - h * 0.5).toFixed(1)}" width="${(h * 0.08).toFixed(1)}" height="${(h * 0.52).toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${(y - h * 0.7).toFixed(1)}" r="${(h * 0.3).toFixed(1)}"/><circle cx="${(x - h * 0.2).toFixed(1)}" cy="${(y - h * 0.52).toFixed(1)}" r="${(h * 0.21).toFixed(1)}"/><circle cx="${(x + h * 0.2).toFixed(1)}" cy="${(y - h * 0.55).toFixed(1)}" r="${(h * 0.2).toFixed(1)}"/>`;
    const palm = (x, y, h) => { const lean = rr(-0.2, 0.2) * h, tx = x + lean, ty = y - h, F = [[-0.55, 0.14], [-0.42, -0.14], [-0.12, -0.24], [0.18, -0.22], [0.46, -0.1], [0.56, 0.18]]; return `<path d="M${x},${y} Q${(x + lean * 0.2).toFixed(1)},${(y - h * 0.5).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}" fill="none" stroke="currentColor" stroke-width="${(h * 0.045).toFixed(1)}" stroke-linecap="round"/>${F.map(([a, b]) => { const ex = tx + a * h, ey = ty + b * h, mx = (tx + ex) / 2, my = (ty + ey) / 2 - h * 0.12; return `<path d="M${tx.toFixed(1)},${ty.toFixed(1)} Q${mx.toFixed(1)},${(my - h * 0.05).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} Q${mx.toFixed(1)},${(my + h * 0.05).toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} Z"/>`; }).join('')}`; };
    const across = (gap, fn) => { let s = ''; for (let x = -20 + rr(0, gap[0]); x < W + 20; x += rr(gap[0], gap[1])) s += fn(x); return s; };
    const warm = `url(#qz-warm-${o.seed || 7})`;
    const cabin = (x, y, s, snow) => `<g><rect x="${x - s / 2}" y="${y - s * 0.6}" width="${s}" height="${s * 0.64}"/><path d="M${x - s * 0.66},${y - s * 0.56} L${x},${y - s * 1.05} L${x + s * 0.66},${y - s * 0.56} Z"/><rect x="${x + s * 0.2}" y="${y - s * 1.0}" width="${s * 0.13}" height="${s * 0.3}"/>${snow ? `<path fill="#f4f8ff" opacity="0.9" d="M${x - s * 0.7},${y - s * 0.55} L${x},${y - s * 1.08} L${x + s * 0.7},${y - s * 0.55} L${x + s * 0.6},${y - s * 0.5} L${x},${y - s * 0.96} L${x - s * 0.6},${y - s * 0.5} Z"/>` : ''}</g>`;
    const cabinLight = (x, y, s) => `<circle cx="${x - s * 0.16}" cy="${y - s * 0.32}" r="${s * 0.75}" fill="${warm}"/><rect class="tw" x="${x - s * 0.32}" y="${y - s * 0.42}" width="${s * 0.2}" height="${s * 0.18}" fill="#ffd27a"/><rect x="${x + s * 0.06}" y="${y - s * 0.42}" width="${s * 0.18}" height="${s * 0.18}" fill="#ffc861"/>${[0, 2.3, 4.6].map((d) => `<circle class="sm" cx="${x + s * 0.265}" cy="${y - s * 1.02}" r="${s * 0.09}" fill="rgba(255,255,255,0.5)" style="animation-delay:-${d}s"/>`).join('')}`;
    const gazebo = (x, y, s) => `<path d="M${x - s * 0.55},${y} L${x - s * 0.55},${y - s * 0.55} L${x},${y - s * 0.95} L${x + s * 0.55},${y - s * 0.55} L${x + s * 0.55},${y} L${x + s * 0.45},${y} L${x + s * 0.45},${y - s * 0.5} L${x - s * 0.45},${y - s * 0.5} L${x - s * 0.45},${y} Z"/>`;
    const lanterns = (x0, x1, y, sag) => { let d = ''; const n = Math.max(4, Math.round((x1 - x0) / 26)); let s = `<path d="M${x0},${y} Q${(x0 + x1) / 2},${y + sag * 2} ${x1},${y}" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="1"/>`; for (let i = 1; i < n; i++) { const t = i / n, px = x0 + (x1 - x0) * t, py = (1 - t) * (1 - t) * y + 2 * t * (1 - t) * (y + sag * 2) + t * t * y; d += `<circle class="tw" cx="${px.toFixed(1)}" cy="${(py + 3).toFixed(1)}" r="2.6" fill="${['#ffd166', '#ff9a76', '#fff0b8'][i % 3]}" style="animation-delay:-${(i * 0.7).toFixed(1)}s"/>`; } return s + `<g>${d}</g>`; };
    const shapes = [], extra = [];
    L.forEach((ly, i) => {
      const at = (x) => ly.y(x) + 2, k = ly.k; let s = '', e = '';
      if (kind === 'pines') {
        s += across(i === 3 ? [200, 460] : [34 * k + 16, 90 * k + 30], (x) => pine(x, at(x), rr(30, 70) * k * (i === 3 ? 1.35 : 1), o.snow));
        if (i === 2) { const x = W * (o.houseX || 0.9); s += cabin(x, at(x), 58, o.snow); e += cabinLight(x, at(x), 58); }
        if (i === 1 && W > 1100) { const x = W * 0.08; s += cabin(x, at(x), 32, o.snow); e += cabinLight(x, at(x), 32); }
      }
      if (kind === 'meadow') {
        if (i > 0) s += across(i === 3 ? [260, 520] : [90, 240], (x) => tree(x, at(x), rr(34, 70) * k * (i === 3 ? 1.4 : 1)));
        if (i === 2) { const x = W * (o.houseX || 0.9), s2 = 56; s += gazebo(x, at(x), s2); e += `<circle cx="${x}" cy="${at(x) - s2 * 0.3}" r="${s2}" fill="${warm}"/>${lanterns(x - s2 * 0.55, x + s2 * 0.55, at(x) - s2 * 0.52, 5)}`; }
        if (i === 3) { e += lanterns(-10, W * 0.32, H * 0.6, 14) + lanterns(W * 0.62, W + 10, H * 0.62, 12); e += Array.from({ length: 16 }, () => `<circle class="ff" cx="${rr(0, W).toFixed(0)}" cy="${rr(H * 0.55, H * 0.92).toFixed(0)}" r="1.8" fill="#fff3a6" style="animation-delay:-${rr(0, 4).toFixed(1)}s;animation-duration:${rr(3, 6).toFixed(1)}s"/>`).join(''); }
      }
      if (kind === 'route') {
        if (i > 0 && i < 3) s += across([70, 200], (x) => tree(x, at(x), rr(30, 64) * k));
        if (i === 3) { let d = ''; for (let x = -20; x < W + 20; x += rr(5, 11)) { const y = at(x) - 1, h = rr(8, 20); d += `<path class="sway" d="M${x.toFixed(1)},${y.toFixed(1)} q${rr(-3, 3).toFixed(1)},${(-h / 2).toFixed(1)} ${rr(-5, 5).toFixed(1)},${(-h).toFixed(1)}" style="animation-delay:-${rr(0, 3.5).toFixed(1)}s"/>`; } s += `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${d}</g>`; }
      }
      if (kind === 'synth') {
        if (i < 2) s += `<path d="${path(ly.y, 24)}" fill="none" stroke="${rgba(glow, 0.45 - i * 0.1)}" stroke-width="1.2"/>`;
        if (i === 2) s += across([160, 360], (x) => (x > W * 0.3 && x < W * 0.7 ? '' : palm(x, at(x), rr(70, 120))));
        if (i === 3 && o.grid !== false) { const y0 = H * 0.86; let g = ''; for (let j = -20; j <= 20; j++) g += `<line x1="${W / 2 + j * 30}" y1="${y0}" x2="${W / 2 + j * 220}" y2="${H}"/>`; for (let r = 0; r < 6; r++) { const y = y0 + (H - y0) * (r / 6) ** 1.8; g += `<line x1="-40" x2="${W + 40}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`; } e += `<g class="glowline" stroke="${rgba(glow, 0.7)}" stroke-width="1.2">${g}</g>`; }
      }
      if (kind === 'ridges' && i === 3) e += `<rect x="-40" y="${H * 0.8}" width="${W + 80}" height="${H * 0.2}" fill="url(#qz-mist-${o.seed || 7})" opacity="0.6"/>`;
      shapes.push(s); extra.push(e);
    });
    const ox = W * (o.orbX == null ? 0.82 : o.orbX), id = o.seed || 7;
    // The orb's glow stays inside the picture, so it never shows a straight edge
    const disc = (cy, r, halo, body) => `<circle cx="${ox}" cy="${cy}" r="${Math.min(halo, cy - 1)}" fill="url(#qz-halo-${id})"/><circle cx="${ox}" cy="${cy}" r="${r}" fill="${body}"${o.orb === 'retro' ? ` mask="url(#qz-stripes-${id})"` : ''}/>`;
    const orb = o.orb === 'moon' ? disc(H * 0.3, H * 0.07, H * 0.3, '#fffbea')
      : o.orb === 'sun' ? disc(H * 0.42, H * 0.13, H * 0.42, mix(glow, '#fff6d6', 0.6))
        : o.orb === 'retro' ? disc(H * 0.42, H * 0.3, H * 0.42, `url(#qz-retro-${id})`) : '';
    const stripes = Array.from({ length: 7 }, (_, i) => `<rect x="${ox - H * 0.32}" y="${H * 0.36 + i * H * 0.04 + i * i * 0.6}" width="${H * 0.64}" height="${2 + i * 1.6}" fill="#000"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
      <radialGradient id="qz-halo-${id}"><stop offset="0" stop-color="${rgba(glow, 0.38)}"/><stop offset="1" stop-color="${rgba(glow, 0)}"/></radialGradient>
      <radialGradient id="qz-warm-${id}"><stop offset="0" stop-color="rgba(255,196,110,0.45)"/><stop offset="1" stop-color="rgba(255,196,110,0)"/></radialGradient>
      <linearGradient id="qz-mist-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${rgba(mix(glow, '#ffffff', 0.5), 0)}"/><stop offset="1" stop-color="${rgba(mix(glow, '#ffffff', 0.5), 0.18)}"/></linearGradient>
      <linearGradient id="qz-retro-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe94d"/><stop offset="0.55" stop-color="#ff8a3c"/><stop offset="1" stop-color="#ff2f9b"/></linearGradient>
      <mask id="qz-stripes-${id}"><rect x="0" y="0" width="${W}" height="${H}" fill="#fff"/>${stripes}</mask>
    </defs>${orb}${L.map((ly, i) => `<g fill="${fillOf(ly, i)}" color="${fillOf(ly, i)}"><path d="${path(ly.y)}" stroke="${rgba(glow, 0.14 + i * 0.04)}" stroke-width="1.2"/>${shapes[i]}</g>${extra[i]}${i < 2 ? `<rect x="-40" y="${(L[i + 1].y(W / 2) - 26).toFixed(0)}" width="${W + 80}" height="60" fill="url(#qz-mist-${id})" opacity="${0.8 - i * 0.3}"/>` : ''}`).join('')}</svg>`;
  }

  window.QUIZ_LANDSCAPE = (box, o) => {
    if (!document.getElementById('qz-land-css')) { const st = document.createElement('style'); st.id = 'qz-land-css'; st.textContent = CSS; document.head.appendChild(st); }
    const el = document.createElement('div');
    el.className = `qz-land ${o.cls || ''}`;
    el.style.height = `calc(${o.height || 230}px * var(--k))`;
    if (o.bottom) el.style.bottom = o.bottom;
    box.prepend(el);
    let drawnW = 0;
    const redraw = () => {
      if (!el.isConnected) return;
      const k = parseFloat(getComputedStyle(el).getPropertyValue('--k')) || 1, w = innerWidth / k;
      if (Math.abs(w - drawnW) < 40) return;
      drawnW = w; el.innerHTML = draw(o, w);
    };
    redraw();
    return { redraw, el };
  };
})();
