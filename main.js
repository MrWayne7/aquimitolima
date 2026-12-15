import { createTamal } from './tamal3d.js';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const WA = '573204201233';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const money = n => '$' + n.toLocaleString('es-CO');
const waLink = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

/* =========================================================
   1. TAMAL 3D — se desamarra con el scroll (ver tamal3d.js)
   ========================================================= */
const hero = document.getElementById('hero');
const canvas = document.getElementById('tamal');
const S = { open: 0, cam: 0, drop: reduced ? 0 : 1 };
let tamal = null;
try {
  tamal = createTamal(canvas, S, { reduced });
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  if (reduced) { tamal.frame(); window.addEventListener('resize', () => tamal.frame()); }
  else tamal.renderer.setAnimationLoop(() => { if (visible) tamal.frame(); });
} catch (e) {
  document.documentElement.classList.add('no-webgl');
}

/* =========================================================
   2. HERO — entrada + scroll que abre el tamal
   ========================================================= */
const steps = [...document.querySelectorAll('.hero__steps li')];
function setStep(i) { steps.forEach((li, j) => li.classList.toggle('is-on', i === j)); }

if (!reduced) {
  gsap.from('.hero__title .line > span', { yPercent: 110, duration: 1.2, ease: 'power4.out', stagger: 0.09, delay: 0.15 });
  gsap.from('.hero__copy .eyebrow, .hero__meta, .hero__steps', { opacity: 0, y: 16, duration: 1, delay: 0.7, stagger: 0.1 });
  gsap.to(S, { drop: 0, duration: 1.6, ease: 'bounce.out', delay: 0.25 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.8,
      onUpdate: self => setStep(self.progress < 0.3 ? 0 : self.progress < 0.68 ? 1 : 2),
    },
  });
  tl.to(S, { cam: 1, duration: 1 }, 0)
    .to(S, { open: 1, duration: 0.8 }, 0.06)
    .to('.hero__copy', { opacity: 0, y: -60, duration: 0.22 }, 0.04)
    .to('.hero__scroll', { opacity: 0, duration: 0.1 }, 0.02);
}

/* =========================================================
   3. NAV, REVEALS, CONTADOR, MARQUEE
   ========================================================= */
const nav = document.getElementById('nav');
ScrollTrigger.create({
  trigger: hero, start: 'bottom top+=80', end: 'max',
  onToggle: self => nav.classList.toggle('is-solid', self.isActive),
});

if (!reduced) {
  gsap.utils.toArray('.reveal').forEach(el => {
    gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  gsap.from('.foot__big', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '.foot', start: 'top 85%' } });
}

const counter = document.querySelector('[data-count]');
const runCount = () => {
  const end = +counter.dataset.count;
  if (reduced) { counter.textContent = end; return; }
  const o = { v: 0 };
  gsap.to(o, { v: end, duration: 2, ease: 'power2.out', onUpdate: () => { counter.textContent = Math.round(o.v); } });
};
ScrollTrigger.create({ trigger: '.since', start: 'top 75%', once: true, onEnter: runCount });

/* =========================================================
   4. MENÚ + PEDIDO POR WHATSAPP
   ========================================================= */
const MENU = [
  { id: 't-peq', cat: 'tamales', name: 'Tamal pequeño', desc: 'Pollo, huevo, tocino y zanahoria.', price: 5800, img: 'tamal-detalle' },
  { id: 't-pol', cat: 'tamales', name: 'Tamal solo pollo', desc: 'Porción de pollo y zanahoria.', price: 6800, img: 'tamal-solo-pollo' },
  { id: 't-med', cat: 'tamales', name: 'Tamal mediano', desc: 'Pollo, huevo, tocino y zanahoria.', price: 7500, img: 'tamal-mediano' },
  { id: 't-gra', cat: 'tamales', name: 'Tamal grande', tag: 'Con costilla', desc: 'Costilla de cerdo, colombina de pollo, huevo, tocino y zanahoria.', price: 11000, img: 'tamal-grande' },
  { id: 'l-med', cat: 'lechona', name: 'Plato de lechona mediano', desc: 'Unos 240 gramos.', price: 14000, img: 'lechona-plato' },
  { id: 'l-gra', cat: 'lechona', name: 'Plato de lechona grande', desc: 'Unos 440 gramos.', price: 23000, img: 'lechona-arepa' },
  { id: 'x-peq', cat: 'lechoniado', name: 'Lechoniado pequeño', desc: 'Tamal y lechona en la misma hoja.', price: 15000, img: 'lechoniado' },
  { id: 'x-med', cat: 'lechoniado', name: 'Lechoniado mediano', desc: 'Tamal y lechona en la misma hoja.', price: 16500, img: 'lechoniado' },
  { id: 'x-gra', cat: 'lechoniado', name: 'Lechoniado grande', desc: 'Tamal y lechona en la misma hoja.', price: 20000, img: 'lechoniado' },
];
const cart = {};
const list = document.getElementById('menu-list');
const cartEl = document.getElementById('cart');

