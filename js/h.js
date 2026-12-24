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

export function svg(kaynak) {
  const kap = document.createElement('template');
  kap.innerHTML = kaynak;
  return kap.content.firstElementChild;
}
