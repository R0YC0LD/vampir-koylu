import { h } from './h.js';

const TONLAR = [[38, 45, 42], [67, 75, 70], [100, 107, 99], [133, 139, 128]];
const KENAR = 72;
const baskilar = new Map();

const basHarf = (ad) => (ad.trim()[0] ?? '?').toLocaleUpperCase('tr');

function yukle(adres) {
  return new Promise((tamam, hata) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => tamam(img);
    img.onerror = hata;
    img.src = adres;
  });
}

// Fotoğrafı dört koyu tona, her tondan eşit miktarda olacak biçimde indirir.
// Böylece açık renkli bir fotoğraf karanlıkta diğerlerinden fazla parlamaz.
async function bas(adres) {
  const img = await yukle(adres);
  const tuval = h('canvas', { width: KENAR, height: KENAR });
  const c = tuval.getContext('2d', { willReadFrequently: true });
  const k = Math.min(img.naturalWidth, img.naturalHeight);
  c.drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) / 2, k, k, 0, 0, KENAR, KENAR);
  const pikseller = c.getImageData(0, 0, KENAR, KENAR);
  const p = pikseller.data;
  const sayim = new Uint32Array(256);
  const gri = new Uint8Array(KENAR * KENAR);
  for (let i = 0; i < gri.length; i++) {
    gri[i] = 0.299 * p[i * 4] + 0.587 * p[i * 4 + 1] + 0.114 * p[i * 4 + 2];
    sayim[gri[i]]++;
  }
  const ton = new Uint8Array(256);
  for (let v = 0, toplam = 0; v < 256; v++) {
    ton[v] = Math.min(3, Math.floor(((toplam + sayim[v] / 2) / gri.length) * 4));
    toplam += sayim[v];
  }
  for (let i = 0; i < gri.length; i++) {
    const t = TONLAR[ton[gri[i]]];
    p[i * 4] = t[0]; p[i * 4 + 1] = t[1]; p[i * 4 + 2] = t[2]; p[i * 4 + 3] = 255;
  }
  c.putImageData(pikseller, 0, 0);
  return tuval.toDataURL();
}

export function baskilariHazirla(oyuncular) {
  for (const { foto } of oyuncular) {
    if (foto && !baskilar.has(foto)) baskilar.set(foto, bas(foto).catch(() => null));
  }
}

export function geceFoto(o) {
  const kap = h('span.foto', { 'aria-hidden': 'true' }, basHarf(o.ad));
  baskilar.get(o.foto)?.then((veri) => {
    if (veri) kap.replaceChildren(h('img', { src: veri, alt: '' }));
  });
  return kap;
}

export function foto(o) {
  const kap = h('span.foto', { 'aria-hidden': 'true' }, basHarf(o.ad));
  if (o.foto) {
    const img = h('img', {
      src: o.foto, alt: '', referrerpolicy: 'no-referrer', crossorigin: 'anonymous', onerror: () => img.remove(),
    });
    kap.append(img);
  }
  return kap;
}