function renderMenu(cat) {
  list.innerHTML = MENU.filter(i => i.cat === cat).map(i => `
    <article class="item item--photo" data-id="${i.id}">
      <div class="item__ph"><img src="img/${i.img}.webp" alt="" loading="lazy" onerror="this.parentNode.classList.add('img-missing')"></div>
      <div class="item__info">
        <h3 class="item__name">${i.name}${i.tag ? `<small>${i.tag}</small>` : ''}</h3>
        <p class="item__desc">${i.desc}</p>
      </div>
      <span class="item__price">${money(i.price)}</span>
      <div class="qty ${cart[i.id] ? '' : 'is-zero'}">
        <button data-op="sub" aria-label="Quitar ${i.name}">−</button>
        <output aria-label="Cantidad">${cart[i.id] || 0}</output>
        <button data-op="add" aria-label="Agregar ${i.name}">+</button>
      </div>
    </article>`).join('');
  if (!reduced) gsap.from(list.children, { y: 24, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' });
}

function updateCart() {
  const lines = MENU.filter(i => cart[i.id]);
  const count = lines.reduce((s, i) => s + cart[i.id], 0);
  const total = lines.reduce((s, i) => s + cart[i.id] * i.price, 0);
  cartEl.hidden = count === 0;
  document.getElementById('cart-count').textContent = `${count} ${count === 1 ? 'producto' : 'productos'}`;
  document.getElementById('cart-total').textContent = money(total);
  const msg = [
    'Hola, Aquí mi Tolima. Quiero hacer este pedido:',
    ...lines.map(i => `• ${cart[i.id]} × ${i.name} (${money(i.price * cart[i.id])})`),
    `Total: ${money(total)}`,
    '',
    '¿Domicilio o recojo en sede?: ',
    'Dirección: ',
  ].join('\n');
  document.getElementById('cart-send').href = waLink(msg);
}

list.addEventListener('click', e => {
  const btn = e.target.closest('button[data-op]');
  if (!btn) return;
  const row = btn.closest('.item');
  const id = row.dataset.id;
  cart[id] = Math.max(0, (cart[id] || 0) + (btn.dataset.op === 'add' ? 1 : -1));
  row.querySelector('output').textContent = cart[id];
  row.querySelector('.qty').classList.toggle('is-zero', !cart[id]);
  if (!reduced && btn.dataset.op === 'add') gsap.fromTo(cartEl, { scale: 0.96 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', clearProps: 'scale' });
  updateCart();
});

document.querySelectorAll('.menu__tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.menu__tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  renderMenu(b.dataset.tab);
}));
renderMenu('tamales');

/* =========================================================
   5. CALCULADORA DE LECHONA
   ========================================================= */
const SIZES = [
  [20, 'Cajín'], [30, 'Cajín'], [40, 'Cajín'],
  [50, 'Lechona'], [60, 'Lechona'], [70, 'Lechona'], [80, 'Lechona'],
  [100, 'Lechona'], [120, 'Lechona'], [150, 'Lechona'], [200, 'Lechona'],
];
const range = document.getElementById('guests');
function updateCalc() {
  const g = +range.value;
  const [n, kind] = SIZES.find(([n]) => n >= g);
  document.getElementById('guests-out').textContent = g;
  document.getElementById('calc-pick').textContent = `${kind} × ${n} platos`;
  document.getElementById('calc-note').textContent = n === g ? 'Justo para tu grupo.' : `Quedan ${n - g} platos para repetir.`;
  range.style.setProperty('--fill', `${((g - range.min) / (range.max - range.min)) * 100}%`);
  document.getElementById('calc-cta').href = waLink(
    `Hola, Aquí mi Tolima. Quiero cotizar lechona para un evento de ${g} personas.\nMe interesa: ${kind} × ${n} platos.\nFecha: \nBarrio: `
  );
}
range.addEventListener('input', updateCalc);
updateCalc();

/* =========================================================
   6. SEDES + "ABIERTO AHORA" (hora de Bogotá)
   ========================================================= */
const FESTIVOS = new Set([
  '2026-12-08', '2026-12-25',
  '2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01', '2027-05-10', '2027-05-31',
  '2027-06-07', '2027-07-05', '2027-07-20', '2027-08-07', '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15',
  '2027-12-08', '2027-12-25',
]);
const SEDES = [
  { name: 'Cantalejo', addr: 'Carrera 56 #160-67, esquina', days: [6, 0], open: 7, close: 13, label: 'Sábados, domingos y festivos' },
  { name: 'Fábrica Suba', addr: 'Carrera 99a #158-21', days: [6, 0], open: 7, close: 13, label: 'Sábados, domingos y festivos' },
  { name: 'Villa del Prado', addr: 'Carrera 49b #170-62', days: [5, 6, 0], open: 7, close: 15, label: 'Viernes a domingo y festivos', december: { open: 7, close: 21 } },
];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const hourTxt = h => (h === 12 ? '12 m.' : h < 12 ? `${h} a. m.` : `${h - 12} p. m.`);

function bogotaNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute));
}
const iso = d => d.toISOString().slice(0, 10);

