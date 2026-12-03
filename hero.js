/* =====================================================================
   HERO: PRODUCT SLIDER
   Each product floods the screen with its own colour, with a huge word
   behind the 3D bottle (or the real photo, once it is in /photos) and
   flowers floating around it.

   TO CHANGE A PRODUCT: edit the SLIDES list just below.
   ===================================================================== */

const SLIDES = [
  { tab: 'Parfum', word: 'Parfum', color: '#4a1730', bottle: 'parfum', liquid: '#e9b44c',
    photo: 'photos/parfum.png', label: 'Flacon Eau de parfum Tib El Ward', note: 'Eau de parfum · longue tenue' },
  { tab: 'Musks', word: 'Musks', color: '#9c4468', bottle: 'musk',
    photo: 'photos/musk.png', label: 'Pack de 4 musks Tib El Ward', note: 'Pack de 4 musks · le coffret à offrir' },
  { tab: 'Huile', word: 'Huile', color: '#6b4719', bottle: 'huile',
    photo: 'photos/huile.png', label: 'Huile fortifiante pour ongles Tib El Ward', note: 'Huile fortifiante · des ongles plus forts' },
  { tab: 'Beurre', word: 'Beurre', color: '#a85a74', bottle: 'jar',
    photo: 'photos/jar.png', label: 'Beurre corporel rose Tib El Ward', note: 'Beurre corporel · une peau douce et parfumée' },
];

/* Flower pictures (free transparent cut-outs from the MotionSites media shelf) */
const proxy = (u) => 'https://images.higgs.ai/?default=1&output=webp&w=640&q=85&url=' + encodeURIComponent(u);
const FLOWERS = {
  cosmos:  proxy('https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261017_132919_c994332b-7f9d-43b5-933d-1e94faa91dd4.png'),
  hanging: proxy('https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261017_132924_764b726d-d37a-44cc-8eba-662d823d9a4c.png'),
  petal:   proxy('https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261017_132926_a7892ae5-8052-4e4b-96a8-ccbdcaaaa5ad.png'),
  passion: proxy('https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261017_132921_d71538ea-5066-4372-963a-2f2d6468374f.png'),
};

/* Where each flower floats, on a 1440 × 900 drawing frame:
   [flower, x, y, width, rotation, mirrored, layer]  (layer f = sharp, c = big blurred corner) */
const PIECES = [
  [['passion', 380, 170, 120, -10, 0, 'f'], ['cosmos', 960, 220, 130, 0, 0, 'f'], ['petal', 290, 470, 135, -20, 0, 'f'],
   ['hanging', 1230, 430, 140, 10, 0, 'f'], ['cosmos', 975, 585, 110, 25, 1, 'f'], ['petal', -30, 580, 270, 0, 0, 'c'], ['passion', 1270, 30, 210, 15, 0, 'c']],
  [['cosmos', 380, 160, 125, 0, 0, 'f'], ['petal', 960, 230, 125, 30, 1, 'f'], ['hanging', 300, 460, 150, -8, 0, 'f'],
   ['passion', 1240, 450, 135, 20, 0, 'f'], ['petal', 960, 590, 120, -15, 0, 'f'], ['cosmos', -20, 575, 265, 0, 0, 'c'], ['hanging', 1280, 35, 200, 0, 0, 'c']],
  [['petal', 385, 175, 120, -30, 0, 'f'], ['passion', 955, 215, 135, 10, 1, 'f'], ['cosmos', 290, 480, 140, 12, 0, 'f'],
   ['petal', 1245, 445, 130, 40, 0, 'f'], ['hanging', 955, 575, 125, 0, 1, 'f'], ['passion', -25, 570, 260, 0, 0, 'c'], ['cosmos', 1280, 30, 205, 20, 0, 'c']],
  [['hanging', 375, 150, 130, 0, 0, 'f'], ['cosmos', 965, 225, 125, -12, 0, 'f'], ['passion', 290, 470, 140, -12, 1, 'f'],
   ['cosmos', 1250, 440, 130, 15, 0, 'f'], ['petal', 965, 580, 125, 20, 0, 'f'], ['hanging', -10, 560, 250, 0, 0, 'c'], ['petal', 1285, 40, 195, 25, 0, 'c']],
];

