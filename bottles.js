/* =====================================================================
   3D BOTTLES  (made with Three.js, a free 3D library)

   Any element in index.html like this:
       <div class="three" data-bottle="parfum" data-liquid="#e9b44c"> ... </div>
   gets a 3D bottle drawn inside it, that turns slowly and can be dragged.

   data-bottle  = which bottle(s): parfum, musk, huile, jar
                  several at once: data-bottle="huile,jar"
   data-liquid  = color of the perfume inside (only for "parfum")

   data-photo   = a real photo (e.g. photos/parfum.png). If that file exists,
                  the PHOTO is shown with a 3D tilt effect instead of the 3D bottle.

   What is inside the div (the drawn picture) is a last backup: it is shown
   only if there is no photo AND 3D cannot load (no internet, very old phone).
   ===================================================================== */

/* ---------- PHOTO + 3D TILT EFFECT ---------- */
function showPhoto(el) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const tilt = document.createElement('div');
      tilt.className = 'tilt';
      img.className = 'tilt-img';
      img.alt = '';   // the box around it already describes the product (aria-label)
      const shine = document.createElement('div');   // light reflection that follows the mouse
      shine.className = 'shine';
      shine.style.maskImage = shine.style.webkitMaskImage = `url("${el.dataset.photo}")`;
      tilt.append(img, shine);
      el.appendChild(tilt);
      el.classList.add('has-photo');

      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;   // -0.5 (left) .. 0.5 (right)
        const y = (e.clientY - r.top) / r.height - 0.5;   // -0.5 (top) .. 0.5 (bottom)
        tilt.style.setProperty('--rx', `${-y * 18}deg`);
        tilt.style.setProperty('--ry', `${x * 24}deg`);
        tilt.style.setProperty('--sx', `${(x + 0.5) * 100}%`);
        tilt.style.setProperty('--sy', `${(y + 0.5) * 100}%`);
      });
      el.addEventListener('pointerleave', () => {
        tilt.style.setProperty('--rx', '0deg');
        tilt.style.setProperty('--ry', '0deg');
      });
      resolve(true);
    };
    img.onerror = () => resolve(false);   // no photo yet → use the 3D bottle
    img.src = el.dataset.photo;
  });
}

/* ---------- FLIPBOOK: a turning bottle without 3D ----------
   Some phones block 3D (iPhone Lockdown Mode, very old phones). There we
   play 36 pictures of the real 3D bottle, one every 10 degrees, like a
   flipbook: it sways, floats, spins on a new slide and can be dragged.
   The pictures are images/renders/<name>-spin.webp (6 x 6 grid). */
const FLIP_SIZE = { parfum: [356, 480], musk: [560, 406], huile: [300, 480], jar: [560, 403], about: [560, 371] };
function startFlipbooks(els) {
  const N = 36, COLS = 6, ROWS = 6;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const books = [];
  els.forEach((el) => {
    const span = el.querySelector('.render');
    if (!span || el.classList.contains('has-photo')) return;
    const name = el.dataset.bottle.includes(',') ? 'about' : el.dataset.bottle.trim();
    const size = FLIP_SIZE[name];
    if (!size) return;
    // two layers: the nearest picture, and the next one fading in on top,
    // so the turn is smooth instead of jumping 10 degrees at a time
    const flip = document.createElement('div');
    flip.className = 'flip';
    const a = document.createElement('div'), nxt = document.createElement('div');
    [a, nxt].forEach((d) => { d.className = 'flip-layer'; d.style.backgroundSize = `${COLS * 100}% ${ROWS * 100}%`; flip.appendChild(d); });
    span.appendChild(flip);
    const b = { el, span, flip, a, nxt, size, name, loaded: false, visible: false, drag: 0, spinAt: -1e9,
      slide: el.closest('.ps-slide'), start: performance.now() + Math.random() * 4000 };
    const fit = () => {   // biggest box with the picture's shape that fits
      const w = span.clientWidth, h = span.clientHeight;
      const k = Math.min(w / size[0], h / size[1]);
      flip.style.width = size[0] * k + 'px';
      flip.style.height = size[1] * k + 'px';
    };
    new ResizeObserver(fit).observe(span);
    fit();
    // load the pictures only when the bottle comes near the screen
    new IntersectionObserver(([en]) => {
      b.visible = en.isIntersecting;
      if (b.visible && !b.loaded) {
        b.loaded = true;
        const url = `images/renders/${name}-spin.webp?v=24`;
        const img = new Image();
        img.onload = () => { a.style.backgroundImage = nxt.style.backgroundImage = `url("${url}")`; span.classList.add('flip-on'); };
        img.src = url;
      }
    }, { rootMargin: '300px' }).observe(el);
    el.addEventListener('spin', () => (b.spinAt = performance.now()));
    let down = false, lastX = 0;
    el.addEventListener('pointerdown', (e) => { down = true; lastX = e.clientX; });
    window.addEventListener('pointerup', () => (down = false));
    window.addEventListener('pointercancel', () => (down = false));
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      b.drag += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    });
    books.push(b);
  });
  if (!books.length) return;
  function frame(now) {
    requestAnimationFrame(frame);
    for (const b of books) {
      if (!b.visible || !span_on(b)) continue;
      const t = (now - b.start) / 1000;
      const k = Math.min(1, (now - b.spinAt) / 1600);
      const spin = calm ? 0 : -Math.PI * 2 * Math.pow(1 - k, 3);
      const extra = b.el.dataset.story && window.__bottlePose ? window.__bottlePose.rot : 0;   // the travelling bottle
      const angle = (calm ? 0 : Math.sin(t * 0.45) * 0.5) + b.drag + spin + extra;
      const turn = ((angle / (Math.PI * 2)) % 1 + 1) % 1;
      const pos = turn * N, f = Math.floor(pos) % N, g = (f + 1) % N;
      const at = (n) => `${(n % COLS) * 100 / (COLS - 1)}% ${Math.floor(n / COLS) * 100 / (ROWS - 1)}%`;
      b.a.style.backgroundPosition = at(f);
      b.nxt.style.backgroundPosition = at(g);
      b.nxt.style.opacity = (pos - Math.floor(pos)).toFixed(3);
      b.flip.style.transform = calm ? '' : `translateY(${Math.sin(t * 1.1) * 2.2}%)`;
    }
  }
  function span_on(b) { return !b.slide || b.slide.classList.contains('on'); }
  requestAnimationFrame(frame);
  (window.__diag || function () {})('flipbook bottles: ' + books.length);
}