function schedule(sede, d) {
  if (sede.december && d.getUTCMonth() === 11) return sede.december;
  const ok = sede.days.includes(d.getUTCDay()) || FESTIVOS.has(iso(d));
  return ok ? { open: sede.open, close: sede.close } : null;
}

function status(sede) {
  const now = bogotaNow();
  const h = now.getUTCHours() + now.getUTCMinutes() / 60;
  const today = schedule(sede, now);
  if (today && h >= today.open && h < today.close) return { open: true, txt: `Abierto · cierra a las ${hourTxt(today.close)}` };
  for (let i = 0; i < 9; i++) {
    const d = new Date(now.getTime() + i * 864e5);
    const s = schedule(sede, d);
    if (!s || (i === 0 && h >= s.open)) continue;
    const when = i === 0 ? 'hoy' : i === 1 ? 'mañana' : `el ${DIAS[d.getUTCDay()]}`;
    return { open: false, txt: `Cerrado · abre ${when} a las ${hourTxt(s.open)}` };
  }
  return { open: false, txt: 'Cerrado' };
}

function renderSedes() {
  const isDec = bogotaNow().getUTCMonth() === 11;
  document.getElementById('dec-notice').hidden = !isDec;
  document.getElementById('sedes-list').innerHTML = SEDES.map(s => {
    const st = status(s);
    const dec = isDec && s.december;
    const hours = dec ? `${hourTxt(s.december.open)} – ${hourTxt(s.december.close)}` : `${hourTxt(s.open)} – ${hourTxt(s.close)}`;
    const q = encodeURIComponent(`${s.addr.replace(', esquina', '')}, Bogotá`);
    return `
      <article class="sede reveal-sede">
        <div>
          <h3 class="sede__name">${s.name}</h3>
          <p class="sede__addr">${s.addr}</p>
        </div>
        <div class="sede__hours">
          <b>${hours}</b>${dec ? 'Todos los días de diciembre' : s.label}
          <div class="status ${st.open ? 'is-open' : ''}"><i></i>${st.txt}</div>
        </div>
        <a class="sede__map" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Cómo llegar ↗</a>
      </article>`;
  }).join('');
  if (!reduced) {
    gsap.from('.reveal-sede', { y: 40, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '#sedes-list', start: 'top 85%' } });
  }
}
renderSedes();
setInterval(() => document.querySelectorAll('.status').forEach((el, i) => {
  const st = status(SEDES[i]);
  el.classList.toggle('is-open', st.open);
  el.lastChild.textContent = st.txt;
}), 60000);

/* =========================================================
   7. GALERÍA horizontal (desktop) + fotos faltantes
   ========================================================= */
document.querySelectorAll('.ph img').forEach(img => img.addEventListener('error', () => img.parentNode.classList.add('img-missing')));
const track = document.getElementById('gallery-track');
ScrollTrigger.matchMedia({
  '(min-width: 861px)': () => {
    if (reduced) return;
    const dist = () => track.scrollWidth - window.innerWidth;
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.gallery', start: 'top top', end: () => '+=' + dist(), pin: '.gallery__pin', scrub: 0.6, invalidateOnRefresh: true },
    });
    gsap.utils.toArray('.ph img').forEach(img => gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: '.gallery', start: 'top top', end: () => '+=' + dist(), scrub: true } }));
  },
});

/* =========================================================
   8. NAVIDAD, COMBOS, NEGOCIOS
   ========================================================= */
{
  const now = bogotaNow();
  const m = now.getUTCMonth(), d = now.getUTCDate();
  const isXmas = m === 11 || (m === 0 && d <= 6);
  document.getElementById('navidad').hidden = !isXmas;
  document.getElementById('xmas-cta').href = waLink('Hola, Aquí mi Tolima. Quiero agendar un pedido para Navidad.\nFecha: \nTamales: \nLechona (personas): \nBarrio: ');
  document.getElementById('combo-cta').href = waLink('Hola, Aquí mi Tolima. ¿Qué combos tienen disponibles y a qué precio?');
  document.getElementById('b2b-cta').href = waLink('Hola, Aquí mi Tolima. Tengo un negocio y me interesa vender sus tamales.\nNegocio: \nBarrio: \nCantidad aproximada por semana: ');
}

window.addEventListener('load', () => ScrollTrigger.refresh());