(function () {
  const hero = document.getElementById('pslider');
  if (!hero) return;
  const stage = hero.querySelector('.ps-stage');
  const tabsBox = hero.querySelector('.ps-tabs');
  const line = hero.querySelector('.ps-line');
  const noteEl = hero.querySelector('.ps-note');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = (v) => `calc(var(--u) * ${v}px)`;   // design px → screen px

  /* ---------- build the slides ---------- */
  const slides = SLIDES.map((s, i) => {
    const sec = document.createElement('div');
    sec.className = 'ps-slide';
    sec.style.background = s.color;
    sec.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
    const frame = document.createElement('div');
    frame.className = 'ps-frame';

    const layer = (name) => { const l = document.createElement('div'); l.className = 'ps-layer psl-' + name; frame.appendChild(l); return l; };
    const word = layer('word');
    const shadow = layer('shadow');
    const bottle = layer('bottle');
    const fruit = layer('fruit');
    const corner = layer('corner');

    const w = document.createElement('span');
    w.className = 'ps-word';
    w.textContent = s.word;
    word.appendChild(w);

    const floor = document.createElement('div');
    floor.className = 'ps-floor';
    shadow.appendChild(floor);

    const box = document.createElement('div');
    box.className = 'three ps-bottle';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', s.label);
    box.dataset.photo = s.photo;
    box.dataset.bottle = s.bottle;
    if (s.liquid) box.dataset.liquid = s.liquid;
    // drawn backup bottle, shown if the phone cannot do 3D
    const FALLBACK = { parfum: ['bottle-tall', '#c9a04e'], musk: ['bottle-round', '#e58aa5'],
      huile: ['bottle-facet', '#d9b04e'], jar: ['bottle-round', '#e58aa5'] };
    const [sym, col] = FALLBACK[s.bottle] || FALLBACK.parfum;
    box.insertAdjacentHTML('beforeend',
      `<svg aria-hidden="true" class="bottle ps-fallback" style="color:${col}"><use href="#${sym}"/></svg>`);
    bottle.appendChild(box);

    PIECES[i].forEach(([name, x, y, wd, rot, mirror, where]) => {
      const outer = document.createElement('div');
      outer.className = 'ps-piece';
      outer.style.left = D(x); outer.style.top = D(y); outer.style.width = D(wd); outer.style.height = D(wd);
      if (mirror) outer.style.transform = 'scaleX(-1)';
      const img = document.createElement('img');
      img.src = FLOWERS[name];
      img.alt = '';
      img.decoding = 'async';
      img.style.setProperty('--rot', rot + 'deg');
      img.style.animationDuration = (3.4 + Math.random() * 2) + 's';
      img.style.animationDelay = (-Math.random() * 4) + 's';
      outer.appendChild(img);
      (where === 'c' ? corner : fruit).appendChild(outer);
    });

    sec.appendChild(frame);
    stage.appendChild(sec);
    return { sec, word: w, box, layers: { word, shadow, bottle, fruit, corner } };
  });

  /* ---------- tabs ---------- */
  const tabs = SLIDES.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = s.tab;
    b.addEventListener('click', () => { touch(); go(i, i > cur ? 1 : -1); });
    tabsBox.insertBefore(b, line);
    return b;
  });

  /* ---------- sizing: one design unit --u ---------- */
  let mobile = false, frameW = 1440;
  function layout() {
    const W = hero.clientWidth, H = hero.clientHeight;
    mobile = W <= 820 || H > W;
    const u = mobile ? Math.min(W / 640, (H - 230) / 620) : Math.min(W / 1440, (H - 60) / 900);
    hero.style.setProperty('--u', u);
    hero.style.setProperty('--fy', (mobile ? 40 : 34) + 'px');
    frameW = 1440 * u;
    // fit each word: as big as possible, never wider than the space
    const visible = Math.min(1440, W / u);
    const maxInk = mobile ? visible * 0.92 : 1240;
    const ctx = document.createElement('canvas').getContext('2d');
    slides.forEach((sl) => {
      ctx.font = '600 100px "Cormorant Garamond", Georgia, serif';
      const m = ctx.measureText(sl.word.textContent);
      const ink = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) || m.width;
      const F = Math.min(mobile ? 300 : 430, (maxInk / ink) * 100);
      sl.word.style.fontSize = D(F);
    });
    moveLine(false);
  }

  function moveLine(animate) {
    const t = tabs[cur];
    line.style.transition = animate && !calm ? '' : 'none';
    line.style.width = t.offsetWidth + 'px';
    line.style.transform = `translateX(${t.offsetLeft}px)`;
  }

  /* ---------- change product (measured wipe from the reference) ---------- */
  const T = [0, .031, .134, .206, .278, .34, .412, .485, .546, .583, .62, .69, .79, .85, .93, 1];
  const C = [0, .006, .012, .023, .047, .07, .105, .158, .246, .55, .825, .9, .94, .956, .975, 1];
  function cover(t) {
    for (let i = 1; i < T.length; i++) {
      if (t <= T[i]) { const k = (t - T[i - 1]) / (T[i] - T[i - 1]); const s = k * k * (3 - 2 * k); return C[i - 1] + (C[i] - C[i - 1]) * s; }
    }
    return 1;
  }
  const FACTOR = { word: .4, shadow: .3, bottle: .15, fruit: .55, corner: .75 };
  let cur = 0, busy = false;

  function show(i) {
    slides.forEach((sl, j) => {
      sl.sec.classList.toggle('on', j === i);
      sl.sec.style.zIndex = j === i ? 2 : 0;
      sl.sec.setAttribute('aria-hidden', j === i ? 'false' : 'true');
      sl.sec.style.clipPath = '';
      Object.values(sl.layers).forEach((l) => (l.style.transform = ''));
    });
    tabs.forEach((t, j) => t.setAttribute('aria-current', j === i ? 'true' : 'false'));
    noteEl.textContent = SLIDES[i].note;
  }

  function go(next, dir) {
    next = (next + SLIDES.length) % SLIDES.length;
    if (busy || next === cur) return;
    const A = slides[cur], B = slides[next];
    const prev = cur;
    cur = next;
    moveLine(true);
    tabs.forEach((t, j) => t.setAttribute('aria-current', j === cur ? 'true' : 'false'));
    noteEl.textContent = SLIDES[cur].note;
    if (calm) { show(cur); return; }

    busy = true;
    B.sec.classList.add('on');
    setTimeout(() => B.box.dispatchEvent(new Event('spin')), 420);   // the new bottle turns as it arrives
    B.sec.style.zIndex = 1;
    A.sec.style.zIndex = 2;
    const start = performance.now();
    (function step(now) {
      const t = (now - start) / 970;
      const c = cover(Math.min(t, 1));
      A.sec.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`;
      for (const k in A.layers) A.layers[k].style.transform = `translateX(${-dir * c * 0.14 * frameW}px)`;
      const kk = Math.min(1, Math.max(0, (t - 0.5) / 0.42));
      const e = 1 - (1 - kk) * (1 - kk);   // easeOutQuad
      for (const k in B.layers) B.layers[k].style.transform = `translateX(${dir * (1 - e) * FACTOR[k] * frameW}px)`;
      if (kk < 1 || t < 1) return requestAnimationFrame(step);
      busy = false;
      show(cur);
      void prev;
    })(start);
  }

  /* ---------- controls: arrows, keyboard, swipe, autoplay ---------- */
  let lastTouch = -Infinity;   // nobody has clicked yet: autoplay may start right away
  const touch = () => (lastTouch = performance.now());
  hero.querySelector('.ps-prev').addEventListener('click', () => { touch(); go(cur - 1, -1); });
  hero.querySelector('.ps-next').addEventListener('click', () => { touch(); go(cur + 1, 1); });
  hero.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { touch(); go(cur - 1, -1); }
    if (e.key === 'ArrowRight') { touch(); go(cur + 1, 1); }
  });
  let sx = null, sy = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.ps-bottle')) return;   // dragging the bottle spins it, not the slider
    sx = e.clientX; sy = e.clientY;
  });
  window.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { touch(); dx < 0 ? go(cur + 1, 1) : go(cur - 1, -1); }
  });
  let inView = true;
  new IntersectionObserver(([en]) => (inView = en.isIntersecting)).observe(hero);
  setInterval(() => {
    if (!document.hidden && inView && performance.now() - lastTouch > 8000) go(cur + 1, 1);
  }, 5000);

  /* ---------- top bar: see-through over the hero, solid after scrolling ---------- */
  const bar = document.querySelector('.topbar');
  const onScroll = () => bar && bar.classList.toggle('scrolled', window.scrollY > hero.offsetHeight - 120);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();


  /* ---------- MORE MOTION ---------- */
  if (!calm) {
    // a) everything follows the mouse a little, the front flowers more than the word (depth)
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => { hero.style.setProperty('--mx', 0); hero.style.setProperty('--my', 0); });

    // b) petals slowly drifting down through the hero
    const rain = document.createElement('div');
    rain.className = 'ps-rain';
    rain.setAttribute('aria-hidden', 'true');
    const kinds = ['petal', 'cosmos', 'petal', 'passion'];
    for (let i = 0; i < 14; i++) {
      const p = document.createElement('img');
      p.src = FLOWERS[kinds[i % kinds.length]];
      p.alt = '';
      const size = 18 + Math.random() * 34;
      p.style.width = p.style.height = size + 'px';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDuration = 12 + Math.random() * 14 + 's';
      p.style.animationDelay = -Math.random() * 26 + 's';
      p.style.setProperty('--drift', (Math.random() * 160 - 80).toFixed(0) + 'px');
      p.style.setProperty('--spin', (Math.random() * 540 - 270).toFixed(0) + 'deg');
      p.style.filter = `blur(${size < 28 ? 1.5 : 0}px)`;
      p.style.opacity = (0.35 + Math.random() * 0.45).toFixed(2);
      rain.appendChild(p);
    }
    hero.insertBefore(rain, hero.querySelector('.ps-ui'));
  }

  /* ---------- the rest of the page: things rise in as you scroll ---------- */
  const rev = document.querySelectorAll('.section-head, .about-art, .about-text, .features li, .product, .step, .contact > *');
  if (!calm && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.15 });
    rev.forEach((el) => {
      el.classList.add('reveal');
      const sib = [...el.parentElement.children].filter((c) => c.matches('.product, .step, .features li, .contact > *'));
      const i = sib.indexOf(el);
      if (i > 0) el.style.transitionDelay = (i * 0.12) + 's';   // one after the other
      io.observe(el);
    });
  }

  /* ---------- start ---------- */
  show(0);
  layout();
  window.addEventListener('resize', layout);
  document.fonts && document.fonts.ready.then(() => {
    layout();
    if (calm) { hero.classList.add('ready'); return; }
    const L = slides[0].layers;
    for (const k in L) {
      L[k].animate([{ transform: `translateX(${FACTOR[k] * frameW}px)` }, { transform: 'translateX(0)' }],
        { duration: 900, easing: 'cubic-bezier(0.22, 0.8, 0.3, 1)' });
    }
    hero.classList.add('ready');
    setTimeout(() => slides[0].box.dispatchEvent(new Event('spin')), 900);
  });
  setTimeout(() => hero.classList.add('ready'), 3000);   // failsafe
})();
