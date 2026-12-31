// A hanging string from a theme's decorations that can be grabbed, stretched and let go like a rubber band.
// The physics is verlet-js (themes/lib/verlet-1.0.0.min.js, MIT); this file only draws the string and its items.
(() => {
  const LIB = 'themes/lib/verlet-1.0.0.min.js';
  // Points along the string, constraint passes per frame, springiness, tension and damping
  const POINTS = 40, PASSES = 10, STIFF = 0.6, TENSION = 0.7, FRICTION = 0.975;
  // Below this movement for this many frames the string glides the last bit back onto the drawn curve
  const REST_MOVE = 0.03, REST_FRAMES = 40, GLIDE = 0.15, REST_GAP = 0.3;
  // A string hanging from one end: its own stretch and how strongly it falls back
  // It moves in small steps each frame, so it keeps its length and swings like a real string
const HANG_STIFF = 1, HANG_TENSION = 1, HANG_GRAVITY = 0.6, HANG_SUBSTEPS = 4, HANG_FRICTION = 0.993;
  let ready = null;
  const load = () => ready || (ready = new Promise((ok, fail) => {
    if (window.VerletJS) return ok();
    const s = document.createElement('script');
    s.src = LIB; s.onload = ok; s.onerror = () => { ready = null; fail(); };
    document.head.appendChild(s);
  }));

  // Gravity worked out for a string of a given size, kept so a grab doesn't work it out again
  const FOUND = new Map();
  const later = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 200));
  // Which way gravity pulls on the screen, from the phone's motion sensor: { x, y } in units of g, or null for straight down
  let TILT = null;
  const hanging = new Set();
  const upright = () => !TILT || (Math.abs(TILT.x) < 0.08 && TILT.y > 0.9);
  // The sensor reads acceleration with gravity in the phone's own axes (x right, y up); iPhones report it the other way round
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function onMotion(e) {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null || a.y == null) return;
    const sx = IOS ? a.x : -a.x, sy = IOS ? -a.y : a.y, turn = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180;
    TILT = { x: (sx * Math.cos(turn) + sy * Math.sin(turn)) / 9.81, y: (-sx * Math.sin(turn) + sy * Math.cos(turn)) / 9.81 };
    hanging.forEach((r) => r.wake());
  }
  // Phones start listening on the first touch, which iPhones need before they allow it
  if (matchMedia('(pointer: coarse)').matches && 'DeviceMotionEvent' in window) {
    const listen = () => {
      removeEventListener('pointerdown', listen, true);
      const ask = DeviceMotionEvent.requestPermission;
      (typeof ask === 'function' ? ask.call(DeviceMotionEvent) : Promise.resolve('granted')).then((ok) => { if (ok === 'granted') addEventListener('devicemotion', onMotion); }, () => {});
    };
    addEventListener('pointerdown', listen, true);
  }

  // The shared part: grabbing, the simulation, drawing and settling back.
  // way: { home(box) → [Vec2], pins, onPull (called once a grab pulls the string into the bottom 5% of the screen), stiff, tension, friction, passes, substeps, gravity(c) (may also set the lengths), view(p, box) → [x, y], place(el, p), range(e, box) → [x, y],
  //   tilt (follows the phone's gravity) }
  function rope(strip, way) {
    load().catch(() => { /* Without the physics the string stays still */ });
    const svg = strip.querySelector('svg'), path = svg && svg.querySelector('path'), items = [...strip.querySelectorAll('i')];
    if (!path) return;
    const k = () => parseFloat(getComputedStyle(strip).getPropertyValue('--k')) || 1;
    // A wide invisible copy of the path to grab the string between items
    const hit = path.cloneNode();
    hit.removeAttribute('class');
    Object.assign(hit.style, { stroke: 'transparent', strokeWidth: `${24 * k()}px`, pointerEvents: 'stroke', cursor: 'grab' });
    svg.appendChild(hit);
    items.forEach((el) => Object.assign(el.style, { pointerEvents: 'auto', cursor: 'grab', touchAction: 'none' }));
    // On touch screens the whole band takes the finger, so the browser doesn't pull the page down to refresh
    if (matchMedia('(pointer: coarse)').matches) Object.assign(strip.style, { pointerEvents: 'auto', touchAction: 'none' });
    const rest = { d: path.getAttribute('d'), items: items.map((el) => el.getAttribute('style')) };
    let sim = null, still = 0, box = null;

    function build() {
      box = strip.getBoundingClientRect();
      const s = new VerletJS(Math.max(1, box.width), innerHeight * 4, document.createElement('canvas'));
      s.bounds = () => {};
      s.friction = way.friction || FRICTION;
      const c = new s.Composite();
      way.home(box).forEach((v) => c.particles.push(new Particle(v)));
      for (let i = 0; i < POINTS; i++) {
        const a = c.particles[i], b = c.particles[i + 1];
        c.constraints.push(new DistanceConstraint(a, b, way.stiff, a.pos.dist(b.pos) * way.tension));
      }
      way.pins.forEach((i) => c.pin(i));
      s.composites.push(c);
      s.home = c.particles.map((p) => new Vec2(p.pos.x, p.pos.y));
      const key = way.key ? way.key(box) : null;
      if (key && FOUND.has(key)) { const f = FOUND.get(key); if (f.lengths) c.constraints.forEach((x, i) => { x.distance = f.lengths[i]; }); s.g = f.g; }
      else { s.g = way.gravity(c); if (key) FOUND.set(key, { g: s.g, lengths: way.keepLengths ? c.constraints.map((x) => x.distance) : null }); }
      s.gravity = new Vec2(0, s.g);
      return s;
    }

    // The string's point and direction at t, from 0 at its first end to 1 at its last
    function at(ps, t) {
      const f = t * POINTS, i = Math.min(POINTS - 1, Math.floor(f)), u = f - i, a = ps[i].pos, b = ps[i + 1].pos;
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, a: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
    }

    function draw() {
      const ps = sim.composites[0].particles;
      const d = ps.map((p, i) => { const [x, y] = way.view(p.pos, box); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join('');
      path.setAttribute('d', d); hit.setAttribute('d', d);
      items.forEach((el, i) => way.place(el, at(ps, (i + 0.5) / items.length)));
    }

    // Back to the drawn string once it stopped moving
    function settle() {
      sim = null;
      path.setAttribute('d', rest.d); hit.setAttribute('d', rest.d);
      items.forEach((el, i) => el.setAttribute('style', rest.items[i]));
    }

    function tick() {
      if (!sim) return;
      if (!strip.isConnected) { sim = null; return; }
      const ps = sim.composites[0].particles;
      if (sim.gliding) {
        ps.forEach((p, i) => { const h = sim.home[i]; p.pos.mutableSet(new Vec2(p.pos.x + (h.x - p.pos.x) * GLIDE, p.pos.y + (h.y - p.pos.y) * GLIDE)); p.lastPos.mutableSet(p.pos); });
        if (Math.max(...ps.map((p, i) => p.pos.dist(sim.home[i]))) < REST_GAP) { settle(); return; }
      } else {
        if (way.tilt) sim.gravity = TILT ? new Vec2(sim.g * TILT.x, sim.g * TILT.y) : new Vec2(0, sim.g);
        for (let n = 0; n < (way.substeps || 1); n++) sim.frame(way.passes || PASSES);
        if (way.onPull && sim.draggedEntity && !sim.pulled && box.top + sim.mouse.y >= innerHeight * 0.95) { sim.pulled = true; way.onPull(); }
        const moved = Math.max(...ps.map((p) => p.pos.dist(p.lastPos)));
        still = !sim.draggedEntity && moved < REST_MOVE ? still + 1 : 0;
        sim.gliding = still > REST_FRAMES && (!way.tilt || upright());
        // Resting on a tilted phone: no more frames until the tilt changes
        if (way.tilt && still > REST_FRAMES && !sim.gliding) { draw(); sim.asleep = TILT ? { ...TILT } : null; return; }
      }
      draw();
      requestAnimationFrame(tick);
    }

    function follow(e) {
      if (!sim) return;
      const [x, y] = way.range(e, box);
      sim.mouse.x = x; sim.mouse.y = y;
    }

    function grab(e) {
      if (!window.VerletJS || e.button > 0) return;
      e.preventDefault();
      const fresh = !sim || sim.asleep !== undefined;
      if (!sim) sim = build();
      delete sim.asleep;
      still = 0; sim.gliding = false; sim.pulled = false;
      follow(e);
      // The nearest loose point is the one held
      const ps = sim.composites[0].particles;
      let best = 1, dist = Infinity;
      for (let i = 1; i <= POINTS; i++) { if (way.pins.includes(i)) continue; const d = ps[i].pos.dist(sim.mouse); if (d < dist) { dist = d; best = i; } }
      sim.draggedEntity = ps[best];
      strip.style.cursor = 'grabbing';
      const move = (ev) => follow(ev);
      const drop = () => {
        if (sim) sim.draggedEntity = null;
        strip.style.cursor = '';
        removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop);
      };
      addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
      if (fresh) requestAnimationFrame(tick);
    }
    strip.addEventListener('pointerdown', grab);
    // The gravity is worked out ahead, while nothing else is happening
    if (way.key) load().then(() => later(() => { if (!strip.isConnected || sim) return; const b = strip.getBoundingClientRect(); if (b.width && !FOUND.has(way.key(b))) { sim = build(); sim = null; } }), () => {});
    // Starts moving by itself, for a tilted phone; a string that isn't shown stays still
    const wake = () => {
      if (!strip.isConnected) { hanging.delete(handle); return; }
      if (sim && sim.asleep !== undefined) {
        const a = sim.asleep;
        if (TILT && a && Math.hypot(TILT.x - a.x, TILT.y - a.y) < 0.03) return;
        delete sim.asleep; still = 0; requestAnimationFrame(tick); return;
      }
      if (sim || upright() || !window.VerletJS || !strip.offsetParent) return;
      sim = build(); still = 0; sim.gliding = false; requestAnimationFrame(tick);
    };
    const handle = { wake };
    if (way.tilt) hanging.add(handle);
  }

  // A string pinned at both ends across the top, sagging in the middle.
  // strip holds an svg with the string's path and the hanging <i> items, placed by left % and --y.
  // o: { hook, ctrl, W, H } of the drawn curve in the svg's viewBox, turn: items turn along the string, onPull: see rope()
  window.QUIZ_ROPE = (strip, o) => {
    const k = () => parseFloat(getComputedStyle(strip).getPropertyValue('--k')) || 1;
    // The drawn curve in pixels of the strip
    const curveY = (t) => ((1 - t) * (1 - t) * o.hook + 2 * t * (1 - t) * o.ctrl + t * t * o.hook) * k();
    // The gravity that makes the stretched string hang as low as the drawn one, found by halving
    function balance(c) {
      const want = curveY(0.5), start = c.particles.map((p) => new Vec2(p.pos.x, p.pos.y));
      const probe = new VerletJS(1, 1, document.createElement('canvas'));
      probe.bounds = () => {};
      probe.friction = 0.9;
      probe.composites.push(c);
      let lo = 0, hi = 4 * k();
      for (let n = 0; n < 10; n++) {
        const g = (lo + hi) / 2;
        probe.gravity = new Vec2(0, g);
        c.particles.forEach((p, i) => { p.pos.mutableSet(start[i]); p.lastPos.mutableSet(start[i]); });
        for (let f = 0; f < 160; f++) probe.frame(PASSES);
        if (c.particles[POINTS / 2].pos.y > want) hi = g; else lo = g;
      }
      c.particles.forEach((p, i) => { p.pos.mutableSet(start[i]); p.lastPos.mutableSet(start[i]); });
      return (lo + hi) / 2;
    }
    rope(strip, {
      home: (box) => Array.from({ length: POINTS + 1 }, (_, i) => new Vec2(box.width * i / POINTS, curveY(i / POINTS))),
      pins: [0, POINTS], stiff: STIFF, tension: TENSION, gravity: balance, onPull: o.onPull, key: (box) => `top:${Math.round(box.width)}:${o.hook}:${o.ctrl}:${k()}`,
      view: (p, box) => [p.x / box.width * o.W, p.y / k()],
      place: (el, p) => { el.style.left = `${p.x}px`; el.style.setProperty('--y', `${p.y}px`); if (o.turn) el.style.setProperty('--a', `${p.a.toFixed(1)}deg`); },
      // The string can be pulled down to the bottom of the screen
      range: (e, box) => [Math.min(box.width, Math.max(0, e.clientX - box.left)), Math.min(innerHeight - box.top, Math.max(-innerHeight * 0.1, e.clientY - box.top))],
    });
  };

  // A string hanging straight down from its top end, free at the bottom, that swings back under gravity.
  // strip holds an svg (viewBox 0 0 W H, a line down its middle) and <i> items placed by top % and left 50%.
  // o: { W, H } of the svg's viewBox
  window.QUIZ_ROPE_HANG = (strip, o) => {
    const k = () => parseFloat(getComputedStyle(strip).getPropertyValue('--k')) || 1;
    // Shortens the string by halving until gravity stretches it back to its drawn length; returns the gravity
    function fit(c) {
      const g = HANG_GRAVITY * k() / (HANG_SUBSTEPS * HANG_SUBSTEPS), start = c.particles.map((p) => new Vec2(p.pos.x, p.pos.y)), base = c.constraints.map((x) => x.distance);
      const want = start[POINTS].y, probe = new VerletJS(1, 1, document.createElement('canvas'));
      probe.bounds = () => {};
      probe.friction = 0.9;
      probe.gravity = new Vec2(0, g);
      probe.composites.push(c);
      let lo = 0.5, hi = 1;
      for (let n = 0; n < 9; n++) {
        const f = (lo + hi) / 2;
        c.constraints.forEach((x, i) => { x.distance = base[i] * f; });
        c.particles.forEach((p, i) => { p.pos.mutableSet(start[i]); p.lastPos.mutableSet(start[i]); });
        for (let t = 0; t < 260; t++) probe.frame(PASSES);
        if (c.particles[POINTS].pos.y > want) hi = f; else lo = f;
      }
      c.constraints.forEach((x, i) => { x.distance = base[i] * (lo + hi) / 2; });
      c.particles.forEach((p, i) => { p.pos.mutableSet(start[i]); p.lastPos.mutableSet(start[i]); });
      return g;
    }
    rope(strip, {
      home: (box) => Array.from({ length: POINTS + 1 }, (_, i) => new Vec2(box.width / 2, box.height * i / POINTS)),
      pins: [0], stiff: HANG_STIFF, tension: HANG_TENSION, friction: HANG_FRICTION, substeps: HANG_SUBSTEPS, gravity: fit, tilt: true,
      key: (box) => `hang:${Math.round(box.height)}:${k()}`, keepLengths: true,
      view: (p, box) => [p.x / box.width * o.W, p.y / box.height * o.H],
      place: (el, p) => { el.style.left = `${p.x}px`; el.style.top = `${p.y}px`; el.style.setProperty('--a', `${(p.a - 90).toFixed(1)}deg`); },
      // Pulled anywhere on the screen
      range: (e, box) => [Math.min(innerWidth - box.left, Math.max(-box.left, e.clientX - box.left)), Math.min(innerHeight - box.top, Math.max(-box.top, e.clientY - box.top))],
    });
  };
})();
