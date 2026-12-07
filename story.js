/* =====================================================================
   THE STORY: one perfume bottle on a dark stage, following the scroll.

   The page is a row of CHAPTERS (<section class="chap"> in index.html).
   Each one fills the screen while you scroll through it; in between, the
   bottle glides to its next pose. POSES below says, for each chapter:
     d / p : where the bottle is on computers / phones
             (x, y = fraction of the screen, h = bottle height as fraction of the screen height)
     acc   : the colour of the light (spotlight, buttons, italic words)
   and what it does there (turns, opens, sprays, changes colour).
   After the last chapter it flies into the Eau de parfum card of the collection.
   bottles.js draws the 3D bottle from window.__bottlePose.
   ===================================================================== */

(function () {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;
  const root = document.documentElement;

  /* the scents (chapter 5): perfume colour and light colour, in r, g, b */
  const SCENTS = [
    { liquid: [242, 155, 184], acc: [255, 111, 156] },          // Freska: rose
    { liquid: [246, 224, 142], acc: [238, 214, 128] },          // Élyse: light yellow
    { liquid: [226, 163, 26], acc: [242, 170, 70] },            // Floria: dark yellow
    { liquid: [241, 205, 69], acc: [246, 204, 84], lab: 1 },    // Vanilla: all yellow, label too
  ];
  const AMBER = [233, 180, 76];   // the usual perfume colour

  const POSES = [
    { d: { x: 0.5, y: 0.46, h: 0.56 }, p: { x: 0.5, y: 0.345, h: 0.49 }, acc: [224, 90, 134] },   // 1 hero
    { d: { x: 0.68, y: 0.5, h: 0.62 }, p: { x: 0.5, y: 0.35, h: 0.5 }, acc: [217, 164, 74] },   // 2 50 ml
    { d: { x: 0.5, y: 0.55, h: 0.6 }, p: { x: 0.5, y: 0.57, h: 0.46 }, acc: [176, 156, 230] },    // 3 in detail
    { d: { x: 0.66, y: 0.56, h: 0.52 }, p: { x: 0.44, y: 0.37, h: 0.44 }, acc: [255, 112, 156] },  // 4 opens & sprays
    { d: { x: 0.68, y: 0.5, h: 0.6 }, p: { x: 0.5, y: 0.3, h: 0.4 }, acc: null },              // 5 scents
    { d: { x: 0.5, y: 0.5, h: 0.5 }, p: { x: 0.5, y: 0.35, h: 0.48 }, acc: [242, 176, 74] },      // 6 final
  ];

  // what the bottle does inside each chapter (q = 0 → 1 while you scroll through it)
  let scent = 0, chosen = -1;
  function act(i, q, T, intro) {
    T.liquid = AMBER;
    if (i === 0) { T.rot = -TAU * (1 - intro) + q * 0.35; T.h *= 0.82 + 0.18 * intro; }
    if (i === 1) T.rot = -0.6 + q * 0.7;
    if (i === 2) { T.rot = -0.42; T.open = 0.55; }
    if (i === 3) { T.rot = -0.15; T.open = smooth(0, 0.22, q); T.away = smooth(0.18, 0.42, q); T.spray = clamp((q - 0.38) / 0.55); }
    if (i === 4) {
      T.rot = q * TAU * 0.5;
      const s = SCENTS[chosen >= 0 ? chosen : Math.min(3, Math.floor(q * 4))];
      T.liquid = s.liquid; T.acc = s.acc; T.lab = s.lab || 0;
    }
    if (i === 5) T.rot = 0;
  }

  const chaps = [...document.querySelectorAll('.chap')];
  const bottle = document.querySelector('.story-bottle');
  const card = document.querySelector('[data-dock="card"]');
  const swatches = [...document.querySelectorAll('.sw')];
  const callouts = [...document.querySelectorAll('.callouts li')];
  const t0 = performance.now();

  if (chaps.length && bottle) {
    const pose = { cx: 0, cy: 0, h: 0, rot: 0, tilt: 0, open: 0, away: 0, spray: 0, capX: 0, capY: 0, sprayUp: 0.16,
      lr: 233, lg: 180, lb: 76, ar: 224, ag: 90, ab: 134, glow: 1, still: 0, lab: 0 };
    window.__bottlePose = pose;
    let first = true, lastT = performance.now();

    /* Measuring the page is slow, so it is done only when the page changes
       size (not on every frame): where each chapter starts, the card, etc. */
    const glowEl = document.querySelector('.spot-glow'), floorEl = document.querySelector('.spot-floor');
    const spotEl = document.querySelector('.spot'), progEl = document.querySelector('.progress span');
    const pic = bottle.querySelector('.render');
    let M = null;
    function measure() {
      const y = scrollY;
      // the card's resting place, ignoring its rise-in animation (that moved it while measuring)
      let r = null;
      if (card) {
        let top = 0, left = 0;
        for (let e = card; e; e = e.offsetParent) { top += e.offsetTop; left += e.offsetLeft; }
        r = { left, top: top - y, width: card.offsetWidth, height: card.offsetHeight };
      }
      M = {
        vw: innerWidth, vh: innerHeight,
        chaps: chaps.map((c) => ({ top: c.getBoundingClientRect().top + y, h: c.offsetHeight })),
        card: r && { left: r.left, top: r.top + y, w: r.width, h: r.height },
        max: Math.max(1, root.scrollHeight - innerHeight),
        pic: pic ? { w: pic.offsetWidth, h: pic.offsetHeight || 1 } : null,
      };
    }
    measure();
    // on phones the address bar slides in and out while scrolling, which changes the
    // screen height a little: ignore that (it made the bottle jump), react to real changes
    addEventListener('resize', () => {
      if (innerWidth !== M.vw || Math.abs(innerHeight - M.vh) > 160 || innerWidth > 860) measure();
    });
    addEventListener('load', measure);
    if ('ResizeObserver' in window) new ResizeObserver(() => { const vh = M.vh; measure(); if (innerWidth <= 860 && Math.abs(innerHeight - vh) <= 160) M.vh = vh; }).observe(document.body);
    if (document.fonts) document.fonts.ready.then(measure);

    // write a style only when it really changed (each write makes the browser redo work)
    const written = new Map();
    function put(el, prop, val) {
      const key = el; let o = written.get(key); if (!o) written.set(key, (o = {}));
      if (o[prop] === val) return;
      o[prop] = val;
      if (prop[0] === '-') el.style.setProperty(prop, val); else el.style[prop] = val;
    }

    function stateAt(i, q, vw, vh, phone, intro) {
      const k = POSES[i], at = phone ? k.p : k.d;
      const T = { cx: at.x * vw, cy: at.y * vh, h: at.h * vh, rot: 0, tilt: 0, open: 0, away: 0, spray: 0, acc: k.acc, liquid: AMBER, lab: 0 };
      act(i, q, T, intro);
      return T;
    }

    function target(now) {
      const vw = M.vw, vh = M.vh, y = scrollY;
      const phone = vw <= 860;
      const intro = calm ? 1 : smooth(0, 1, (now - t0 - 250) / 1700);
      const m = M.chaps;
      const last = chaps.length - 1;
      let T, glow = 1, still = 0, landed = false;

      let i = 0;
      while (i < last && y >= m[i + 1].top) i++;
      const run = Math.max(1, m[i].h - vh);
      const q = clamp((y - m[i].top) / run);
      const out = clamp((y - m[i].top - run) / vh);   // 0 → 1 while this chapter scrolls away

      if (i < last || out === 0 || !card) {
        T = stateAt(i, q, vw, vh, phone, intro);
        if (out > 0 && i < last) {   // glide to the next chapter's pose
          const B = stateAt(i + 1, 0, vw, vh, phone, intro), t = smooth(0.05, 0.95, out);
          const spray = T.spray > 0 && B.spray === 0 ? T.spray + t * 0.5 : lerp(T.spray, B.spray, t);
          for (const key of ['cx', 'cy', 'h', 'rot', 'tilt', 'open', 'away', 'lab']) T[key] = lerp(T[key], B[key], t);
          T.h *= 1 - 0.08 * Math.sin(Math.PI * t);
          T.spray = spray;
          T.acc = mix(T.acc || [224, 90, 134], B.acc || [224, 90, 134], t);
          T.liquid = mix(T.liquid, B.liquid, t);
        }
      } else {
        // after the last chapter: fly down into the Eau de parfum card
        const A = stateAt(last, 1, vw, vh, phone, intro);
        A.cy -= y - (m[last].top + run);   // the last chapter scrolls up
        const r = M.card, rTop = r.top - y;   // the card, where it is on the screen now
        const kC = Math.min(M.max, r.top + r.h / 2 - vh / 2);
        const from = m[last].top + run;
        const t = smooth(0, 1, clamp((y - from) / Math.max(1, kC - from - vh * 0.2)));
        const Bx = r.left + r.w / 2, By = rTop + r.h * 0.49, Bh = r.h * 0.6;   // centred in the card, like the other bottles
        const arc = Math.sin(Math.PI * t);
        T = A;
        T.cx = lerp(A.cx, Bx, t) + arc * (phone ? 0.25 : 0.2) * vw * (Bx < vw / 2 ? -1 : 1);
        T.cy = lerp(A.cy, By, smooth(0.1, 1, t));
        T.h = lerp(A.h, Bh, t) * (1 - 0.3 * arc);
        T.rot = TAU * t;
        T.tilt = arc * 0.15;
        glow = 1 - smooth(0, 0.6, t);
        still = smooth(0.8, 1, t);   // in the card it sways gently, like the other bottles
        landed = t >= 1;
      }

      T.acc = T.acc || [224, 90, 134];
      T.capX = Math.min(T.h * (phone ? 0.42 : 0.63), vw / 2 - 30);
      T.capY = T.h * (phone ? -0.11 : 0.11);
      T.sprayUp = phone ? 0.65 : 0.2;
      T.glow = glow; T.still = still; T.landed = landed;
      return { T, i, q, m, vh, phone };
    }

    function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

    function tick(now) {
      requestAnimationFrame(tick);
      const { T, i, q, m, vh, phone } = target(now);
      const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000)); lastT = now;
      const k = first || calm || (T.landed && pose.still > 0.98) ? 1 : 1 - Math.exp(-dt * 9);   // once in the card it is glued to it   // follows the finger softly, same speed on every phone
      first = false;
      const flat = Object.assign({}, T, { lr: T.liquid[0], lg: T.liquid[1], lb: T.liquid[2], ar: T.acc[0], ag: T.acc[1], ab: T.acc[2] });
      for (const key in pose) pose[key] += (flat[key] - pose[key]) * k;
      window.__bottleTarget = T;   // where it is heading (used by the page tests)

      // colour of the light (only when it really changes: it recolours the whole page)
      put(root, '--acc', `${Math.round(pose.ar)}, ${Math.round(pose.ag)}, ${Math.round(pose.ab)}`);
      // spotlight and floor glow: moved and sized with transforms (cheap: no repaint)
      const r = pose.h * 2.1;
      if (glowEl) put(glowEl, 'transform', `translate3d(${(pose.cx - 500).toFixed(1)}px, ${(pose.cy - 500).toFixed(1)}px, 0) scale(${(r / 1000).toFixed(4)})`);
      if (floorEl) put(floorEl, 'transform', `translate3d(${(pose.cx - 275).toFixed(1)}px, ${(pose.cy + pose.h * 0.5 - 45).toFixed(1)}px, 0) scale(${(r / 1000).toFixed(4)})`);
      if (spotEl) put(spotEl, 'opacity', pose.glow.toFixed(2));
      if (progEl) put(progEl, 'transform', `scaleY(${(scrollY / M.max).toFixed(4)})`);

      // which chapter shows its words
      const y = scrollY;
      chaps.forEach((c, j) => {
        const on = y >= m[j].top - vh * 0.35 && y < m[j].top + m[j].h - vh * 0.55;
        if (on !== c.classList.contains('on')) { c.classList.toggle('on', on); if (on) countUp(c); }
      });

      // scents: show which colour is on
      if (i === 4) {
        const s = chosen >= 0 ? chosen : Math.min(3, Math.floor(q * 4));
        if (s !== scent) { scent = s; swatches.forEach((b, j) => b.setAttribute('aria-pressed', j === s ? 'true' : 'false')); }
      }

      // labels around the bottle (chapter 3)
      if (i === 2 || i === 1 || i === 3) placeCallouts(phone);

      // no 3D on this phone: the bottle picture travels instead
      if (pic && M.pic && !bottle.classList.contains('is-3d')) {
        const H0 = M.pic.h, W0 = M.pic.w;
        const sc = (pose.h * 1.08) / H0;
        put(pic, 'transform', `translate3d(${(pose.cx - (W0 * sc) / 2).toFixed(1)}px, ${(pose.cy - (H0 * sc) / 2).toFixed(1)}px, 0) scale(${sc.toFixed(4)}) rotate(${(-pose.tilt * 40).toFixed(2)}deg)`);
      }
    }

    // each label's dot sits on its part of the bottle; the text goes to the side
    function placeCallouts(phone) {
      const { cx, cy, h, open, rot } = pose, c = Math.cos(rot);
      const dots = {
        cap: [-0.12 * c, -(1.0 + 0.85 * open) / 2.68],
        pump: [0.05, -0.95 / 2.68],
        rose: [0.153 * Math.sin(rot), -0.216],
        label: [-0.13 * c, 0.146],
        glass: [0.28 * c + 0.06, 0.26],
      };
      const vw = M.vw, edge = phone ? 12 : 24, need = phone ? 92 : 120;   // keep the words inside the screen
      callouts.forEach((li) => {
        const d = dots[li.dataset.part]; if (!d) return;
        const x = cx + d[0] * h, yy = cy + d[1] * h, left = li.classList.contains('l');
        const col = left ? cx - h * (phone ? 0.3 : 0.4) : cx + h * (phone ? 0.3 : 0.4);
        let len = Math.max(24, left ? x - col : col - x);
        const free = left ? x - 26 - edge - need : vw - edge - x - 26 - need;   // line length that still leaves room for the words
        len = Math.max(12, Math.min(len, free));
        put(li, 'transform', `translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, 0)`);
        put(li, '--len', len.toFixed(0) + 'px');
        const room = left ? x - len - 26 - edge : vw - (x + len + 26) - edge;
        put(li.querySelector('.tx'), 'width', Math.round(Math.max(70, Math.min(phone ? 140 : 220, room))) + 'px');
      });
    }

    // tap a colour: go to its place in the chapter (the bottle follows)
    swatches.forEach((b, j) => b.addEventListener('click', () => {
      const c = chaps[4], top = c.getBoundingClientRect().top + scrollY, run = c.offsetHeight - innerHeight;
      chosen = -1;
      window.scrollTo({ top: top + run * ((j + 0.5) / 4), behavior: calm ? 'auto' : 'smooth' });
    }));

    requestAnimationFrame(tick);
  }

  /* ---------- the big numbers count up, with a little glitch ---------- */
  function countUp(chap) {
    const el = chap.querySelector('.count');
    if (!el) return;
    const to = +el.dataset.to, digits = String(to).length;
    if (calm) { el.textContent = to; return; }
    const start = performance.now(), D = 1100;
    el.classList.add('glitch');
    (function step(now) {
      const t = Math.min(1, (now - start) / D);
      if (t < 0.35) el.textContent = String(Math.floor(Math.random() * Math.pow(10, digits))).padStart(digits, '0');
      else el.textContent = Math.round(to * (1 - Math.pow(1 - (t - 0.35) / 0.65, 3)));
      if (t < 1) requestAnimationFrame(step); else { el.textContent = to; el.classList.remove('glitch'); }
    })(start);
  }

  /* ---------- below the chapters: things rise in as you scroll ---------- */
  const rev = document.querySelectorAll('.section-head, .product, .step, .steps-cta, .contact > *');
  if (!calm && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.15 });
    rev.forEach((el) => {
      el.classList.add('reveal');
      const sib = [...el.parentElement.children].filter((c) => c.matches('.product, .step, .contact > *'));
      const i = sib.indexOf(el);
      if (i > 0) el.style.transitionDelay = (i * 0.1) + 's';
      io.observe(el);
    });
  }
})();
