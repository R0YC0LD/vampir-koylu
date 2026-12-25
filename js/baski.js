import { h } from './h.js';

const GECE = [[38, 45, 42], [67, 75, 70], [100, 107, 99], [133, 139, 128]];
const GUNDUZ = [[38, 48, 43], [85, 96, 90], [169, 177, 163], [236, 238, 229]];
const baskilar = new Map();
const hazir = new Map();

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

// Fotoğraf dört tona, her tondan eşit miktarda olacak biçimde indirilir. Gündüz köyün
// baskılarıyla aynı dili konuşur, gece açık bir fotoğraf karanlıkta diğerlerinden fazla parlamaz.
function bas(img, kenar, tonlar) {
  const tuval = h('canvas', { width: kenar, height: kenar });
  const c = tuval.getContext('2d', { willReadFrequently: true });
  const k = Math.min(img.naturalWidth, img.naturalHeight);
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, (img.naturalWidth - k) / 2, (img.naturalHeight - k) / 2, k, k, 0, 0, kenar, kenar);
  const pikseller = c.getImageData(0, 0, kenar, kenar);
  const p = pikseller.data;
  const sayim = new Uint32Array(256);
  const gri = new Uint8Array(kenar * kenar);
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
    const t = tonlar[ton[gri[i]]];
    p[i * 4] = t[0]; p[i * 4 + 1] = t[1]; p[i * 4 + 2] = t[2]; p[i * 4 + 3] = 255;
  }
  c.putImageData(pikseller, 0, 0);
  return new Promise((tamam) => { tuval.toBlob((b) => tamam(b && URL.createObjectURL(b))); });
}

async function hazirla(adres) {
  const img = await yukle(adres);
  const [gece, gunduz] = await Promise.all([bas(img, 72, GECE), bas(img, 320, GUNDUZ)]);
  hazir.set(adres, { gece, gunduz });
}

export function baskilariHazirla(oyuncular) {
  // Baskıya çevrilemeyen fotoğraf gündüz olduğu gibi görünür, gece parlamasın diye harfe döner.
  for (const { foto: adres } of oyuncular) {
    if (adres && !baskilar.has(adres)) baskilar.set(adres, hazirla(adres).catch(() => hazir.set(adres, { gunduz: adres })));
  }
}

function basili(o, zaman, sinif = '') {
  const kap = h(`span.foto${sinif}`, { 'aria-hidden': 'true' }, basHarf(o.ad));
  const koy = () => { const adres = hazir.get(o.foto)?.[zaman]; if (adres) kap.replaceChildren(h('img', { src: adres, alt: '', referrerpolicy: 'no-referrer', onerror: () => kap.replaceChildren(basHarf(o.ad)) })); };
  if (hazir.has(o.foto)) koy(); else baskilar.get(o.foto)?.then(koy);
  return kap;
}

export const geceFoto = (o) => basili(o, 'gece');
export const foto = (o, sinif) => basili(o, 'gunduz', sinif);
