/* =====================================================================
   SCROLL STORY (top of the page)
   The 3D bottle itself is moved by bottles.js. This file:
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
  if (pin) {
    const caps = [...pin.querySelectorAll('.cap')];
    const bottle = pin.querySelector('.story-bottle');
    const mist = pin.querySelector('.story-mist');
    let ps = 0, last = -1;

    function tick() {
      requestAnimationFrame(tick);
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;   // off screen: nothing to do
      const run = r.height - innerHeight;
      const p = run > 0 ? clamp(-r.top / run) : 0;
      ps += (p - ps) * (calm ? 1 : 0.14);
      if (Math.abs(p - ps) < 1e-4) ps = p;
      const live3D = bottle.classList.contains('is-3d');
      if (ps === last && live3D) return;
      last = ps;

      const spray = clamp((ps - 0.62) / 0.26);
      pin.style.setProperty('--p', ps.toFixed(4));
      pin.style.setProperty('--spray', spray.toFixed(3));
      caps.forEach((c) => c.classList.toggle('on', p >= +c.dataset.from && p < +c.dataset.to));

      // no 3D on this phone: move the bottle picture instead, and show a soft mist
      mist.classList.toggle('show', !live3D);
      const pic = bottle.querySelector('.render');
      if (!live3D && pic) {
        const enter = smooth(0, 0.2, ps), turn = smooth(0.2, 0.33, ps) - smooth(0.36, 0.47, ps);
        pic.style.transform = `translateY(${(1 - enter) * 14}vh) scale(${0.7 + 0.3 * enter}) rotate(${turn * -5}deg)`;
      } else if (pic) pic.style.transform = '';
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