(async function () {
  // 1) real photos first
  const need3D = [];
  await Promise.all([...document.querySelectorAll('.three')].map(async (el) => {
    if (el.dataset.photo && (await showPhoto(el))) return;
    need3D.push(el);
  }));
  if (!need3D.length) return;

  // 2) 3D bottles for the places that have no photo
  // phones that block 3D (e.g. iPhone Lockdown Mode) keep the bottle pictures
  try {
    const t = document.createElement('canvas');
    if (!(t.getContext('webgl2') || t.getContext('webgl'))) {
      (window.__diag || function () {})('3D blocked on this phone: turning pictures instead');
      startFlipbooks(need3D);
      return;
    }
  } catch (e) { startFlipbooks(need3D); return; }

  // the 3D library lives in the site itself (vendor/), so it works on older
  // iPhones too; the CDN copy is only a backup (e.g. when opened as a file)
  let THREE, RoundedBoxGeometry, RGBELoader = null;
  const v = new URL('vendor/', document.currentScript ? document.currentScript.src : location.href);
  try {
    THREE = await import(new URL('three.module.js', v).href);
    ({ RoundedBoxGeometry } = await import(new URL('RoundedBoxGeometry.js', v).href));
    try { ({ RGBELoader } = await import(new URL('RGBELoader.js', v).href)); } catch (e) { /* plain studio lights then */ }
  } catch (e) {
    try {
      const cdn = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
      THREE = await import(cdn + 'build/three.module.js');
      ({ RoundedBoxGeometry } = await import(cdn + 'examples/jsm/geometries/RoundedBoxGeometry.js'));
    } catch (e2) {
      console.warn('3D could not load, showing the turning pictures instead.', e2);
      startFlipbooks(need3D);
      return;
    }
  }

  (window.__diag || function () {})('3D library loaded: three r' + THREE.REVISION);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- materials (what each part looks like) ---------- */
  // polished gold: reflects the studio lights
  const gold = (rough = 0.3) => new THREE.MeshPhysicalMaterial({
    color: 0xf0cc85, metalness: 1, roughness: rough, clearcoat: 0.4, clearcoatRoughness: 0.1, envMapIntensity: 1.6,
  });
  // glass = 2 layers on the same shape:
  //  1) a faint tint, so you see the glass body and its edges
  //  2) a "reflections only" layer (added light), for the bright studio strips
  const glassBody = (tint = 0xffffff) => new THREE.MeshPhysicalMaterial({
    color: tint, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.1,
    depthWrite: false, envMapIntensity: 0.6,
  });
  const glassShine = () => new THREE.MeshPhysicalMaterial({
    color: 0x000000, metalness: 0, roughness: 0.02, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.01,
    envMapIntensity: 2.4, transparent: true, depthWrite: false,
    // add the light on top, but keep the see-through parts see-through (no black)
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  // the perfume inside: rich colour, glossy, slightly see-through
  const liquid = (color) => new THREE.MeshPhysicalMaterial({
    color, metalness: 0, roughness: 0.08, transparent: true, opacity: 0.9,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1,
  });
  const glossy = (color, rough = 0.22) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });

  /* ---------- a virtual photo studio: dark room with softbox lights ----------
     The bottles reflect these bright strips, like in real perfume photos. */
  function studio() {
    const room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16),
      new THREE.MeshBasicMaterial({ color: 0x4a3c40, side: THREE.BackSide })));
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(30, 30),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff3e6).multiplyScalar(1.4), side: THREE.DoubleSide }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 9;
    room.add(ceiling);   // bright ceiling: the tops of the caps catch light
    const panel = (w, h, x, y, z, color, power) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    panel(1.8, 10, -6, 1, 3, 0xffffff, 6);     // tall strip light, left
    panel(1.4, 10, 6, 1, 2, 0xffffff, 5);      // tall strip light, right
    panel(8, 3, 0, 8, 0, 0xffffff, 2.2);      // big softbox above
    panel(3, 3, 0, 1, -7, 0xffd9c2, 1.6);     // warm light behind
    panel(2, 1.2, 3, -2, 6, 0xffe2ec, 1.2);   // small pink fill, front
    return room;
  }

  /* ---------- the brand logo (from images/logo-data.js) ---------- */
  const logoImg = await new Promise((resolve) => {
    if (!window.LOGO_DATA) return resolve(null);
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => resolve(null);
    i.src = window.LOGO_DATA;
  });

  /* ---------- a real photo studio, captured in 360° (a free HDRI from Poly Haven, CC0).
     The glass, the gold and the rose reflect its real softboxes and windows,
     which is what makes them look photographed instead of computer-made. ---------- */
  const envUrl = new URL('../images/env/studio_small_09_1k.hdr', v).href;
  const hdr = !RGBELoader ? null : await new Promise((resolve) => {
    try { new RGBELoader().load(envUrl, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; resolve(t); }, undefined, () => resolve(null)); }
    catch (e) { resolve(null); }
  });
  (window.__diag || function () {})(hdr ? 'studio light map loaded' : 'studio light map missing: simple studio');

  /* ---------- the white label with the brand logo ---------- */
  function label(name, sub, wide) {
    const c = document.createElement('canvas');
    c.width = wide ? 900 : 512;
    c.height = wide ? 500 : 640;
    const g = c.getContext('2d');
    const W = c.width, H = c.height;
    g.fillStyle = '#fbf7f2'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#c9a45c'; g.lineWidth = 5; g.strokeRect(22, 22, W - 44, H - 44);
    g.textAlign = 'center';
    // the brand logo (WB + flowers + TIB EL WARD)
    if (logoImg) {
      // cut away the empty space around the logo, keep the WB + flowers + name
      const lw = logoImg.width, lh = logoImg.height;
      const sx = lw * 0.08, sy = lh * 0.26, sw = lw * 0.84, sh = lh * 0.5;
      const dw = Math.min(W * 0.82, (H * 0.55) * (sw / sh));
      const dh = dw * (sh / sw);
      g.drawImage(logoImg, sx, sy, sw, sh, (W - dw) / 2, H * 0.1, dw, dh);
    } else {
      g.fillStyle = '#3a2a30';
      g.font = `${wide ? 44 : 38}px Georgia, serif`;
      g.fillText('TIB EL WARD', W / 2, H * 0.5);
    }
    // product name
    g.fillStyle = '#a8325e';
    g.font = `italic ${wide ? 56 : 46}px Georgia, serif`;
    g.fillText(name, W / 2, H * 0.75);
    g.fillStyle = '#8a7078';
    g.font = `${wide ? 30 : 26}px Georgia, serif`;
    g.fillText(sub, W / 2, H * 0.86);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, transparent: true });   // transparent: the glass does not bend it
  }

  /* ---------- soft shadow under a bottle ---------- */
  function shadow(size) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,0.45)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size * 0.6),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.002;
    return m;
  }

  const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  const cyl = (r, h, open, start, len) => new THREE.CylinderGeometry(r, r, h, 48, 1, !!open, start, len);
  function addGlass(group, geo, y, z = 0, x = 0, tint) {
    const body = add(group, geo, glassBody(tint), y, z, x);
    const shine = add(group, geo, glassShine(), y, z, x);
    body.renderOrder = 2; shine.renderOrder = 3;   // drawn after what is inside the glass
  }
  function add(group, geo, mat, y, z = 0, x = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  }

  /* ---------- REAL GLASS (for the perfume bottle) ----------
     Real see-through glass: it bends what is behind it (the perfume), with the
     thickness of a heavy bottle. On top, a "reflections only" layer for the
     bright studio windows on its faces and edges. */
  const crystal = (thickness, tint = 0xffffff) => new THREE.MeshPhysicalMaterial({
    color: tint, metalness: 0, roughness: 0, transmission: 1, thickness, ior: 1.52,
    attenuationColor: new THREE.Color(0xf2fbf6), attenuationDistance: 3.5,   // very slight green of thick glass
    specularIntensity: 1, envMapIntensity: 1, transparent: true, depthWrite: false,
  });
  function addCrystal(group, geo, y, thickness, z = 0, x = 0, shine = 1.6, refract = false) {
    // refract = true: real light-bending glass. It costs a whole extra drawing pass every frame and
    // barely shows on this bottle (the perfume fills it), so it is off: phones stay smooth
    const body = refract ? add(group, geo, crystal(thickness), y, z, x) : null;
    const tint = add(group, geo, glassBody(0xf4f8ff), y, z, x);
    tint.material.opacity = shine > 2 ? 0.16 : 0.07; tint.material.envMapIntensity = shine > 2 ? 2 : 1.2;   // the stopper: clearer crystal
    const s = glassShine(); s.envMapIntensity = shine;
    if (shine < 2) s.clearcoat = 0;   // the big body: one reflection, not two (sides stayed too white)
    const top = add(group, geo, s, y, z, x);
    if (body) body.renderOrder = 2;
    tint.renderOrder = 3; top.renderOrder = 4;
    return tint;
  }

  // the light caught inside cut crystal: bright bands near the bevels, a soft glow on top
  const crystalGlints = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    const band = (x, w, a) => {
      const gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - w, 0, 2 * w, 256);
    };
    band(30, 10, 0.9); band(62, 22, 0.35); band(178, 34, 0.45); band(226, 9, 0.85);
    const top = g.createLinearGradient(0, 0, 0, 256);   // canvas top = bottom of the stopper
    top.addColorStop(0, 'rgba(255,255,255,0.35)'); top.addColorStop(0.25, 'rgba(255,255,255,0)');
    top.addColorStop(0.8, 'rgba(255,255,255,0)'); top.addColorStop(1, 'rgba(255,255,255,0.5)');
    g.fillStyle = top; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();

  // a tall window reflected on the glass: a thin bright line near one edge, a wide soft one near the other
  const glassStreaks = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    const band = (x, w, a) => {
      const gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - w, 0, 2 * w, 256);
    };
    band(16, 5, 0.75); band(34, 14, 0.22); band(205, 30, 0.16); band(244, 4, 0.6);
    const fade = g.createLinearGradient(0, 0, 0, 256);   // softer towards the bottom
    fade.addColorStop(0, 'rgba(0,0,0,0.55)'); fade.addColorStop(0.5, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0.1)');
    g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();

  // a soft light-to-dark map: the perfume looks deeper at its edges, brighter in the middle (like real liquid)
  const depthMap = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(118, 100, 10, 128, 128, 190);
    r.addColorStop(0, '#ffffff'); r.addColorStop(0.55, '#f1e9e6'); r.addColorStop(1, '#b9a6a2');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const perfume = (color) => new THREE.MeshPhysicalMaterial({
    color, map: depthMap, metalness: 0, roughness: 0.22, envMapIntensity: 0.9,   // the glass on top gives the shine
    emissive: new THREE.Color(color), emissiveMap: depthMap, emissiveIntensity: 0.28,   // light passing through the perfume
  });

  /* ---------- THE GOLD FABRIC ROSE ----------
     Made petal by petal: each petal is a soft cupped shape that curls out at
     its top, in rings that open more and more around a tight bud.
     Satin champagne-gold fabric, darker deep inside between the petals. */
  const satin = (() => {
    // fine woven threads, so the light catches the fabric
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) { g.fillStyle = `rgba(255,255,255,${0.12 + Math.random() * 0.12})`; g.fillRect(0, i, 128, 1); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.15})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
    return new THREE.MeshPhysicalMaterial({
      color: 0xa58b47, metalness: 0.62, roughness: 0.42, bumpMap: t, bumpScale: 0.6,
      sheen: 1, sheenColor: new THREE.Color(0xfff1c8), sheenRoughness: 0.32,
      vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 1.25,
    });
  })();

  // one petal = a curved piece of a cup around the rose's middle: it wraps around the
  // centre, opens outward towards its round top edge, and ripples a little like fabric
  function petal(a0, span, r, h, t0, t1, y0, seed, pos, col, idx, uv) {
    const NU = 16, NV = 14, base = pos.length / 3;
    for (let j = 0; j <= NV; j++) {
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1;
        const vv = (j / NV) * (1 - 0.36 * u * u);                      // round top edge
        // walk up the petal, opening more and more (t0 at the base → t1 at the top)
        let rho = r, y = y0;
        const steps = 12, dl = (vv * h) / steps;
        for (let k = 0; k < steps; k++) {
          const tt = t0 + (t1 - t0) * Math.pow((k + 0.5) / steps * vv, 1.5);
          rho += Math.sin(tt) * dl; y += Math.cos(tt) * dl;
        }
        rho += 0.006 * Math.sin(u * 4 + seed) * vv + 0.004 * Math.sin(vv * 9 + seed);   // fabric ripples
        const w = 0.5 + 0.5 * Math.sin(Math.min(1, vv * 2.2) * Math.PI / 2);          // narrow at the base
        const th = a0 + u * (span / 2) * w;
        pos.push(Math.sin(th) * rho, y, Math.cos(th) * rho);
        const shade = 0.18 + 0.82 * Math.pow(vv, 0.9);                 // dark deep inside, light at the edges
        col.push(shade, shade * 0.95, shade * 0.84);
      }
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = base + j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) uv.push(i / NU, j / NV);
  }

  function rose(size) {
    const R = new THREE.Group();
    // rings, from the tight spiral bud in the middle to the open petals outside
    const rings = [
      { n: 3, r: 0.018, h: 0.15, span: 2.9, t0: -0.2, t1: 0.05 },
      { n: 4, r: 0.04, h: 0.18, span: 2.3, t0: -0.05, t1: 0.4 },
      { n: 5, r: 0.068, h: 0.2, span: 1.9, t0: 0.12, t1: 0.85 },
      { n: 5, r: 0.095, h: 0.21, span: 2.0, t0: 0.28, t1: 1.05 },
      { n: 6, r: 0.125, h: 0.2, span: 1.7, t0: 0.45, t1: 1.2 },
      { n: 7, r: 0.15, h: 0.17, span: 1.45, t0: 0.65, t1: 1.38 },
    ];
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const pos = [], col = [], idx = [], uv = [];
    rings.forEach((k, j) => {
      for (let i = 0; i < k.n; i++) {
        const a = (i / k.n) * Math.PI * 2 + j * 1.1 + (rnd() - 0.5) * 0.35;
        petal(a, k.span * (0.92 + rnd() * 0.16), k.r, k.h * (0.92 + rnd() * 0.16),
          k.t0, k.t1 + (rnd() - 0.5) * 0.15, -j * 0.022, rnd() * 6, pos, col, idx, uv);
      }
    });
    const geo = new THREE.BufferGeometry();   // all petals in one piece: one draw for the whole rose
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    R.add(new THREE.Mesh(geo, satin));
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), satin);   // closes the heart of the rose
    bud.position.y = 0.05; bud.scale.set(1, 1.4, 1);
    bud.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(bud.geometry.attributes.position.count * 3).fill(0.35), 3));
    R.add(bud);
    R.scale.setScalar(size);
    return R;
  }

  /* ---------- the bottles (every bottle stands on y = 0) ---------- */
  const BUILD = {
    // Main perfume (like the real Tib El Ward bottle): heavy rectangular glass with a
    // thick base, a cut-crystal stopper and a gold fabric rose at the neck
    parfum(color = '#eea28c') {
      const g = new THREE.Group();
      const W = 1.5, H = 1.92, D = 0.72;
      // the perfume, above the thick glass base and inside the thick walls
      const juice = add(g, box(W - 0.09, H - 0.22, D - 0.1, 0.035), perfume(color), 0.17 + (H - 0.22) / 2);
      // the thick glass base shows a pink glow of the perfume reflected inside it
      const glow = add(g, box(W - 0.12, 0.1, D - 0.14, 0.03),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }), 0.09);
      glow.renderOrder = 1;
      addCrystal(g, box(W, H, D, 0.05), H / 2, D, 0, 0, 1.25, false);   // the glass body
      const sheen = add(g, box(W + 0.002, H + 0.002, D + 0.002, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff,
        alphaMap: glassStreaks, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }), H / 2);
      sheen.renderOrder = 5;                                           // reflections of a tall window on the glass
      // short glass neck + thin gold collar (mostly hidden by the rose)
      addCrystal(g, cyl(0.17, 0.12), H + 0.06, 0.34, 0, 0, 1.6, false);
      add(g, cyl(0.2, 0.04), gold(0.18), H + 0.02);
      // the spray pump, under the stopper (seen through the crystal, like a real bottle)
      const pump = new THREE.Group();
      add(pump, cyl(0.05, 0.12), gold(0.16), H + 0.17);                // stem
      add(pump, cyl(0.09, 0.1), gold(0.1), H + 0.26);                  // push button
      const hole = add(pump, cyl(0.025, 0.03), glossy(0x1a1012, 0.3), H + 0.27, 0, 0.09);   // nozzle hole (faces right)
      hole.rotation.z = Math.PI / 2;
      g.add(pump);
      // the cut-crystal stopper: a block with flat bevelled facets, its own piece so it can lift off
      const cap = new THREE.Group();
      const sw = 1.0, sh = 0.6, sd = 0.56, bev = 0.1, c = 0.08;
      const s = new THREE.Shape();
      const hw = sw / 2 - bev, hh = sh / 2 - bev;
      s.moveTo(-hw + c, -hh); s.lineTo(hw - c, -hh); s.lineTo(hw, -hh + c); s.lineTo(hw, hh - c);
      s.lineTo(hw - c, hh); s.lineTo(-hw + c, hh); s.lineTo(-hw, hh - c); s.lineTo(-hw, -hh + c); s.closePath();
      const sg = new THREE.ExtrudeGeometry(s, { depth: sd - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 1 });
      sg.center();
      { // simple front-facing picture coordinates, for the reflections painted inside
        const P = sg.attributes.position, uvs = [];
        for (let i = 0; i < P.count; i++) uvs.push(P.getX(i) / sw + 0.5, P.getY(i) / sh + 0.5);
        sg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      }
      addCrystal(cap, sg, H + 0.1 + sh / 2, 0.9, 0, 0, 3, false);
      const glints = add(cap, sg, new THREE.MeshBasicMaterial({ color: 0xffffff, alphaMap: crystalGlints, transparent: true,
        opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }), H + 0.1 + sh / 2);
      glints.renderOrder = 5;
      g.add(cap);
      // the gold rose, in front of the neck, facing you and a little up
      const flower = rose(1.3);
      flower.position.set(0, H + 0.02, D / 2 + 0.05);   // in front of the stopper and the glass, like the real one
      flower.rotation.x = Math.PI / 2 - 0.55;
      g.add(flower);
      add(g, new THREE.PlaneGeometry(0.8, 0.98), label('Eau de parfum', '50 ml'), 0.98, D / 2 + 0.004); // label
      g.add(shadow(2.3));
      return { g, w: W, h: 2.68, cap, pump, juice, glow, nozzle: new THREE.Vector3(0.12, H + 0.27, 0) };
    },

    // Pack of 4 small musks with gold caps
    musk() {
      const g = new THREE.Group();
      const colors = ['#f6f1e7', '#f2b3c4', '#e6bd6e', '#efe6f2'];
      colors.forEach((c, i) => {
        const x = (i - 1.5) * 0.56;
        add(g, cyl(0.165, 0.86), liquid(c), 0.6, 0, x);                // musk inside
        addGlass(g, cyl(0.21, 1.1), 0.55, 0, x);                       // glass vial, thick bottom
        add(g, cyl(0.13, 0.1), gold(0.12), 1.14, 0, x);                // collar
        add(g, cyl(0.2, 0.5), gold(0.18), 1.42, 0, x);                 // gold cap
        add(g, cyl(0.205, 0.03), gold(0.35), 1.2, 0, x);               // ring at the bottom of the cap
      });
      g.add(shadow(3));
      return { g, w: 2.1, h: 1.7 };
    },

    // Nail oil: small square glass with a black brush cap
    huile() {
      const g = new THREE.Group();
      add(g, box(0.66, 0.7, 0.66, 0.05), liquid('#e8c35a'), 0.52);
      addGlass(g, box(0.82, 0.96, 0.82, 0.1), 0.48, 0, 0, 0xfff6dc);
      add(g, cyl(0.19, 0.1), gold(), 1.0);
      add(g, cyl(0.17, 0.9), glossy(0x161616, 0.12), 1.5);
      add(g, new THREE.PlaneGeometry(0.62, 0.7), label('Huile', 'fortifiante'), 0.46, 0.412);
      g.add(shadow(1.4));
      return { g, w: 0.82, h: 1.95 };
    },

    // Pink body-butter jar
    jar() {
      const g = new THREE.Group();
      add(g, cyl(0.75, 0.78), glossy(0xf4a3bb), 0.39);                 // pink jar
      add(g, cyl(0.76, 0.05), gold(), 0.8);                            // gold ring
      add(g, cyl(0.78, 0.3), glossy(0xfbf7f2), 0.97);                  // white lid
      add(g, cyl(0.753, 0.5, true, -0.65, 1.3), label('Beurre corporel', 'Tib El Ward', true), 0.4); // label
      g.add(shadow(2));
      return { g, w: 1.56, h: 1.12 };
    },
  };

  /* ---------- a small pool of 3D views ----------
     Each bottle on screen gets its own 3D view that draws straight onto the
     page (smooth on phones: nothing is copied). Phones only allow a few 3D
     views, so there are at most POOL of them; a bottle that scrolls away
     lends its view to the next one. Until a bottle has a view, its picture shows. */
  // phones get 3 views, computers 4
  const POOL = 4;   // 4 at most (phones show 4 product bottles at once, 2 per row)
  const PR = Math.min(window.devicePixelRatio || 1, 2);
  const pool = [];
  let lost = false, drops = 0;

  function newView() {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(PR);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = (hdr ? pmrem.fromEquirectangular(hdr) : pmrem.fromScene(studio(), 0.02)).texture;   // studio reflections
    pmrem.dispose();
    const v = { renderer, env, owner: null, w: 0, h: 0 };
    // if the phone drops this view (low memory), throw it away; a new one is made next frame
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      drops++;
      (window.__diag || function () {})('a 3D view was dropped by the phone (' + drops + ')');
      const i = pool.indexOf(v);
      if (i >= 0) pool.splice(i, 1);
      if (v.owner) { v.owner.view = null; v.owner.el.classList.remove('is-3d'); }
      renderer.domElement.remove();
      if (drops > 6) giveUp();   // the phone keeps refusing: use the turning pictures
    });
    pool.push(v);
    return v;
  }

  // test once that 3D really works here
  try { newView(); } catch (e) {
    console.warn('3D not available, showing the turning pictures instead.', e);
    startFlipbooks(need3D);
    return;
  }
  (window.__diag || function () {})('3D views ready (pool of ' + POOL + ')');

  const items = [];

  function mount(el) {
    const types = el.dataset.bottle.split(',').map((s) => s.trim());
    const scene = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 5, 5); scene.add(key);
    const rim = new THREE.DirectionalLight(0xffc4d4, 1.4); rim.position.set(-4, 3, -3); scene.add(rim);
    const back = new THREE.DirectionalLight(0xffc4d4, 0); back.position.set(3, 2, -5); scene.add(back);

    // build the bottles and place them side by side
    const parts = types.map((t) => BUILD[t](el.dataset.liquid));
    const gap = 0.45;
    const totalW = parts.reduce((s, p) => s + p.w, 0) + gap * (parts.length - 1);
    const maxH = Math.max(...parts.map((p) => p.h));
    const root = new THREE.Group();
    let x = -totalW / 2;
    parts.forEach((p) => { p.g.position.x = x + p.w / 2; x += p.w + gap; root.add(p.g); });
    root.position.y = -maxH / 2;
    scene.add(root);

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    const it = { el, scene, camera, parts, view: null, w: 0, h: 0, visible: false, spinAt: -1e9, drag: 0,
      slide: el.closest('.ps-slide'), start: performance.now() + Math.random() * 4000, rim, back };

    it.fit = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      it.w = w; it.h = h;
      camera.aspect = w / h;
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const dist = Math.max((maxH * 1.6) / (2 * t), (totalW * 1.5) / (2 * t * camera.aspect));
      camera.position.set(0, maxH * 0.15, dist);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    new ResizeObserver(() => it.fit()).observe(el);

    // a full turn when its hero slide appears (hero.js sends 'spin')
    el.addEventListener('spin', () => (it.spinAt = performance.now()));

    // drag with mouse or finger to spin
    let down = false, lastX = 0;
    el.addEventListener('pointerdown', (e) => { down = true; lastX = e.clientX; });
    window.addEventListener('pointerup', () => (down = false));
    window.addEventListener('pointercancel', () => (down = false));
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      it.drag += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
    });

    // only draw when it is (nearly) on screen
    new IntersectionObserver(([en]) => { it.visible = en.isIntersecting; it.ratio = en.intersectionRatio; },
      { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] }).observe(el);

    if (el.dataset.story) makeStory(it, maxH);

    items.push(it);
    it.fit();
  }

  /* ---------- THE TRAVELLING BOTTLE ----------
     One perfume bottle floats above the whole page and follows the scroll:
     it turns, opens and sprays at the top, then flies into each section.
     story.js decides where it goes and what it does (window.__bottlePose);
     here it is drawn. Scrolling back plays everything backwards. */
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const PHONE = matchMedia('(hover: none), (max-width: 820px)').matches;

  function makeStory(it, maxH) {
    it.story = true;
    it.pr = Math.min(window.devicePixelRatio || 1, PHONE ? 1.5 : 1.75);   // full-screen: a bit lighter than the small views

    // the mist: many soft dots
    const N = PHONE ? 650 : 1100;
    const pos = new Float32Array(N * 3), alpha = new Float32Array(N), size = new Float32Array(N);
    const seed = [];
    for (let i = 0; i < N; i++) {
      const second = i >= N / 2;   // two puffs
      seed.push({ b: (second ? 0.5 : 0) + Math.random() * 0.38, th: Math.random() * Math.PI * 2,
        sp: Math.pow(Math.random(), 0.7) * 0.34, v: 0.6 + Math.random() * 0.8, s: 0.05 + Math.random() * 0.12, ph: Math.random() * 6.3 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 500 }, uColor: { value: new THREE.Color(1.0, 0.92, 0.95) } },
      vertexShader: `attribute float aAlpha; attribute float aSize; uniform float uScale; varying float vA;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uScale / -mv.z; vA = aAlpha; }`,
      fragmentShader: `uniform vec3 uColor; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA;
          gl_FragColor = vec4(uColor * a, a); }`,
      transparent: true, depthWrite: false, premultipliedAlpha: true,
    });
    const mist = new THREE.Points(geo, mat);
    mist.frustumCulled = false;
    mist.renderOrder = 5;
    it.scene.add(mist);
    it.mist = { N, pos, alpha, size, seed, geo, mat };

    // the camera never moves: story.js says where on the screen the bottle
    // goes (in pixels) and bottles.js puts it exactly there
    it.fit = () => {
      const w = it.el.clientWidth, h = it.el.clientHeight;
      if (!w || !h) return;
      it.w = w; it.h = h;
      const cam = it.camera;
      cam.aspect = w / h;
      const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      cam.position.set(0, 0, 10);
      cam.lookAt(0, 0, 0);
      cam.updateProjectionMatrix();
      it.k = (2 * 10 * tan) / h;   // 3D units per screen pixel
      mat.uniforms.uScale.value = (h * it.pr) / (2 * tan);
    };
    void maxH;
  }

  const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const Q = new THREE.Quaternion();

  function drawStory(it, now) {
    const P = window.__bottlePose;
    if (!P || !it.k) return;
    const t = (now - it.start) / 1000, idle = calm ? 0 : 1;
    const dock = calm ? 0 : (P.still || 0);   // sitting in its card: sway like the other product bottles
    const B = it.parts[0], root = B.g.parent, m = it.mist;
    const BODY = 2.68;   // bottle height in 3D units (with its cap)

    // where on the screen, and how big
    const s = Math.max(0.0001, (P.h * it.k) / BODY);
    root.scale.setScalar(s);
    root.position.set((P.cx - it.w / 2) * it.k, (it.h / 2 - P.cy) * it.k - (BODY / 2) * s, 0);

    B.g.rotation.y = P.rot + idle * Math.sin(t * 0.5) * 0.06 * (1 - dock) + dock * Math.sin(t * 0.45) * 0.5;
    B.g.rotation.z = P.tilt;
    B.g.scale.setScalar(1);
    B.g.position.y = idle * Math.sin(t * 1.1) * (0.03 + dock * 0.005);

    // the cap: lifts (open), then floats aside (away); distances come in pixels
    const px = BODY / Math.max(1, P.h);
    const open = P.open, away = P.away;
    B.cap.position.set(-away * P.capX * px, open * 0.85 + away * P.capY * px + idle * away * Math.sin(t * 1.3) * 0.05, away * 0.35);
    B.cap.rotation.set(away * 0.3, open * Math.PI * 1.25 + idle * away * Math.sin(t * 0.7) * 0.15, away * 0.45);

    // colours: the perfume inside, and a coloured light from behind (the chapter's colour)
    if (P.lr != null) {
      B.juice.material.color.setRGB(P.lr / 255, P.lg / 255, P.lb / 255, THREE.SRGBColorSpace);
      if (B.glow) B.glow.material.color.copy(B.juice.material.color);
      it.rim.color.setRGB(P.ar / 255, P.ag / 255, P.ab / 255, THREE.SRGBColorSpace);
      it.back.color.copy(it.rim.color);
      it.rim.intensity = 2.2; it.back.intensity = 2.6;
      m.mat.uniforms.uColor.value.setRGB(0.8 + P.ar / 1275, 0.8 + P.ag / 1275, 0.8 + P.ab / 1275);
    }

    const spray = P.spray;
    const bump = (c) => Math.max(0, 1 - Math.abs(spray - c) / 0.07);   // the button is pushed at each puff
    B.pump.position.y = -0.06 * Math.max(bump(0.03), bump(0.53)) * (spray > 0 ? 1 : 0);

    // mist (sized with the bottle)
    it.scene.updateMatrixWorld();
    const noz = B.g.localToWorld(V1.copy(B.nozzle));
    B.g.getWorldQuaternion(Q);
    const d0 = V2.set(1, P.sprayUp, 0.14).normalize().applyQuaternion(Q);
    U.crossVectors(d0, UP).normalize();
    W.crossVectors(U, d0).normalize();
    // no spray: the mist was already cleared, skip the work
    if (spray <= 0 && m.clear) return;
    m.clear = spray <= 0;
    for (let i = 0; i < m.N; i++) {
      const sd = m.seed[i];
      const age = (spray - sd.b) / 0.25;
      const j = i * 3;
      if (spray <= 0 || age <= 0 || age >= 1) { m.alpha[i] = 0; m.pos[j] = m.pos[j + 1] = m.pos[j + 2] = 0; continue; }
      const e = 1 - Math.pow(1 - age, 3);
      const dist = sd.v * e * 2.8 * s;
      const off = sd.sp * dist;
      const sw = idle * Math.sin(t * 1.3 + sd.ph) * 0.05 * age * s;
      const cx = Math.cos(sd.th) * off + sw, cy = Math.sin(sd.th) * off;
      m.pos[j] = noz.x + d0.x * dist + U.x * cx + W.x * cy;
      m.pos[j + 1] = noz.y + d0.y * dist + U.y * cx + W.y * cy + age * age * 0.25 * s;
      m.pos[j + 2] = noz.z + d0.z * dist + U.z * cx + W.z * cy;
      m.alpha[i] = Math.min(1, age * 8) * Math.pow(1 - age, 1.4) * 0.42;
      m.size[i] = sd.s * (0.8 + age * 5) * s;
    }
    m.geo.attributes.position.needsUpdate = true;
    m.geo.attributes.aAlpha.needsUpdate = true;
    m.geo.attributes.aSize.needsUpdate = true;
  }

  const active = (it) => it.visible && it.w && (!it.slide || it.slide.classList.contains('on'));

  // give this bottle a 3D view: a free one, a new one, or one from a bottle that is away
  function attach(it) {
    let v = pool.find((p) => !p.owner || !active(p.owner));
    if (!v && pool.length < POOL) { try { v = newView(); } catch (e) { return; } }
    if (!v) {   // all busy: take the view of the bottle that is least on screen
      const weakest = pool.reduce((a, b) => ((a.owner.ratio || 0) <= (b.owner.ratio || 0) ? a : b));
      if ((weakest.owner.ratio || 0) < (it.ratio || 0)) v = weakest;
    }
    if (!v) return;
    if (v.owner) { v.owner.view = null; v.owner.el.classList.remove('is-3d'); }
    v.owner = it;
    it.view = v;
    it.el.appendChild(v.renderer.domElement);
    it.el.classList.add('is-3d');   // hides the picture
    it.scene.environment = v.env;
  }

  function draw(it, now) {
    const v = it.view;
    const pr = it.pr || PR;
    if (v.w !== it.w || v.h !== it.h || v.pr !== pr) {
      v.w = it.w; v.h = it.h; v.pr = pr;
      v.renderer.setPixelRatio(pr);
      v.renderer.setSize(it.w, it.h, false);
    }
    if (it.story) { drawStory(it, now); v.renderer.render(it.scene, it.camera); return; }
    const t = (now - it.start) / 1000;
    // people who asked for less motion: the bottle only turns when dragged
    const k = Math.min(1, (now - it.spinAt) / 1600);
    const spin = calm ? 0 : -Math.PI * 2 * Math.pow(1 - k, 3);          // fast turn that slows down
    it.parts.forEach((p, i) => {
      p.g.rotation.y = (calm ? 0 : Math.sin(t * 0.45 + i) * 0.5) + it.drag + spin;
      p.g.position.y = calm ? 0 : Math.sin(t * 1.1 + i) * 0.035;       // floats a little
      if (window.__renderAngle != null) { p.g.rotation.y = window.__renderAngle; p.g.position.y = 0; }   // only used to make the flipbook pictures
    });
    v.renderer.render(it.scene, it.camera);
  }

  function frame(now) {
    if (lost) return;
    requestAnimationFrame(frame);
    for (const it of items) {
      if (!active(it)) continue;
      if (!it.view) attach(it);
      if (it.view) draw(it, now);
    }
  }

  // if the phone takes the 3D away, the turning pictures take over
  function giveUp() {
    if (lost) return;
    lost = true;
    (window.__diag || function () {})('3D was taken away by the phone (context lost)');
    pool.forEach((v) => v.renderer.domElement.remove());
    items.forEach((it) => it.el.classList.remove('is-3d'));
    startFlipbooks(items.map((it) => it.el));
  }

  need3D.forEach((el) => {
    try { mount(el); } catch (e) { console.warn('3D failed for', el, e); }
  });
  requestAnimationFrame(frame);
})();
