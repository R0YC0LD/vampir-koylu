export function h(etiket, nitelik = {}, ...cocuk) {
  const [ad, ...siniflar] = etiket.split('.');
  const el = document.createElement(ad || 'div');
  if (siniflar.length) el.className = siniflar.join(' ');
  for (const [k, v] of Object.entries(nitelik)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...cocuk.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const SIMGELER = ['ev', 'anahtar', 'kitap', 'cark', 'davul', 'can', 'guvercin', 'saat', 'sandik', 'ay', 'fener', 'carik'];

export function im(ad, boy = 28) {
  const i = SIMGELER.indexOf(ad);
  return h('span.im', { 'aria-hidden': 'true', style: `--sutun:${i % 4};--satir:${Math.floor(i / 4)};--boy:${boy}px` });
}

const MOTIFLER = ['dolunay', 'sis', 'dugun', 'kisa_gun', 'gizli_sandik', 'esit', 'kapi', 'gececi', 'bilge', 'hesapci', 'talihsiz', 'eski'];

export function motif(ad, boy = 56) {
  const i = MOTIFLER.indexOf(ad);
  return h('span.motif', { 'aria-hidden': 'true', style: `--sutun:${i % 4};--satir:${Math.floor(i / 4)};--boy:${boy}px` });
}

export function svg(kaynak) {
  const kap = document.createElement('template');
  kap.innerHTML = kaynak;
  return kap.content.firstElementChild;
}
