// A hanging string from a theme's decorations that can be grabbed, stretched and let go like a rubber band.
// The physics is verlet-js (themes/lib/verlet-1.0.0.min.js, MIT); this file only draws the string and its items.
(() => {
  const LIB = 'themes/lib/verlet-1.0.0.min.js';
  // Points along the string, constraint passes per frame, springiness, tension and damping
  const POINTS = 40, PASSES = 10, STIFF = 0.6, TENSION = 0.7, FRICTION = 0.975;
  // Below this movement for this many frames the string glides the last bit back onto the drawn curve
  const REST_MOVE = 0.03, REST_FRAMES = 40, GLIDE = 0.15, REST_GAP = 0.3;
  let ready = null;
  const load = () => ready || (ready = new Promise((ok, fail) => {
    if (window.VerletJS) return ok();
    const s = document.createElement('script');
    s.src = LIB; s.onload = ok; s.onerror = () => { ready = null; fail(); };
    document.head.appendChild(s);
  }));

  // strip holds an svg with the string's path and the hanging <i> items, placed by left % and --y.
  // o: { hook, ctrl, W, H } of the drawn curve in the svg's viewBox, turn: items turn along the string
  window.QUIZ_ROPE = (strip, o) => {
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

    // The drawn curve in pixels of the strip
    const curveY = (t) => ((1 - t) * (1 - t) * o.hook + 2 * t * (1 - t) * o.ctrl + t * t * o.hook) * k();

    function build() {
      box = strip.getBoundingClientRect();
      const W = box.width, s = new VerletJS(W, innerHeight * 4, document.createElement('canvas'));
      s.bounds = () => {};
      s.friction = FRICTION;
      const c = new s.Composite();
      for (let i = 0; i <= POINTS; i++) c.particles.push(new Particle(new Vec2(W * i / POINTS, curveY(i / POINTS))));
      for (let i = 0; i < POINTS; i++) {
        const a = c.particles[i], b = c.particles[i + 1];
        c.constraints.push(new DistanceConstraint(a, b, STIFF, a.pos.dist(b.pos) * TENSION));
      }
      c.pin(0); c.pin(POINTS);
      s.composites.push(c);
      s.home = c.particles.map((p) => new Vec2(p.pos.x, p.pos.y));
      s.gravity = new Vec2(0, balance(c));
      return s;
    }

    // The gravity that makes the stretched string hang as low as the drawn one, found by halving
    function balance(c) {
      const want = curveY(0.5), start = c.particles.map((p) => new Vec2(p.pos.x, p.pos.y));
      const probe = new VerletJS(1, 1, document.createElement('canvas'));
      probe.bounds = () => {};
      probe.friction = 0.9;
      probe.composites.push(c);
      let lo = 0, hi = 4 * k();
      for (let n = 0; n < 14; n++) {
        const g = (lo + hi) / 2;
        probe.gravity = new Vec2(0, g);
        c.particles.forEach((p, i) => { p.pos.mutableSet(start[i]); p.lastPos.mutableSet(start[i]); });
        for (let f = 0; f < 160; f++) probe.frame(PASSES);
        if (c.particles[POINTS / 2].pos.y > want) hi = g; else lo = g;
      }
      c.particles.forEach((p, i) => { p.pos.mutableSet(start[i]); p.lastPos.mutableSet(start[i]); });
      return (lo + hi) / 2;
    }

    // The string's point and direction at t, from 0 at the left hook to 1 at the right one
    function at(ps, t) {
      const f = t * POINTS, i = Math.min(POINTS - 1, Math.floor(f)), u = f - i, a = ps[i].pos, b = ps[i + 1].pos;
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, a: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
    }

    function draw() {
      const ps = sim.composites[0].particles, W = box.width, kk = k();
      const d = ps.map((p, i) => `${i ? 'L' : 'M'}${(p.pos.x / W * o.W).toFixed(1)},${(p.pos.y / kk).toFixed(1)}`).join('');
      path.setAttribute('d', d); hit.setAttribute('d', d);
      items.forEach((el, i) => {
        const p = at(ps, (i + 0.5) / items.length);
        el.style.left = `${p.x}px`;
        el.style.setProperty('--y', `${p.y}px`);
        if (o.turn) el.style.setProperty('--a', `${p.a.toFixed(1)}deg`);
      });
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
        sim.frame(PASSES);
        const moved = Math.max(...ps.map((p) => p.pos.dist(p.lastPos)));
        still = !sim.draggedEntity && moved < REST_MOVE ? still + 1 : 0;
        sim.gliding = still > REST_FRAMES;
      }
      draw();
      requestAnimationFrame(tick);
    }

    // The pointer inside the strip, kept within reach so the string can't be pulled across the whole screen
    function follow(e) {
      if (!sim) return;
      const reach = innerHeight * 0.4;
      sim.mouse.x = Math.min(box.width, Math.max(0, e.clientX - box.left));
      sim.mouse.y = Math.min(reach, Math.max(-reach * 0.25, e.clientY - box.top));
    }

    function grab(e) {
      if (!window.VerletJS || e.button > 0) return;
      e.preventDefault();
      const fresh = !sim;
      if (fresh) sim = build();
      still = 0; sim.gliding = false;
      follow(e);
      // The nearest loose point is the one held
      const ps = sim.composites[0].particles;
      let best = 1, dist = Infinity;
      for (let i = 1; i < POINTS; i++) { const d = ps[i].pos.dist(sim.mouse); if (d < dist) { dist = d; best = i; } }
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
  };
})();
