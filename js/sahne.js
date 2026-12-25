import { h, svg } from './h.js';

const KANAT = 'M0-12C4-22 7-25 9-31L15-22C36-44 68-46 100-28C84-22 78-10 78 4C66-6 54-4 47 8C38-2 24 0 16 12L0 32Z';
// Köy katmanı hafif saydamdır, güneş ve ay tepe çizgisinin altında kesilir.
const GOKYUZU = 'M0 0H1080V730H1000L930 668L890 652L830 645L770 652L720 672L660 722L600 745H0Z';
const PENCERELER = [[383, 748, 26, 46], [713, 752, 20, 58], [124, 848, 28, 76], [911, 833, 31, 81]];

const yarasa = (sinif) => `<g class="yarasa ${sinif}"><g class="govde"><path class="kanat" d="${KANAT}"/><g transform="scale(-1 1)"><path class="kanat" d="${KANAT}"/></g></g></g>`;

function katmanlar(zaman, icerik, kadraj = '0 0 1080 1240', hiza = 'xMidYMax') {
  return `<svg class="${zaman}" viewBox="${kadraj}" preserveAspectRatio="${hiza} slice">
<clipPath id="gokyuzu-${zaman}"><path d="${GOKYUZU}"/></clipPath>
<image href="gorsel/gok-${zaman}.webp" width="1080" height="1240"/>
<g clip-path="url(#gokyuzu-${zaman})"><image class="ay" href="gorsel/ay-${zaman}.webp" x="560" y="90" width="420" height="420"/></g>
<image href="gorsel/koy-${zaman}.webp" width="1080" height="1240"/>${icerik}</svg>`;
}

const isiklar = PENCERELER.map(([x, y, g, b], i) =>
  `<rect class="isik i${i}" x="${x}" y="${y}" width="${g}" height="${b}"/>`).join('');

const duman = [[237, 628], [384, 656]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 1, 2].map((i) =>
  `<path class="duman d${i}" d="M0 0C20-14-16-28 2-46S-12-76 8-92"/>`).join('')}</g>`).join('');

export function gunduzSahnesi() {
  return h('div.sahne', { 'aria-hidden': 'true' }, svg(katmanlar('gunduz', duman + yarasa('asili'))));
}

// Menüde kadraj köye iner, güneş tepenin ardından doğar.
export function menuSahnesi() {
  return h('div.sahne', { 'aria-hidden': 'true' }, svg(katmanlar('gunduz', duman + yarasa('gecen'), '0 350 1080 680', 'xMidYMid')));
}

const YAPRAK = 'M0 0C9-8 7-21 0-26C-7-21-9-8 0 0Z';
const karanfil = `<g class="cicek">${[-72, -36, 0, 36, 72].map((a) => `<path d="${YAPRAK}" transform="rotate(${a})"/>`).join('')}<path class="sap" d="M0 0q5 16 0 30"/></g>`;

// Oyun sonunda bir kez: köy kazanınca karanfil yağar, vampir kazanınca yarasalar kalkar.
export function sacil(kazanan) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const n = kazanan === 'vampir' ? 12 : 20;
  const kap = h(`div.sacilan.${kazanan}`, { 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => {
    const el = svg(kazanan === 'vampir'
      ? `<svg viewBox="-104 -48 208 96">${yarasa('')}</svg>`
      : `<svg viewBox="-30 -30 60 64">${karanfil}</svg>`);
    el.style.cssText = `--x:${((i + Math.random()) / n) * 100}%;--g:${Math.random() * 1400}ms;--s:${2600 + Math.random() * 1800}ms;--b:${0.6 + Math.random() * 0.6};--d:${Math.random() * 520 - 260}deg;--k:${Math.random() * 120 - 60}px`;
    return el;
  }));
  document.body.append(kap);
  setTimeout(() => kap.remove(), 6200);
}

// Gündüz sahnesi geceye karışır, ay tepelerin ardından çıkar, ışıklar yanar.
export function geceSahnesi(gecis) {
  return h(`div.sahne${gecis ? '.kararan' : ''}`, { 'aria-hidden': 'true' },
    svg(katmanlar('gece', isiklar + yarasa('ucan bir') + yarasa('ucan iki') + yarasa('ucan uc'))),
    gecis && svg(katmanlar('gunduz', '')));
}

export function sahneleriYukle() {
  for (const z of ['gunduz', 'gece']) for (const k of ['gok', 'ay', 'koy']) new Image().src = `gorsel/${k}-${z}.webp`;
}
