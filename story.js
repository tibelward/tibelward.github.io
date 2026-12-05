/* =====================================================================
   SCROLL STORY + THE TRAVELLING BOTTLE
   One perfume bottle floats above the whole page. This file decides where it
   is and what it does at each scroll position (window.__bottlePose):
     top: arrives turning, shows its side, the cap lifts, it sprays
     "La maison": cap back on, it flies into the arch
     "Nos produits": it lands in its place, the Eau de parfum card
     "Commander": it flies down, opens and sprays one last time
   The landing spots are the elements with data-dock="..." in index.html.
   bottles.js draws it. This file also:
   - changes the words as you scroll (data-from / data-to in index.html)
   - fills the gold progress line, lights the pink glow while it sprays
   - moves the bottle picture when the phone has no 3D
   - petals drifting down, top bar, things rising in further down the page
   ===================================================================== */

(function () {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  const sec = document.querySelector('.story');
  const pin = sec && sec.querySelector('.story-pin');
  const bottle = document.querySelector('.story-bottle');
  if (pin && bottle) {
    const caps = [...pin.querySelectorAll('.cap')];
    const mist = pin.querySelector('.story-mist');
    const dock = (name) => document.querySelector(`[data-dock="${name}"]`);
    const about = dock('about'), card = dock('card'), contact = dock('contact');
    const lerp = (a, b, t) => a + (b - a) * t;
    const TAU = Math.PI * 2;

    // where a landing spot is on the screen right now: centre (cx, cy) and bottle height (h)
    const spot = (el, fy, fh) => { const r = el.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height * fy, h: r.height * fh }; };
    // how far you must scroll for a landing spot to be in the middle of the screen
    const keyOf = (el, y, maxY) => Math.min(maxY, el.getBoundingClientRect().top + y + el.offsetHeight / 2 - innerHeight / 2);

    const pose = { cx: 0, cy: 0, h: 0, rot: 0, tilt: 0, open: 0, away: 0, spray: 0, capX: 0, capY: 0, sprayUp: 0.16 };
    window.__bottlePose = pose;
    let first = true;

    function target() {
      const vw = innerWidth, vh = innerHeight, y = scrollY;
      const tall = vw < vh * 0.8;
      const maxY = document.documentElement.scrollHeight - vh;
      const sTop = sec.getBoundingClientRect().top + y, run = Math.max(1, sec.offsetHeight - vh), sEnd = sTop + run;
      const p = Math.min(1, Math.max(0, (y - sTop) / run));
      const home = (shift) => ({ cx: vw / 2, cy: (tall ? 0.42 : 0.46) * vh - shift, h: (tall ? 0.36 : 0.44) * vh });
      const T = { p, tall, rot: 0, tilt: 0, open: 0, away: 0, spray: 0, sprayUp: tall ? 0.65 : 0.16 };
      // glide from A to B: smaller in the air and along the side of the screen,
      // so it never sits on top of the words and buttons while it flies
      const fly = (A, B, t, side) => {
        // 1) slide out to the edge, 2) go down along it, 3) slide into the next spot
        const arc = Math.sin(Math.PI * t), go = smooth(0, 0.22, t) * (1 - smooth(0.78, 1, t));
        const h = lerp(A.h, B.h, t) * (1 - 0.5 * arc);
        const inset = tall ? -h * 0.02 : h * 0.3 + 8;   // computers: just inside the edge; phones: half peeking in
        const edge = side > 0 ? vw - inset : inset;
        T.cx = lerp(lerp(A.cx, B.cx, t), edge, go);
        T.cy = lerp(A.cy, B.cy, smooth(0.18, 0.82, t));
        T.h = h;
        T.tilt = arc * 0.12 * side;
      };
      const kA = about ? keyOf(about, y, maxY) : sEnd, kC = card ? keyOf(card, y, maxY) : kA, kE = contact ? keyOf(contact, y, maxY) : kC;
      // 0 → 1 between two landing spots. It stays in a spot until that spot has
      // scrolled up near the top (so it never flies across the words under it),
      // and arrives a little before the next spot reaches the middle.
      const phase = (from, to) => {
        const span = to - from, leave = Math.min(vh * 0.4, span * 0.35), arrive = Math.min(vh * 0.35, span * 0.3);
        return Math.min(1, Math.max(0, (y - from - leave) / Math.max(1, span - leave - arrive)));
      };

      if (y <= sEnd || !about) {
        // 1) the top: arrives turning, shows its side, opens, sprays
        const enter = smooth(0, 0.2, p), turn = smooth(0.2, 0.33, p) - smooth(0.36, 0.47, p);
        Object.assign(T, home(Math.max(0, y - sEnd)));
        T.h *= 0.7 + 0.3 * enter;
        T.rot = -TAU * (1 - enter) + turn * 0.8;
        T.tilt = turn * 0.05;
        T.open = smooth(0.46, 0.56, p);
        T.away = smooth(0.54, 0.64, p);
        T.spray = Math.min(1, Math.max(0, (p - 0.62) / 0.26));
      } else if (y < kA) {
        // 2) cap back on, flies down into the arch of "La maison", turning once
        const l = phase(sEnd, kA), t = smooth(0, 1, l);
        fly(home(y - sEnd), spot(about, 0.56, 0.6), t, tall ? 1 : -1);
        T.rot = TAU * t;
        T.open = T.away = 1 - smooth(0, 0.35, l);
        T.spray = 1 + l * 0.5;   // the last mist fades away
      } else if (y < kC || !contact) {
        // 3) from the arch to its place in the collection (the Eau de parfum card)
        const t = smooth(0, 1, phase(kA, kC));
        fly(spot(about, 0.56, 0.6), spot(card, 0.56, 0.66), t, 1);
        T.rot = TAU * t;
      } else {
        // 4) out of the card, past the steps, down to "Commander": opens and sprays one last time
        const l = phase(kC, kE), t = smooth(0, 0.85, l);
        fly(spot(card, 0.56, 0.66), spot(contact, 0.5, 0.95), t, 1);
        T.rot = -TAU * t;
        T.open = smooth(0.6, 0.78, l);
        T.away = smooth(0.72, 0.88, l);
        T.spray = Math.min(1, Math.max(0, (l - 0.84) / 0.16)) * 0.95;
        T.sprayUp = 0.35;
      }
      T.capX = Math.min(T.h * (tall ? 0.42 : 0.63), vw / 2 - 30);
      T.capY = T.h * (tall && p < 1 ? -0.11 : 0.11);
      return T;
    }

    let lastT = performance.now();
    function tick(now) {
      requestAnimationFrame(tick);
      const T = target();
      const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000)); lastT = now;
      const k = first || calm ? 1 : 1 - Math.exp(-dt * 10);   // follows the finger softly, same speed on every phone
      first = false;
      for (const key in pose) pose[key] += (T[key] - pose[key]) * k;
      window.__bottleTarget = T;   // where it is heading (used by the page tests)

      // the top section: words, gold line, pink glow
      const r = sec.getBoundingClientRect();
      if (r.bottom > 0) {
        const spray = Math.min(1, Math.max(0, (T.p - 0.62) / 0.26));
        pin.style.setProperty('--p', T.p.toFixed(4));
        pin.style.setProperty('--spray', spray.toFixed(3));
        caps.forEach((c) => c.classList.toggle('on', T.p >= +c.dataset.from && T.p < +c.dataset.to));
      }

      // no 3D on this phone: the bottle picture travels instead (and a soft mist at the top)
      const live3D = bottle.classList.contains('is-3d');
      mist.classList.toggle('show', !live3D);
      const pic = bottle.querySelector('.render');
      if (!live3D && pic) {
        const H0 = pic.offsetHeight || 1, W0 = pic.offsetWidth;
        const sc = (pose.h * 1.08) / H0;
        pic.style.transform = `translate(${(pose.cx - (W0 * sc) / 2).toFixed(1)}px, ${(pose.cy - (H0 * sc) / 2).toFixed(1)}px) scale(${sc.toFixed(4)}) rotate(${(-pose.tilt * 40).toFixed(2)}deg)`;
      }
    }
    requestAnimationFrame(tick);

    // petals drifting down, more of them while it sprays
    if (!calm) {
      const proxy = (u) => 'https://images.higgs.ai/?default=1&output=webp&w=320&q=85&url=' + encodeURIComponent(u);
      const base = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';
      const KINDS = [proxy(base + 'hf_20261017_132926_a7892ae5-8052-4e4b-96a8-ccbdcaaaa5ad.png'),
                     proxy(base + 'hf_20261017_132919_c994332b-7f9d-43b5-933d-1e94faa91dd4.png')];
      const rain = document.createElement('div');
      rain.className = 'story-rain';
      rain.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 12; i++) {
        const img = document.createElement('img');
        img.src = KINDS[i % 3 === 2 ? 1 : 0];
        img.alt = '';
        img.decoding = 'async';
        const size = 18 + Math.random() * 30;
        img.style.width = img.style.height = size + 'px';
        img.style.left = Math.random() * 100 + '%';
        img.style.animationDuration = 12 + Math.random() * 12 + 's';
        img.style.animationDelay = -Math.random() * 24 + 's';
        img.style.setProperty('--drift', (Math.random() * 160 - 80).toFixed(0) + 'px');
        img.style.setProperty('--spin', (Math.random() * 540 - 270).toFixed(0) + 'deg');
        img.style.opacity = (0.35 + Math.random() * 0.4).toFixed(2);
        if (size < 26) img.style.filter = 'blur(1.5px)';
        rain.appendChild(img);
      }
      pin.insertBefore(rain, pin.querySelector('.story-caps'));
    }
  }

  /* ---------- top bar: see-through over the story, solid after ---------- */
  const bar = document.querySelector('.topbar');
  const onScroll = () => {
    if (!bar) return;
    const end = sec ? sec.offsetTop + sec.offsetHeight - 120 : 80;
    bar.classList.toggle('scrolled', window.scrollY > end);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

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
})();
