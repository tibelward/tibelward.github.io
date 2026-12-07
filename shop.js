/* ==========================================================
   THE SHOP: tap a product in the collection → a panel shows every
   version of it (each perfume, each musk, each balm...) with its price
   and an "Acheter" button that opens WhatsApp with the order written.

   TO CHANGE A PRICE: edit price: '00 DT' below (e.g. price: '59 DT').
   TO ADD A VERSION: copy one { ... } line inside items and change it.
     photo = the REAL photo, in images/real/ (shown big). Without a photo, the 3D picture is shown big.
     pic   = the 3D picture in images/products/ (without .png): small, floating in the corner
     color = colour of the little dot
     order = what the WhatsApp message says the customer wants
   ========================================================== */
(() => {
  const WHATSAPP = '21627326230';   // +216 27 326 230

  const PRODUCTS = {
    parfum: {
      title: 'Eau de parfum',
      sub: 'Flacon 50 ml · vaporisateur · rose en satin nouée au col',
      items: [
        { pic: 'parfum-freska', photo: 'real/parfum-freska.jpg', name: 'Freska', order: 'Eau de parfum Freska (50 ml)', color: '#f29bb8', shade: 'Rose', details: 'Eau de parfum · 50 ml', price: '00 DT' },
        { pic: 'parfum-elyse', name: 'Élyse', order: 'Eau de parfum Élyse (50 ml)', color: '#f6e08e', shade: 'Jaune clair', details: 'Eau de parfum · 50 ml', price: '00 DT' },
        { pic: 'parfum-floria', name: 'Floria', order: 'Eau de parfum Floria (50 ml)', color: '#e2a31a', shade: 'Jaune foncé', details: 'Eau de parfum · 50 ml', price: '00 DT' },
        { pic: 'parfum-vanilla', name: 'Vanilla', order: 'Eau de parfum Vanilla (50 ml)', color: '#f1cd45', shade: 'Tout en jaune, étiquette comprise', details: 'Eau de parfum · 50 ml', price: '00 DT' },
      ],
    },
    musk: {
      title: 'Musks',
      sub: 'Une harmonie de senteurs raffinées · format pratique à emporter partout',
      items: [
        { pic: 'musk-pack', photo: 'real/musk-pack.jpg', name: 'Pack Musks', order: 'Pack Musks (les 4 musks)', color: '#d9b35b', shade: 'Les 4 musks', details: 'Blanc, Grenadine, Vanille et Pawder dans un coffret, idéal à offrir', price: '00 DT', wide: true },
        { pic: 'musk-blanc', photo: 'real/musk-blanc.jpg', name: 'Musk Blanc', order: 'Musk Blanc (3 ml)', color: '#f6f3ee', shade: 'Blanc', details: 'Musk · 3 ml', price: '00 DT' },
        { pic: 'musk-grenadine', photo: 'real/musk-grenadine.jpg', name: 'Musk Grenadine', order: 'Musk Grenadine (3 ml)', color: '#e98a9c', shade: 'Rose grenadine', details: 'Musk · 3 ml', price: '00 DT' },
        { pic: 'musk-vanille', photo: 'real/musk-vanille.jpg', name: 'Musk Vanille', order: 'Musk Vanille (3 ml)', color: '#efe2c2', shade: 'Crème', details: 'Musk · 3 ml', price: '00 DT' },
        { pic: 'musk-pawder', photo: 'real/musk-pawder.jpg', name: 'Musk Pawder', order: 'Musk Pawder (3 ml)', color: '#46b8e4', shade: 'Bleu', details: 'Musk · 3 ml', price: '00 DT' },
      ],
    },
    huile: {
      title: 'Huile fortifiante',
      sub: 'Pour ongles',
      items: [
        { pic: 'huile', photo: 'real/huile.jpg', name: 'Huile fortifiante pour ongles', color: '#e8c35a', shade: 'Huile dorée · pinceau', details: 'Pour allonger et fortifier les ongles, en deux semaines', price: '00 DT' },
      ],
    },
    baume: {
      title: 'Baume déodorant',
      sub: 'Peaux sensibles · 100 % d’origine naturelle · sans sels d’aluminium',
      items: [
        { pic: 'baume-rose', photo: 'real/baume-rose.jpg', name: 'Rose', order: 'Baume déodorant Rose', color: '#e2407a', shade: 'Rose', details: 'Baume déodorant', price: '00 DT', wide: true },
        { pic: 'baume-grenade', photo: 'real/baume-grenade.jpg', name: 'Musk Grenade', order: 'Baume déodorant Musk Grenade', color: '#b8264f', shade: 'Grenade', details: 'Baume déodorant', price: '00 DT', wide: true },
        { pic: 'baume-fruits', photo: 'real/baume-fruits.jpg', name: 'Fruits de bois', order: 'Baume déodorant Fruits de bois', color: '#8e2f7a', shade: 'Fruits rouges', details: 'Baume déodorant', price: '00 DT', wide: true },
        { pic: 'baume-vanille', photo: 'real/baume-vanille.jpg', name: 'Vanille', order: 'Baume déodorant Vanille', color: '#e8a15f', shade: 'Vanille', details: 'Baume déodorant', price: '00 DT', wide: true },
      ],
    },
  };

  const wa = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  window.__whatsapp = wa;

  // the panel (built once)
  const dlg = document.createElement('dialog');
  dlg.className = 'shop';
  dlg.setAttribute('aria-labelledby', 'shop-title');
  dlg.innerHTML = `
    <div class="shop-in">
      <div class="shop-head">
        <div>
          <p class="kicker">La collection</p>
          <h2 id="shop-title" class="mid"></h2>
          <p class="shop-sub"></p>
        </div>
        <button type="button" class="shop-x" aria-label="Fermer">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <ul class="variants"></ul>
      <p class="shop-note">Commande sur WhatsApp · Livraison partout en Tunisie</p>
    </div>`;
  document.body.appendChild(dlg);
  const titleEl = dlg.querySelector('h2'), subEl = dlg.querySelector('.shop-sub'), list = dlg.querySelector('.variants');
  const modal = typeof dlg.showModal === 'function';
  let opener = null;

  function open(key, from) {
    const P = PRODUCTS[key]; if (!P) return;
    opener = from || document.activeElement;
    titleEl.textContent = P.title;
    subEl.textContent = P.sub;
    list.className = 'variants n' + P.items.length;
    list.innerHTML = '';
    P.items.forEach((it) => {
      const li = document.createElement('li');
      li.className = 'variant' + (it.wide ? ' wide' : '');
      li.style.setProperty('--c', it.color);
      const full = it.order || it.name;
      li.innerHTML = `
        ${it.photo ? `<div class="v-pic has-photo">
          <img class="v-bg" src="images/${it.photo}?v=1" alt="" aria-hidden="true" loading="lazy" decoding="async">
          <img class="v-main" src="images/${it.photo}?v=1" alt="${it.name}" loading="lazy" decoding="async">
          <img class="v-3d" src="images/products/${it.pic}.png?v=1" alt="" aria-hidden="true" loading="lazy" decoding="async">
        </div>` : `<div class="v-pic"><img class="v-main" src="images/products/${it.pic}.png?v=1" alt="${it.name}" loading="lazy" decoding="async"></div>`}
        <div class="v-tx">
          <h3 translate="no">${it.name}</h3>
          <p class="v-shade"><i></i>${it.shade}</p>
          <p class="v-det">${it.details}</p>
          <div class="v-foot">
            <span class="price">${it.price}</span>
            <a class="pill v-buy" href="${wa(`Bonjour Tib El Ward, je souhaite commander : ${full}. Merci !`)}" target="_blank" rel="noopener" aria-label="Acheter ${it.name} sur WhatsApp">Acheter</a>
          </div>
        </div>`;
      list.appendChild(li);
    });
    list.scrollTop = 0;
    document.documentElement.classList.add('shop-open');
    if (modal) dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.querySelector('.shop-in').scrollTop = 0;
    dlg.querySelector('.shop-x').focus({ preventScroll: true });
  }

  function close() {
    if (!dlg.open) return;
    dlg.classList.add('closing');
    setTimeout(() => {
      dlg.classList.remove('closing');
      if (modal) dlg.close(); else dlg.removeAttribute('open');
    }, 220);
  }
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('shop-open');
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });   // Esc key
  dlg.querySelector('.shop-x').addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });   // tap outside the panel

  // the collection: a tap on a card opens its panel (a drag that turns the bottle does not)
  document.querySelectorAll('.product[data-product]').forEach((card) => {
    const key = card.dataset.product;
    let x0 = 0, y0 = 0;
    card.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
    card.addEventListener('click', (e) => {
      if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10 && e.detail) return;   // it was a drag
      e.preventDefault();
      open(key, card.querySelector('.product-cta'));
    });
  });
  // any other button with data-open="parfum" etc.
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); open(b.dataset.open, b); }));
})();
