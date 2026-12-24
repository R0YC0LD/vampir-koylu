import { h, svg } from './h.js';

const KANAT = 'M0-12C4-22 7-25 9-31L15-22C36-44 68-46 100-28C84-22 78-10 78 4C66-6 54-4 47 8C38-2 24 0 16 12L0 32Z';
const PENCERELER = [[383, 748, 26, 46], [713, 752, 20, 58], [124, 848, 28, 76], [911, 833, 31, 81]];

const yarasa = (sinif) => `<g class="yarasa ${sinif}"><g class="govde"><path class="kanat" d="${KANAT}"/><g transform="scale(-1 1)"><path class="kanat" d="${KANAT}"/></g></g></g>`;

function katmanlar(zaman, icerik) {
  return `<svg class="${zaman}" viewBox="0 0 1080 1240" preserveAspectRatio="xMidYMax slice">
<image href="gorsel/gok-${zaman}.webp" width="1080" height="1240"/>
<image class="ay" href="gorsel/ay-${zaman}.webp" x="560" y="90" width="420" height="420"/>
<image href="gorsel/koy-${zaman}.webp" width="1080" height="1240"/>${icerik}</svg>`;
}

const isiklar = PENCERELER.map(([x, y, g, b], i) =>
  `<rect class="isik i${i}" x="${x}" y="${y}" width="${g}" height="${b}"/>`).join('');

export function gunduzSahnesi() {
  return h('div.sahne', { 'aria-hidden': 'true' }, svg(katmanlar('gunduz', yarasa('asili'))));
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
