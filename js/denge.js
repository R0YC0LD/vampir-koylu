// Basit bir köy benzetimi. Köylülerin vampiri şansa göre biraz daha iyi sezdiği,
// falcının bulduğu vampiri açıkladığı varsayılır. Sonuç kesin değil, tahmindir.
const SEZGI = 1.7;

function sec(liste, agirlik) {
  let toplam = 0;
  const a = liste.map((x) => { const w = agirlik(x); toplam += w; return w; });
  let r = Math.random() * toplam;
  for (let i = 0; i < liste.length; i++) { r -= a[i]; if (r <= 0) return liste[i]; }
  return liste.at(-1);
}
const rasgele = (l) => l[Math.floor(Math.random() * l.length)];

function birEl(n, vampir, roller) {
  const kisiler = Array.from({ length: n }, (_, i) => ({ rol: 'koylu', canli: true, i }));
  let k = 0;
  for (; k < vampir; k++) kisiler[k].rol = 'vampir';
  for (const r of roller) kisiler[k++].rol = r;
  const bilinen = new Map();
  let aciklandi = false;
  const canli = () => kisiler.filter((x) => x.canli);
  const biten = () => {
    const c = canli();
    const v = c.filter((x) => x.rol === 'vampir').length;
    return v === 0 ? 'koy' : v >= c.length - v ? 'vampir' : null;
  };

  for (;;) {
    let c = canli();
    const falci = c.find((x) => x.rol === 'falci');
    const hekim = c.find((x) => x.rol === 'hekim');
    const av = c.filter((x) => x.rol !== 'vampir');
    const kurban = aciklandi && falci && Math.random() < 0.8 ? falci : rasgele(av);
    const korunan = hekim && (aciklandi && falci && falci !== hekim ? falci : rasgele(c.filter((x) => x !== hekim)));
    if (falci) {
      const bakilacak = c.filter((x) => x !== falci && !bilinen.has(x));
      if (bakilacak.length) { const b = rasgele(bakilacak); bilinen.set(b, b.rol === 'vampir'); }
    }
    if (kurban !== korunan) {
      kurban.canli = false;
      if (kurban.rol === 'avci') rasgele(c.filter((x) => x.rol === 'vampir')).canli = false;
    }
    let s = biten();
    if (s) return s;

    c = canli();
    const yakalanan = falci && [...bilinen].find(([x, v]) => v && x.canli)?.[0];
    if (yakalanan && falci.canli) aciklandi = true;
    const oy = new Map();
    for (const x of c) {
      const digerleri = c.filter((y) => y !== x);
      const hedef = x.rol === 'vampir' ? sec(digerleri.filter((y) => y.rol !== 'vampir'), () => 1)
        : aciklandi && yakalanan ? yakalanan
          : sec(digerleri, (y) => (y.rol === 'vampir' ? SEZGI : y.rol === 'deli' ? 1.5 : aciklandi && bilinen.has(y) ? 0.05 : 1));
      oy.set(hedef, (oy.get(hedef) ?? 0) + (x.rol === 'muhtar' ? 2 : 1));
    }
    const en = Math.max(...oy.values());
    const onde = [...oy].filter(([, a]) => a === en);
    if (onde.length === 1) {
      onde[0][0].canli = false;
      if (onde[0][0].rol === 'deli') return 'deli';
    }
    s = biten();
    if (s) return s;
  }
}

export function dengeTahmini(n, vampir, roller, el = 600) {
  const sonuc = { koy: 0, vampir: 0, deli: 0 };
  for (let i = 0; i < el; i++) sonuc[birEl(n, vampir, roller)] += 1 / el;
  return sonuc;
}
