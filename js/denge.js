// Basit bir köy benzetimi. Köylülerin vampiri şansa göre biraz daha iyi sezdiği,
// falcının bulduğu vampiri açıkladığı varsayılır. Sonuç kesin değil, tahmindir.
const SEZGI = 1.7;

const rasgele = (l) => l[Math.floor(Math.random() * l.length)];

function sec(liste, agirlik) {
  let toplam = 0;
  const a = liste.map((x) => { const w = agirlik(x); toplam += w; return w; });
  let r = Math.random() * toplam;
  for (let i = 0; i < liste.length; i++) { r -= a[i]; if (r <= 0) return liste[i]; }
  return liste.at(-1);
}

function karistir(l) {
  const y = [...l];
  for (let i = y.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [y[i], y[j]] = [y[j], y[i]]; }
  return y;
}

export const torbadanCikan = (n, k) => Math.min(k, 5, Math.max(1, Math.floor((n * 2) / 5)));

// Katsayılar bu benzetimde köyle vampirin başa baş kaldığı sayıya uydurulmuştur.
// Oyunda geçerli olan sunucudaki oyun.otomatik_vampir, ikisi aynı kalmalı.
export function otomatikVampir(n, roller, hal = {}) {
  const rol = { hekim: 4 * n - 23, falci: 9 * n - 28, avci: Math.min(42, 6 * n), muhtar: 23, pehlivan: 12, usak: -38, hasim: -25 };
  const ek = { gulyabani: -13, olaylar: -7, salgin: -96 };
  const puan = 91 + 11 * n + roller.reduce((t, r) => t + (rol[r] ?? 0), 0)
    + Object.keys(ek).reduce((t, x) => t + (hal[x] ? ek[x] : 0), 0);
  return Math.min(Math.floor((n - 1) / 2), Math.max(1, Math.floor(puan / 100)));
}


function birEl(n, vampir, roller, hal) {
  const kisiler = Array.from({ length: n }, () => ({ rol: 'koylu', canli: true }));
  let k = 0;
  for (; k < vampir; k++) kisiler[k].rol = 'vampir';
  for (const r of roller) kisiler[k++].rol = r;
  kisiler[0].gizli = hal.gulyabani;
  const ilk = (rol) => kisiler.find((x) => x.rol === rol);
  const [falci, hekim, cilingir, hasim] = ['falci', 'hekim', 'cilingir', 'hasim'].map(ilk);
  if (hal.sevda) { const [a, b] = karistir(kisiler); a.es = b; b.es = a; }
  if (hasim) hasim.hedef = rasgele(kisiler.filter((x) => x !== hasim && x.rol !== 'vampir'));
  const bilinen = new Map();
  let aciklandi = false;
  let salgin = hal.salgin;
  const canli = () => kisiler.filter((x) => x.canli);
  const oldur = (x) => { x.canli = false; if (x.es?.canli) x.es.canli = false; };
  const biten = () => {
    const c = canli();
    const v = c.filter((x) => x.rol === 'vampir').length;
    return v === 0 ? 'koy' : v >= c.length - v ? 'vampir' : null;
  };

  for (let gece = 1; ; gece++) {
    let c = canli();
    const olay = hal.olaylar && gece > 1 && Math.random() < 0.6 ? rasgele(['dolunay', 'sis', 'dugun', 'kisa_gun', 'gizli_sandik']) : null;
    const isler = (x) => x?.canli && x !== kilitli;
    let kilitli = null;
    if (cilingir?.canli && cilingir.rol === 'cilingir') kilitli = rasgele(c.filter((x) => x !== cilingir));
    const falciIs = isler(falci) && falci.rol === 'falci';
    const saldiran = c.filter((x) => x.rol === 'vampir' && isler(x));
    const av = c.filter((x) => x.rol !== 'vampir');
    const korunan = isler(hekim) && hekim.rol === 'hekim'
      && (aciklandi && falci.canli && falci !== hekim ? falci : rasgele(c.filter((x) => x !== hekim)));
    if (falciIs && olay !== 'sis') {
      const bakilacak = c.filter((x) => x !== falci && !bilinen.has(x));
      if (bakilacak.length) { const b = rasgele(bakilacak); bilinen.set(b, b.rol === 'vampir' && !b.gizli); }
    }
    if (saldiran.length && olay !== 'dugun') {
      const kurbanlar = [aciklandi && falci?.canli && falci.rol !== 'vampir' && Math.random() < 0.8 ? falci : rasgele(av)];
      if (olay === 'dolunay' && saldiran.length > 1 && av.length > 1) kurbanlar.push(rasgele(av.filter((x) => x !== kurbanlar[0])));
      for (const x of kurbanlar) {
        if (x === korunan) continue;
        if (x.rol === 'pehlivan' && !x.yara) { x.yara = true; continue; }
        if (salgin) { x.rol = 'vampir'; salgin = false; continue; }
        if (x.rol === 'avci') oldur(rasgele(saldiran));
        oldur(x);
      }
    }
    let s = biten();
    if (s) return s;

    c = canli();
    if (hasim && !hasim.hedef.canli) hasim.hedef = rasgele(c.filter((x) => x !== hasim && x.rol !== 'vampir')) ?? hasim.hedef;
    const yakalanan = falci?.rol === 'falci' && [...bilinen].find(([x, v]) => v && x.canli)?.[0];
    if (yakalanan && falci.canli) aciklandi = true;
    const sezgi = olay === 'kisa_gun' ? 1.4 : SEZGI;
    const oy = new Map();
    for (const x of c) {
      const digerleri = c.filter((y) => y !== x && y !== x.es);
      if (!digerleri.length) continue;
      const temiz = digerleri.filter((y) => y.rol !== 'vampir');
      const hedef = (x.rol === 'vampir' || x.rol === 'usak') && temiz.length ? rasgele(temiz)
        : x.rol === 'hasim' && x.hedef.canli ? x.hedef
          : aciklandi && yakalanan && yakalanan !== x ? yakalanan
            : sec(digerleri, (y) => (y.rol === 'vampir' ? sezgi : y.rol === 'deli' ? 1.5 : y.rol === 'usak' ? 1.2
              : aciklandi && bilinen.has(y) ? 0.05 : 1));
      oy.set(hedef, (oy.get(hedef) ?? 0) + (x.rol === 'muhtar' ? 2 : 1));
    }
    const en = Math.max(...oy.values());
    const onde = [...oy].filter(([, a]) => a === en);
    if (onde.length === 1) {
      oldur(onde[0][0]);
      if (onde[0][0].rol === 'deli') return 'deli';
    }
    s = biten();
    if (s) return s;
  }
}

// vampir 0 ise her elde çekilen rollere göre otomatik sayı kullanılır.
export function dengeTahmini(n, vampir, roller, hal = {}, el = 600) {
  const sonuc = { koy: 0, vampir: 0, deli: 0 };
  for (let i = 0; i < el; i++) {
    const r = hal.torba ? karistir(roller).slice(0, torbadanCikan(n, roller.length)) : roller;
    sonuc[birEl(n, vampir || otomatikVampir(n, r, hal), r, hal)] += 1 / el;
  }
  return sonuc;
}
