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
const FLIP_SIZE = { parfum: [356, 480], musk: [560, 403], huile: [300, 480], jar: [560, 399], about: [560, 371] };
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
        const url = `images/renders/${name}-spin.webp?v=34`;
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
  let THREE, RoundedBoxGeometry;
  const v = new URL('vendor/', document.currentScript ? document.currentScript.src : location.href);
  try {
    THREE = await import(new URL('three.module.js', v).href);
    ({ RoundedBoxGeometry } = await import(new URL('RoundedBoxGeometry.js', v).href));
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

  /* ---------- the white label with the brand logo ---------- */
  function label(name, sub, wide, bg = '#fbf7f2', ink = '#a8325e') {
    const c = document.createElement('canvas');
    c.width = wide ? 900 : 512;
    c.height = wide ? 500 : 640;
    const g = c.getContext('2d');
    const W = c.width, H = c.height;
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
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
    g.fillStyle = ink;
    g.font = `italic ${wide ? 56 : 46}px Georgia, serif`;
    g.fillText(name, W / 2, H * 0.75);
    g.fillStyle = '#8a7078';
    g.font = `${wide ? 30 : 26}px Georgia, serif`;
    g.fillText(sub, W / 2, H * 0.86);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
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

  /* ---------- the satin ribbon rose at the neck of the perfume ----------
     Petal by petal: soft cupped petals in rings that open more and more
     around a tight bud, all in one piece (one draw). Cream-champagne satin,
     darker deep inside between the petals. */
  const satin = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) { g.fillStyle = `rgba(255,255,255,${0.12 + Math.random() * 0.12})`; g.fillRect(0, i, 128, 1); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.15})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
    return new THREE.MeshPhysicalMaterial({
      color: 0xc4a776, metalness: 0.28, roughness: 0.48, bumpMap: t, bumpScale: 0.7,
      sheen: 1, sheenColor: new THREE.Color(0xe9d3a6), sheenRoughness: 0.38,
      vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.85,
    });
  })();

  function petal(a0, span, r, h, t0, t1, y0, seed, pos, col, idx, uv) {
    const NU = 14, NV = 12, base = pos.length / 3;
    for (let j = 0; j <= NV; j++) {
      for (let i = 0; i <= NU; i++) {
        const u = (i / NU) * 2 - 1;
        const vv = (j / NV) * (1 - 0.36 * u * u);                      // round top edge
        let rho = r, y = y0;
        const steps = 10, dl = (vv * h) / steps;
        for (let k = 0; k < steps; k++) {
          const tt = t0 + (t1 - t0) * Math.pow((k + 0.5) / steps * vv, 1.5);
          rho += Math.sin(tt) * dl; y += Math.cos(tt) * dl;
        }
        rho += 0.006 * Math.sin(u * 4 + seed) * vv + 0.004 * Math.sin(vv * 9 + seed);   // fabric ripples
        const w = 0.5 + 0.5 * Math.sin(Math.min(1, vv * 2.2) * Math.PI / 2);          // narrow at the base
        const th = a0 + u * (span / 2) * w;
        pos.push(Math.sin(th) * rho, y, Math.cos(th) * rho);
        const shade = 0.24 + 0.76 * Math.pow(vv, 0.85);                // dark inside, light at the edges
        col.push(shade, shade * 0.96, shade * 0.88);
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
    const rings = [
      { n: 2, r: 0.01, h: 0.13, span: 3.7, t0: -0.28, t1: -0.05 },
      { n: 3, r: 0.03, h: 0.16, span: 2.9, t0: -0.18, t1: 0.12 },
      { n: 4, r: 0.055, h: 0.18, span: 2.3, t0: -0.06, t1: 0.42 },
      { n: 5, r: 0.08, h: 0.19, span: 2.0, t0: 0.08, t1: 0.72 },
      { n: 5, r: 0.105, h: 0.19, span: 2.1, t0: 0.28, t1: 0.98 },
      { n: 6, r: 0.13, h: 0.17, span: 1.8, t0: 0.52, t1: 1.22 },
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
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    R.add(new THREE.Mesh(geo, satin));
    const budGeo = new THREE.SphereGeometry(0.03, 16, 12);
    budGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(budGeo.attributes.position.count * 3).fill(0.4), 3));
    const bud = new THREE.Mesh(budGeo, satin);   // closes the heart of the rose
    bud.position.y = 0.05; bud.scale.set(1, 1.4, 1);
    R.add(bud);
    // a padded satin heart inside the cup, so nothing behind shows between the petals
    const fillGeo = new THREE.SphereGeometry(0.15, 24, 12);
    fillGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(fillGeo.attributes.position.count * 3).fill(0.3), 3));
    const fill = new THREE.Mesh(fillGeo, satin);
    fill.position.y = -0.03; fill.scale.set(1, 0.4, 1);
    R.add(fill);
    R.scale.setScalar(size);
    return R;
  }

  /* ---------- the bottles (every bottle stands on y = 0) ---------- */
  const BUILD = {
    // Main perfume: rectangular glass with a thick base and a square gold cap
    parfum(color = '#e9b44c', o = {}) {
      const g = new THREE.Group();
      const juice = add(g, box(1.22, 1.42, 0.52, 0.05), liquid(color), 0.98);   // perfume (above the thick glass base)
      addGlass(g, box(1.42, 1.82, 0.74, 0.12), 0.91, 0, 0, o.glass ? new THREE.Color(o.glass).getHex() : 0xfff4e0);  // glass, with a thick base
      add(g, cyl(0.025, 1.55), glossy(0xf5f0ea, 0.4), 1.05);           // thin tube inside
      add(g, cyl(0.17, 0.1), gold(0.12), 1.86);                        // gold collar
      add(g, cyl(0.13, 0.24), gold(0.2), 2.0);                        // neck (long, the rose is tied around it)
      // the spray pump, hidden under the cap until the cap comes off
      const pump = new THREE.Group();
      add(pump, cyl(0.06, 0.12), gold(0.16), 2.17);                    // stem
      add(pump, cyl(0.11, 0.13), gold(0.1), 2.28);                     // push button
      const hole = add(pump, cyl(0.03, 0.03), glossy(0x1a1012, 0.3), 2.29, 0, 0.11);   // nozzle hole (faces right)
      hole.rotation.z = Math.PI / 2;
      g.add(pump);
      // the cap is its own piece so it can lift off
      const cap = new THREE.Group();
      add(cap, box(0.78, 0.36, 0.64, 0.07), gold(0.14), 2.335);        // flat wide gold cap
      add(cap, box(0.8, 0.05, 0.66, 0.02), gold(0.3), 2.13);           // thin ring under the cap
      // the hole under the cap, where it sits on the pump (seen once the cap is off)
      const socket = add(cap, new THREE.CircleGeometry(0.15, 40), new THREE.MeshBasicMaterial({ color: 0x070405 }), 2.103);
      socket.rotation.x = Math.PI / 2;   // faces down
      const lip = add(cap, new THREE.TorusGeometry(0.155, 0.014, 10, 40), gold(0.15), 2.104);
      lip.rotation.x = Math.PI / 2;
      add(cap, cyl(0.15, 0.1, true), new THREE.MeshStandardMaterial({ color: 0x1a1010, roughness: 0.6, side: THREE.BackSide }), 2.15);   // inside wall of the hole
      g.add(cap);
      // the satin rose is tied around the neck with a ribbon; it hangs in front and swings (see drawStory)
      const tint = (geo, v) => { geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count * 3).fill(v), 3)); return geo; };
      add(g, tint(new THREE.CylinderGeometry(0.142, 0.142, 0.06, 40, 1, true), 0.8), satin, 2.06);   // ribbon around the neck
      const hang = new THREE.Group();
      hang.position.set(0, 2.06, 0.15);
      g.add(hang);
      const tail = add(hang, tint(box(0.07, 0.3, 0.014, 0.006), 0.75), satin, -0.07, 0.13);   // ribbon from the knot to the rose
      tail.rotation.x = -1.08;
      const flower = rose(1.38);
      flower.position.set(0, -0.14, 0.26);
      flower.rotation.x = Math.PI / 2 - 0.5;
      hang.add(flower);
      const lbl = add(g, new THREE.PlaneGeometry(0.78, 0.98), label(o.name || 'Eau de parfum', o.name ? 'Eau de parfum · 50 ml' : '50 ml', false, o.labelbg, o.labelink), 0.95, 0.372); // label
      g.add(shadow(2.2));
      return { g, w: 1.42, h: 2.68, cap, hang, pump, juice, lbl, nozzle: new THREE.Vector3(0.13, 2.29, 0) };
    },

    // Pack of 4 small musks with gold caps
    musk(color, o = {}) {
      const g = new THREE.Group();
      // the real pack, as on the brand's poster: Musk Powder (blue), Musk Vanille (yellow), Grenade (red), Tahara (pale pink). One vial alone with data-single.
      const colors = o.single ? [color] : ['#1f63e6', '#f2c12e', '#e0261c', '#f1cfe4'];
      colors.forEach((c, i) => {
        const x = (i - (colors.length - 1) / 2) * 0.56;
        add(g, cyl(0.165, 0.86), liquid(c), 0.6, 0, x);                // musk inside
        addGlass(g, cyl(0.21, 1.1), 0.55, 0, x);                       // glass vial, thick bottom
        add(g, cyl(0.13, 0.1), gold(0.12), 1.14, 0, x);                // collar
        add(g, cyl(0.2, 0.5), gold(0.18), 1.42, 0, x);                 // gold cap
        add(g, cyl(0.205, 0.03), gold(0.35), 1.2, 0, x);               // ring at the bottom of the cap
      });
      if (o.single) add(g, cyl(0.2105, 0.42, true, -0.9, 1.8), label('Musk', o.name || '3 ml', false, '#fbf7f2', '#6b4a2a'), 0.55);   // small label
      g.add(shadow(o.single ? 1.1 : 3));
      return { g, w: o.single ? 0.42 : 2.1, h: 1.7 };
    },

    // Nail oil: small square glass with a black brush cap
    huile() {
      const g = new THREE.Group();
      add(g, box(0.66, 0.7, 0.66, 0.05), liquid('#e8c35a'), 0.52);
      addGlass(g, box(0.82, 0.96, 0.82, 0.1), 0.48, 0, 0, 0xfff6dc);
      add(g, cyl(0.19, 0.1), gold(), 1.0);
      add(g, cyl(0.17, 0.9), glossy(0x161616, 0.12), 1.5);
      add(g, new THREE.PlaneGeometry(0.62, 0.7), label('Huile fortifiante', 'pour ongles'), 0.46, 0.412);
      g.add(shadow(1.4));
      return { g, w: 0.82, h: 1.95 };
    },

    // Pink body-butter jar
    jar(color, o = {}) {
      const g = new THREE.Group();
      const body = new THREE.Color(color || '#e0457b');
      add(g, cyl(0.75, 0.78), glossy(body.getHex()), 0.39);            // coloured jar (the scent's colour)
      add(g, cyl(0.76, 0.05), gold(), 0.8);                            // gold ring
      add(g, cyl(0.78, 0.3), glossy(0xfbf7f2), 0.97);                  // white lid
      add(g, cyl(0.753, 0.5, true, -0.65, 1.3), label('Baume déodorant', o.name || 'Peaux sensibles', true, '#fbf7f2', '#' + body.getHexString()), 0.4); // label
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
    const env = pmrem.fromScene(studio(), 0.02).texture;   // studio reflections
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
    const parts = types.map((t) => BUILD[t](el.dataset.liquid, el.dataset));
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

  const HV = new THREE.Vector3(), HQ = new THREE.Quaternion(), HD = new THREE.Vector3(), HG = new THREE.Vector3();
  function swingRose(B, it, now, s, calm) {
    const h = B.hang, st = it.swing || (it.swing = { ax: 0, az: 0, vx: 0, vz: 0, p: null, v: new THREE.Vector3(), last: now });
    const dt = Math.min(0.05, Math.max(0.001, (now - st.last) / 1000)); st.last = now;
    it.scene.updateMatrixWorld();
    h.parent.localToWorld(HV.copy(h.position)).divideScalar(s);   // where the knot is, in bottle units
    const acc = HD.set(0, 0, 0);
    if (st.p) {
      const v = st.p.sub(HV).multiplyScalar(-1 / dt);             // velocity
      acc.copy(v).sub(st.v).divideScalar(dt);                     // acceleration
      st.v.copy(v);
    }
    st.p = HV.clone();
    acc.clampLength(0, 25);
    // "down" as felt by the rose: gravity minus the knot's acceleration, in the cap's own axes
    h.parent.getWorldQuaternion(HQ).invert();
    const d = acc.multiplyScalar(-0.035).add(HG.set(0, -1, 0)).applyQuaternion(HQ);
    let tx = -Math.atan2(d.z, -d.y) * 0.85, tz = Math.atan2(d.x, -d.y) * 0.85;   // the ribbon is a bit stiff
    // the rose can't swing back into the neck and the glass
    const back = 0.04;
    tx = Math.min(back, Math.max(-1.1, tx)); tz = Math.max(-1.1, Math.min(1.1, tz));
    if (calm) { st.ax = tx; st.az = tz; st.vx = st.vz = 0; }
    else {
      const K = 55, C = 3.2, n = 4, ds = dt / n;                  // springy, settles after a few swings
      for (let i = 0; i < n; i++) {
        st.vx += (K * (tx - st.ax) - C * st.vx) * ds; st.ax += st.vx * ds;
        st.vz += (K * (tz - st.az) - C * st.vz) * ds; st.az += st.vz * ds;
      }
      st.ax = Math.min(back, st.ax);
    }
    h.rotation.set(st.ax, 0, st.az);
  }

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

    // the rose on its ribbon: a little pendulum. Gravity pulls it down, the bottle's moves throw it about.
    if (B.hang) swingRose(B, it, now, s, calm);

    // colours: the perfume inside, and a coloured light from behind (the chapter's colour)
    if (P.lr != null) {
      B.juice.material.color.setRGB(P.lr / 255, P.lg / 255, P.lb / 255, THREE.SRGBColorSpace);
      if (B.lbl) B.lbl.material.color.setRGB(1, 1 - 0.1 * (P.lab || 0), 1 - 0.62 * (P.lab || 0));   // Vanilla: the label turns yellow too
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
