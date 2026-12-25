import qrcode from '../kutuphane/qrcode.mjs';
import { h, im, motif, svg } from './h.js';
import { foto, geceFoto } from './baski.js';
import { bildirimDurumu } from './bildirim.js';
import { sesAcik } from './ses.js';
import { ayarDegeri, hareketsiz } from './tercih.js';
import { gunduzSahnesi, geceSahnesi, menuSahnesi, lekeler, iplik } from './sahne.js';
import { ROLLER, SECMELI, AYARLAR, LAKAPLAR, TARAFLAR, HALLER, OLAYLAR, MODLAR, modu } from './roller.js';
import { torbadanCikan } from './denge.js';

const GOOGLE = `<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;

const HOPARLOR = (acik) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>${acik ? '<path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.7a7.5 7.5 0 0 1 0 10.6"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;

const sesDugmesi = (e) => h('button.simge', {
  type: 'button', 'aria-pressed': String(sesAcik()), 'aria-label': 'Ses', onclick: e.ses,
}, svg(HOPARLOR(sesAcik())));

const dugme = (metin, onclick, ek = {}) => h('button.dugme', { type: 'button', onclick, ...ek }, metin);
const cizgisiz = (metin, onclick, ek = {}) => h('button.baglanti', { type: 'button', onclick, ...ek }, metin);
const sayac = () => h('span', { 'data-sayac': true, role: 'timer' });
const kisi = (d, id) => d.oyuncular.find((o) => o.id === id);
const yasayanlar = (d) => d.oyuncular.filter((o) => o.canli);
const rolAdi = (rol) => ROLLER[rol]?.ad ?? '';
const kimligi = (o) => (o.ek?.gulyabani && o.rol === 'vampir' ? 'gulyabani' : o.rol);
const neydi = (o) => (o.rol ? `Rolü: ${rolAdi(o.rol)}.` : 'Rolü oyun sonunda açıklanacak.');
const portre = (rol, zaman = 'gunduz') => h('img.portre', { src: `gorsel/rol-${rol}-${zaman}.webp`, alt: '', width: 320, height: 320, loading: 'lazy' });

// Ihlamur kalıp iner, altında baskı kalır. Kalıp 190 ms'de değer, sesler ona göre çalınır.
export const DEGME = 190;
const vurus = (an, ...icerik) => h('span.vurus', { style: `--v:${an}ms` }, icerik);
const sonra = (an) => ({ class: 'sonra', style: `--v:${an}ms` });
const adlar = (d, idler) => idler.map((id) => kisi(d, id)?.ad).join(', ');

export function giris(e, webview) {
  return h('section.giris', {},
    gunduzSahnesi(),
    h('div.alt', {},
      h('h1', {}, 'Vampir Köylü'),
      h('p', {}, 'Aynı odada oturun, herkes kendi telefonuna baksın. Rolleri telefon dağıtır.'),
      webview
        ? [h('p.not', {}, 'Bu uygulamanın içindeki tarayıcıda Google girişi çalışmaz. Bağlantıyı kopyalayıp Chrome veya Safari’de aç.'),
          dugme('Bağlantıyı kopyala', e.kopyala)]
        : h('button.google', { type: 'button', onclick: e.giris }, svg(GOOGLE), 'Google ile giriş yap'),
      h('div.satir', {}, cizgisiz('Nasıl oynanır', () => e.sayfa('nasil')), h('a.kucuk', { href: 'gizlilik.html' }, 'Gizlilik'))));
}

const yolluk = (simge, metin, onclick) => h('li', {}, h('button.yolluk', { type: 'button', onclick }, im(simge, 36), h('span', {}, metin)));

export function kapi(e, bekleyen) {
  const kutu = h('input.kod', {
    id: 'kod', name: 'kod', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters',
    spellcheck: 'false', inputmode: 'text', enterkeyhint: 'go', placeholder: '·····', value: bekleyen ?? '',
    oninput: () => { kutu.value = kutu.value.toUpperCase().replace(/[^A-Z]/g, ''); },
  });
  return h('section.menu', {},
    menuSahnesi(),
    h('header.ust', {}, h('h1', {}, 'Vampir Köylü'), sesDugmesi(e)),
    h('button.dugme.odaac', { type: 'button', onclick: e.odaAc }, im('ev', 44), 'Yeni oda aç'),
    h('form.katil', { onsubmit: (olay) => { olay.preventDefault(); e.katil(kutu.value); } },
      h('label', { for: 'kod' }, 'Arkadaşın oda açtıysa kodunu yaz'),
      kutu,
      h('button.dugme.ikincil', { type: 'submit' }, im('anahtar', 26), 'Katıl')),
    h('ul.yolluklar', {},
      yolluk('kitap', 'Nasıl oynanır', () => e.sayfa('nasil')),
      yolluk('fener', 'Karnem', () => e.sayfa('karne')),
      yolluk('cark', 'Ses ve titreşim', () => e.sayfa('ayarlar')),
      yolluk('carik', 'Hesaptan çık', e.cikis)));
}

const sayfaBasi = (baslik, e) => h('header.ust', {}, h('h1', {}, baslik), cizgisiz('Geri', e.geri));

const AKIS = [
  ['ay', 'Gece', 'Konuşma biter, herkes telefonunu kendine çevirir. Üç tur boyunca herkes bir karta dokunur: köylü işlemin cevabına, vampir kurbanına. Dışarıdan bakan farkı göremez.'],
  ['fener', 'Sabah', 'Gece kimin eksildiği açıklanır. Konuşun, suçlayın, savunun. Rolünü istediğin gibi anlatabilirsin.'],
  ['sandik', 'Oylama', 'Herkes birini seçer. En çok oy alan köyden gider, eşitlikte kimse gitmez.'],
  ['cark', 'Puan', 'Kazanan 3, tek başına kazanan deli 5, hedefini oylatan hasım 3 puan alır. Sağ kalana 1, hekimin kurtardığı her cana 1 eklenir. Elenen köylü her gün gizlice bir vampir tahmini bırakır, her doğrusu 1 puandır.'],
];

export function nasil(e) {
  return h('section.nasil', {},
    sayfaBasi('Nasıl oynanır', e),
    h('p', {}, 'En az dört kişi aynı odada oturur. Biri oda açar, diğerleri kodu okutur. Rolleri telefon gizlice dağıtır.'),
    h('ol.akis', {}, AKIS.map(([simge, ad, metin]) => h('li', {}, im(simge, 56), h('div', {}, h('h2', {}, ad), h('p', {}, metin))))),
    h('p', {}, 'Son vampir gidince köy kazanır. Vampirler geri kalanlarla sayıca eşitlenirse köy onların olur.'),
    h('div.kenarsuyu', { 'aria-hidden': 'true' }),
    h('h2', {}, 'Roller'),
    rolListesi(([r, x]) => h('li', {}, portre(r), h('div', {}, h('strong', {}, x.ad), h('p', {}, x.tanim)))),
    h('h2', {}, 'Köyün halleri'),
    h('p', {}, 'Odayı açan bunları tek tek ya da hazır bir oyun moduyla açar.'),
    h('dl.haller', {}, Object.values(HALLER).map(tanimSatiri)),
    h('h2', {}, 'Gece olayları'),
    h('ul.olaylar', {}, Object.entries(OLAYLAR).map(([ad, [baslik, tanim]]) => h('li', {}, motif(ad, 72), h('div', {}, h('strong', {}, baslik), h('p', {}, tanim))))));
}

const tanimSatiri = ([ad, tanim]) => h('div', {}, h('dt', {}, ad), h('dd', {}, tanim));

const rolListesi = (satir) => TARAFLAR.map(([taraf, baslik]) => h('div.taraf', {}, h('h3', {}, baslik),
  h('ul.rolliste', {}, Object.entries(ROLLER).filter(([, x]) => (x.taraf ?? 'koy') === taraf).map(satir))));

export function karne(e) {
  const k = e.karnem();
  const satir = (ad, deger) => h('div', {}, h('dt', {}, ad), h('dd', {}, deger));
  return h('section.karne', {},
    sayfaBasi('Karnem', e),
    !k ? h('p.not', {}, 'Karne getiriliyor.') : [
      h('p', {}, k.oyun === 0 ? 'Henüz biten bir elin yok. İlk elden sonra burası dolar.'
        : `${k.oyun} el oynadın, ${k.kazanma} kez kazandın.${k.lakap ? ` Köyde sana ${LAKAPLAR[k.lakap][0]} diyorlar.` : ''}`),
      h('dl.kurallar', {},
        satir('Toplam puan', String(k.puan)),
        satir('Vampir olduğun el', k.vampir ? `${k.vampir}, ${k.vampir_kazanma} galibiyet` : '0'),
        satir('Doğru işlem', k.toplam ? `${k.dogru} / ${k.toplam}` : '0'),
        satir('Gece kurban oluşun', String(k.gece_olum)),
        satir('Elenince bildiğin vampir', String(k.tahmin))),
      h('h2', {}, 'Lakaplar'),
      h('p.not', {}, 'Kazandığın lakap lobide adının altında yazar. Birden fazlası varsa listede üstte olan görünür.'),
      h('ul.lakaplar', {}, Object.entries(LAKAPLAR).map(([ad, [isim, kosul, ilerleme, hedef]]) => {
        const n = Math.min(hedef, ilerleme(k));
        return h('li', { class: n >= hedef ? 'alindi' : null },
          motif(ad, 64),
          h('div', {}, h('strong', {}, isim), h('p', {}, kosul)),
          h('span', {}, n >= hedef ? 'kazandın' : `${n} / ${hedef}`));
      })),
    ]);
}

export function ayarlar(e) {
  return h('section.ayarlar', {},
    sayfaBasi('Ses ve titreşim', e),
    telefonListesi(e, true),
    h('p.not', {}, 'Bu seçimler yalnızca bu telefonda geçerli. Oyunun süreleri ve rolleri odanın içinden ayarlanır.'));
}

function qr(adres) {
  const q = qrcode(0, 'M');
  q.addData(adres);
  q.make();
  const n = q.getModuleCount();
  let yol = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) yol += `M${x} ${y}h1v1h-1z`;
  return svg(`<svg viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="Odaya katılma kodu" shape-rendering="crispEdges"><path d="${yol}" fill="#26302B"/></svg>`);
}

const BILDIRIM = {
  kapali: (e) => dugme([im('can'), 'Gece bildirimini aç'], e.bildirimAc, { class: 'dugme ikincil' }),
  acik: () => h('p.not', {}, 'Gece bildirimi açık.'),
  engelli: () => h('p.not', {}, 'Bildirim engelli. Tarayıcının site ayarlarından izin verebilirsin.'),
  'ana-ekran': () => h('p.not', {}, 'iPhone’da gece bildirimi için: Paylaş, Ana Ekrana Ekle, sonra oyunu oradan aç.'),
  yok: () => h('p.not', {}, 'Bu tarayıcı bildirim desteklemiyor. Gece olunca telefon ses çıkarır.'),
};

function kadro(d) {
  const n = d.oyuncular.length;
  const acik = SECMELI.filter((r) => d.ayar[r]);
  if (d.ayar.torba) {
    const torbada = acik.filter((r) => r !== 'gulyabani').length;
    return h('p.not', {}, `Torbada ${torbada} rol var, ${torbadanCikan(n, torbada)} tanesi çekilecek.${d.ayar.vampir ? '' : ' Vampir sayısı çıkan rollere göre belirlenir.'}${d.ayar.gulyabani ? ' Vampirlerden biri gulyabani.' : ''}`);
  }
  const avdaki = d.vampir_sayisi - (d.ayar.gulyabani ? 1 : 0);
  const kisiler = [['vampir', avdaki], ...acik.map((r) => [r, 1]), ['koylu', Math.max(0, n - avdaki - acik.length)]];
  return h('ul.kadro', { 'aria-label': 'Bu eldeki roller' }, kisiler.filter(([, k]) => k > 0).map(([r, k]) =>
    h('li', {}, portre(r), h('span', {}, k > 1 ? `${k} ${rolAdi(r).toLocaleLowerCase('tr')}` : rolAdi(r)))));
}

const secenek = (deger, liste, degis, ek) => {
  const el = h('select', { ...ek, onchange: () => { const v = liste[el.selectedIndex][0]; el.blur(); degis(v); } },
    liste.map(([v, metin]) => h('option', { selected: v === deger }, metin)));
  return el;
};
const anahtar = (acik, metin, degis) => h('button.anahtar', {
  type: 'button', role: 'switch', 'aria-checked': String(acik), 'aria-label': metin, onclick: () => degis(!acik),
});
const deger = (liste, v) => liste.find(([x]) => x === v)?.[1] ?? '';

function bolum(ad, simge, baslik, e, ...icerik) {
  return h('details.bolum', { open: e.acikMi(ad), ontoggle: (o) => e.bolumAc(ad, o.currentTarget.open) }, h('summary', {}, im(simge), baslik), ...icerik);
}

function oyunAyarlari(d, e, yoneticiyim) {
  const enCok = Math.max(1, Math.floor((d.oyuncular.length - 1) / 2));
  const vampirler = [[0, 'otomatik'], ...Array.from({ length: Math.max(enCok, d.ayar.vampir) }, (_, i) => [i + 1, String(i + 1)])];
  const denge = e.denge();
  const mod = modu(d.ayar);
  return [
    bolum('mod', 'fener', ['Oyun modu', h('span.secili', {}, mod ? MODLAR[mod].ad : 'kendi ayarın')], e,
      h('ul.modlar', {}, Object.entries(MODLAR).map(([m, x]) => {
        const az = d.oyuncular.length < x.enAz;
        const ic = [portre(x.yuz), h('span', {}, h('strong', {}, x.ad), h('span.tanim', {}, x.tanim), az && h('span.tanim.eksik', {}, `En az ${x.enAz} kişiyle güzel.`))];
        return h('li', {}, yoneticiyim
          ? h('button.mod', { type: 'button', 'aria-pressed': String(m === mod), onclick: () => e.ayarla(x.ayar) }, ic)
          : h('div.mod', { class: m === mod ? 'mod secilen' : 'mod' }, ic));
      }))),
    bolum('roller', 'ay', 'Roller', e,
      rolListesi(([r, x]) => h('li', { class: SECMELI.includes(r) && !d.ayar[r] ? 'kapali' : null },
        portre(r),
        h('div', {}, h('strong', {}, x.ad), h('p', {}, x.tanim)),
        r === 'vampir' && yoneticiyim ? secenek(d.ayar.vampir, vampirler, (v) => e.ayarla({ vampir: v }), { 'aria-label': 'Vampir sayısı' })
          : SECMELI.includes(r) && (yoneticiyim ? anahtar(d.ayar[r], x.ad, (v) => e.ayarla({ [r]: v })) : h('span.kucuk', {}, d.ayar[r] ? 'var' : 'yok'))))),
    bolum('haller', 'can', 'Köyün halleri', e,
      h('dl.haller', {}, Object.entries(HALLER).map(([ad, [baslik, tanim]]) => h('div', {},
        h('dt', {}, baslik), h('dd', {}, tanim),
        h('dd.sec', {}, yoneticiyim ? anahtar(d.ayar[ad], baslik, (v) => e.ayarla({ [ad]: v })) : d.ayar[ad] ? 'var' : 'yok'))))),
    bolum('kurallar', 'saat', 'Süreler ve kurallar', e,
      h('dl.kurallar', {}, AYARLAR.map(([ad, baslik, liste]) => h('div', {},
        h('dt', {}, baslik),
        h('dd', {}, yoneticiyim ? secenek(d.ayar[ad], liste, (v) => e.ayarla({ [ad]: v }), { 'aria-label': baslik }) : deger(liste, d.ayar[ad])))))),
    denge && h('div.denge', {},
      h('p', {}, `Tahmini kazanma payı: köy %${denge.koy}, vampirler\u00a0%${denge.vampir}${denge.deli ? `, deli\u00a0%${denge.deli}` : ''}`),
      h('div.terazi', { 'aria-hidden': 'true', style: `--koy:${denge.koy};--vampir:${denge.vampir};--deli:${denge.deli}` }, h('i'), h('i'), h('i'))),
    yoneticiyim && e.ayarDegisik() && cizgisiz('Önerilen ayarlara dön', e.onerilen),
  ];
}

function telefonListesi(e, sesli) {
  const satir = (ad, baslik) => h('div', {}, h('dt', {}, baslik), h('dd', {}, anahtar(ayarDegeri(ad) !== 'kapali', baslik, (v) => e.tercih(ad, v ? 'acik' : 'kapali'))));
  return h('dl.kurallar', {},
    sesli && h('div', {}, h('dt', {}, 'Ses'), h('dd', {}, anahtar(sesAcik(), 'Ses', e.ses))),
    h('div', {}, h('dt', {}, 'Ses düzeyi'), h('dd', {}, secenek(ayarDegeri('duzey'), [['kisik', 'kısık'], ['orta', 'orta'], ['yuksek', 'yüksek']], (v) => e.tercih('duzey', v), { 'aria-label': 'Ses düzeyi' }))),
    satir('ortam', 'Saz, kuş ve gece sesleri'),
    satir('titresim', 'Titreşim'));
}

const telefonAyarlari = (e) => bolum('telefon', 'davul', 'Bu telefonun ayarları', e, telefonListesi(e));

function rollereGit() {
  const b = document.querySelector('.bolum');
  b.open = true;
  b.scrollIntoView({ behavior: 'smooth' });
}

const lobiNotu = (d, o) => [o.id === d.yonetici && 'odayı açan', o.lakap && LAKAPLAR[o.lakap][0], d.el > 0 && `${o.puan} puan`].filter(Boolean).join(', ');

export function lobi(d, e) {
  const yoneticiyim = d.yonetici === d.ben.id;
  const n = d.oyuncular.length;
  return h('section.lobi', {},
    h('header.davet', {},
      h('div', {},
        h('p', {}, 'Oda kodu'),
        h('p.odakodu', {}, d.kod),
        cizgisiz([im('guvercin'), 'Bağlantıyı gönder'], e.paylas, { class: 'baglanti simgeli' })),
      h('button.qr', { type: 'button', 'aria-label': 'Kodu büyüt', onclick: (o) => o.currentTarget.classList.toggle('buyuk') },
        qr(e.adres(d.kod)))),
    h('div.satir', {}, h('h2', {}, n === 1 ? 'Şimdilik yalnızsın' : `${n} kişi geldi`),
      h('div.satir', {}, cizgisiz('Ayarlar', rollereGit), sesDugmesi(e))),
    h('ul.kisiler', {}, d.oyuncular.map((o) => h('li', { class: [!o.burada && 'uzakta', e.yeniMi(o.id) && 'yeni'].filter(Boolean).join(' ') || null },
      foto(o),
      h('span.ad', {}, o.ad, lobiNotu(d, o) && h('span.kucuk', {}, lobiNotu(d, o))),
      yoneticiyim && o.id !== d.ben.id
        && h('button.baglanti', { type: 'button', 'aria-label': `${o.ad} çıkar`, onclick: () => e.cikar(o.id) }, 'Çıkar')))),
    BILDIRIM[bildirimDurumu()](e),
    n >= 4 && kadro(d),
    ...oyunAyarlari(d, e, yoneticiyim),
    telefonAyarlari(e),
    cizgisiz('Odadan çık', e.ayril),
    h('footer.dip', {},
      yoneticiyim
        ? [(n < 4 || !d.baslar) && h('p', {}, n < 4 ? `Başlamak için ${4 - n} kişi daha gerek.` : 'Bu kadro için kişi az. Vampiri ya da bir rolü azalt.'),
          dugme('Oyunu başlat', e.baslat, { disabled: !d.baslar })]
        : h('p', {}, 'Odayı açan başlatınca roller dağıtılacak.')));
}

// Bütün rollerde aynı düzen ve aynı satır sayısı kullanılır.
function rolNotu(d) {
  const { rol, ortaklar, gorduklerim, hasmi, muradina_erdi: erdi, yarali } = d.ben;
  if (rol === 'usak') return `Efendilerin: ${adlar(d, ortaklar)}. Seni tanımıyorlar.`;
  if (rol === 'hasim') {
    return erdi ? 'Hedefin oylamayla gitti, kazandın. Şimdi sağ kalmaya bak.' : `Hedefin: ${kisi(d, hasmi)?.ad ?? 'kalmadı'}. Köye onu oylat.`;
  }
  if (rol === 'pehlivan' && yarali) return 'Gece saldırıya uğradın ve direndin. Bir daha dayanamazsın.';
  if (rol === 'vampir') return ortaklar.length ? `Ortakların: ${adlar(d, ortaklar)}` : 'Bu köyde tek başınasın.';
  if (rol === 'falci' && gorduklerim.length) {
    return gorduklerim.map((g) => `${kisi(d, g.id)?.ad}: ${g.vampir ? 'vampir' : 'vampir değil'}`).join(', ');
  }
  return {
    koylu: 'Vampirleri bulup oyla gönder.',
    hekim: 'Her gece bir kişiyi korursun.',
    falci: 'Her gece birinin vampir olup olmadığını öğrenirsin.',
    avci: 'Vampirler seni öldürürse birini de sen götürürsün.',
    deli: 'Köyü kandır, oylamayla gitmeyi başar.',
    muhtar: 'Oylamada senin oyun iki sayılır.',
    cilingir: 'Kilitlediğin kişi o gece hiçbir şey yapamaz.',
    pehlivan: 'İlk saldırıdan sağ çıkarsın.',
  }[rol];
}

function rolKarti(d, e) {
  const benim = d.ben.gulyabani && d.ben.rol === 'vampir' ? 'gulyabani' : d.ben.rol;
  const sevdigi = kisi(d, d.ben.sevdigi);
  return h('button.bohca', { type: 'button', onpointerdown: e.goster, onkeydown: e.gosterTus, oncontextmenu: (o) => o.preventDefault() },
    h('span.kapali', {}, h('span.dugum', { 'aria-hidden': 'true' }), h('span', {}, d.faz === 'rol' ? 'Rolünü görmek için basılı tut' : 'Rolün ve notların burada. Görmek için basılı tut.')),
    h('span.acik', {},
      d.faz === 'rol' && portre(benim, 'gece'),
      h('strong', {}, ROLLER[benim].sen),
      h('span', {}, rolNotu(d)),
      sevdigi && h('span', {}, `Sevdiğin: ${sevdigi.ad}. Biriniz ölürse öteki de ölür.`)));
}

export function rol(d, e) {
  return h('section.rol', {},
    h('header.ust', {}, h('h1', {}, 'Rolün hazır'), sayac()),
    rolKarti(d, e),
    h('p', {}, 'Telefonu kendine çevir. Parmağını çekince yazı kapanır.'));
}

export function aksam(d) {
  const olay = OLAYLAR[d.olay];
  return h('section.aksam', {},
    geceSahnesi(d.gece > 1, d.olay),
    h('div.alt', {},
      h('h1', {}, `${d.gece}. gece`),
      olay && h('div.olay', {}, motif(d.olay, 72), h('p', {}, h('strong', {}, olay[0]), h('span', {}, olay[1]))),
      h('p', {}, 'Konuşmayın, telefonu kendinize çevirin. Birazdan herkes üç kez bir karta dokunacak.'),
      h('p.sayi', {}, sayac())));
}

export function gece(d, e, secili) {
  const n = d.soru.kartlar.length;
  const { yonerge } = ROLLER[d.ben.canli ? d.ben.rol : 'koylu'];
  return h('section.gece', {},
    h('header.ust', {}, h('span', {}, `${d.gece}. gece`), h('span', {}, `Tur ${d.tur}/3`), sayac()),
    h('p.islem', {}, `${d.soru.a} ${d.soru.islem} ${d.soru.b}`),
    h('p.yonerge', {}, yonerge),
    h('p.onceki', {}, d.soru.onceki),
    h('div.kartlar', { style: `--sutun:${n <= 8 ? 2 : n <= 15 ? 3 : 4}`, class: `kartlar ${n <= 8 ? 'genis' : n <= 12 ? 'orta' : 'dar'}` },
      d.soru.kartlar.map((k) => {
        const o = kisi(d, k.id);
        return h('button.kart', {
          type: 'button', 'aria-pressed': String(secili === k.id), onclick: (olay) => e.geceSec(k.id, olay.currentTarget),
        }, geceFoto(o), h('span.no', {}, String(k.sayi)), h('span.ad', {}, o.ad));
      })));
}

export function seyirci(d, e) {
  return h('section.aksam', {},
    geceSahnesi(false),
    h('div.alt', {},
      h('h1', {}, 'Oyun sürüyor'),
      h('p', {}, 'Bu el bitince sen de katılacaksın. Ekranı açık bırak.'),
      cizgisiz('Odadan çık', e.ayril)));
}

const OLUM = [(ad) => `${ad} sabaha çıkmadı.`, (ad) => `${ad} kapıyı açmadı.`, (ad) => `${ad} için çan çaldı.`];

// Gece ölenler sırayla basılır. Dizi sabit aralıklıdır, sesler de aynı anlara kurulur.
const olenler = (d) => ['kurban', 'ikinci', 'avlanan', 'sevdali'].map((neden) => [neden, kisi(d, d.haber[neden])]).filter(([, o]) => o);
export const sabahAnlari = (d) => (hareketsiz() ? [0] : Array.from({ length: Math.max(1, olenler(d).length) }, (_, i) => 700 + i * 1100));

const NASIL_OLDU = {
  ikinci: (o) => `Dolunayda ikinci bir kapı daha çalındı: ${o.ad} öldü.`,
  avlanan: (o) => `Avcının son kurşunu boşa gitmedi: ${o.ad} de öldü.`,
  sevdali: (o) => `${o.ad} sevdiğinin acısına dayanamadı.`,
};

export function sabah(d) {
  const [ilk, ...sonrakiler] = olenler(d);
  const anlar = sabahAnlari(d);
  const dugun = d.olay === 'dugun';
  return h('section.haber.sabah', {},
    h('header.ust', {}, h('span', {}, `${d.gece}. sabah`), sayac()),
    vurus(anlar[0], ilk ? foto(ilk[1], '.buyuk') : motif(dugun ? 'dugun' : 'kapi', 176)),
    h('div', sonra(anlar[0] + 400),
      h('h1', {}, ilk ? OLUM[(d.gece + d.el) % OLUM.length](ilk[1].ad) : 'Bu gece kimse eksilmedi.'),
      h('p', {}, ilk ? neydi(ilk[1])
        : dugun ? 'Düğün sabaha kadar sürdü, vampirler kimseye yaklaşamadı.' : 'Vampirler geç kaldı ya da birileri onları durdurdu.')),
    sonrakiler.length > 0 && h('ul.ardindan', {}, sonrakiler.map(([neden, o], i) => h('li', {},
      neden === 'sevdali' && h('span', sonra(anlar[i + 1] - 500), iplik()),
      vurus(anlar[i + 1], foto(o, '.orta'), neden === 'avlanan' && lekeler(o.id)),
      h('p', sonra(anlar[i + 1] + 300), NASIL_OLDU[neden](o), ' ', neydi(o))))),
    d.ayar.salgin && h('p.not', sonra(anlar.at(-1) + 600), 'Köyde salgın var. Rolün değişmiş olabilir, tartışmada bohçana bak.'),
    menuSahnesi());
}

const tahminEder = (d) => !d.ben.canli && ['gece', 'oylama'].includes(d.ben.neden);

const elenenNotu = (d) => (!tahminEder(d) ? 'Elendin. Bildiklerini kendine sakla.'
  : d.ben.tahmin ? `Tahminin: ${kisi(d, d.ben.tahmin)?.ad}. Oylama bitene kadar değiştirebilirsin.`
    : 'Elendin. Sence vampir kim? Kimse görmez, doğru bilen köylüye puan yazılır.');

const adaylar = (d, sec, secili, kapali, ek = () => null) => h('div.adaylar', {}, yasayanlar(d).filter((o) => o.id !== d.ben.id).map((o) => h('button.aday', {
  type: 'button', 'data-id': o.id, disabled: kapali, 'aria-pressed': String(secili === o.id), onclick: () => sec(o.id),
}, foto(o), h('span.ad', {}, o.ad), ek(o))));

export function tartisma(d, e, istedim) {
  const canli = yasayanlar(d);
  const gerek = Math.floor(canli.length / 2) + 1;
  return h('section.tartisma', {},
    h('div.satir', {}, h('p.buyuksayi', {}, sayac()), sesDugmesi(e)),
    h('h1', {}, 'Kim yalan söylüyor?'),
    ['kisa_gun', 'gizli_sandik'].includes(d.olay) && h('div.gunolay', {}, motif(d.olay, 56),
      h('p', {}, d.olay === 'kisa_gun' ? 'Bugün kısa, süreniz yarı yarıya.' : 'Bu oylamada kimin kime oy verdiği açıklanmayacak.')),
    h('ul.koy', { class: d.oyuncular.filter((o) => !o.seyirci).length > 8 ? 'koy sik' : 'koy' }, d.oyuncular.filter((o) => !o.seyirci).map((o) => h('li', { class: o.canli ? null : 'gitti' },
      foto(o), h('span.ad', {}, o.ad), !o.canli && o.rol && h('span.kucuk', {}, rolAdi(o.rol))))),
    d.ben.canli && rolKarti(d, e),
    tahminEder(d) && [h('h2', {}, 'Tahminin'), adaylar(d, e.tahminEt, d.ben.tahmin, false)],
    h('button.baglanti', { type: 'button', onclick: e.ayrilSor }, 'Oyundan ayrıl'),
    h('footer.dip', {},
      d.ben.canli
        ? [h('p', {}, `Oylama için ${gerek} kişi istemeli.`), verenler(d),
          dugme([im('sandik'), istedim ? 'Oylamayı istedin' : 'Oylamaya geç'], e.oylamaIste, { disabled: istedim })]
        : h('p', {}, elenenNotu(d))));
}

// Her oy bir damgadır. Kimin verdiği görünmez, yalnızca kaç kişinin verdiği görünür.
export const verenler = (d) => h('p.verenler', { 'data-veren': true, 'aria-label': `${yasayanlar(d).length} kişiden ${d.veren} kişi tamam` },
  yasayanlar(d).map((_, i) => h('i', { class: i < d.veren ? 'dolu' : null })), h('span', {}, `${d.veren} / ${yasayanlar(d).length}`));

export const oyDugmeleri = (e, secili, verildi) => h('div.ikili', {},
  dugme('Boş oy', () => e.oyVer(null), { class: 'dugme ikincil', 'aria-pressed': String(verildi === null) }),
  dugme(verildi && verildi === secili ? 'Oyun alındı' : 'Oyumu ver', () => e.oyVer(secili), { disabled: !secili || verildi === secili }));

export function oylama(d, e, secili, verildi) {
  const canli = yasayanlar(d).filter((o) => o.id !== d.ben.id);
  return h('section.oylama', { class: canli.length <= 4 ? 'oylama az' : 'oylama' },
    h('header.ust', {}, h('h1', {}, 'Köyden kim gitsin?'), sayac()),
    d.ben.canli
      ? adaylar(d, e.adaySec, secili, false, (o) => verildi === o.id && h(`span.muhur${e.tazeOy() ? '.taze' : ''}`, {}, im('sandik', 40)))
      : adaylar(d, e.tahminEt, d.ben.tahmin, !tahminEder(d)),
    h('footer.dip', {},
      verenler(d),
      d.ben.canli
        ? oyDugmeleri(e, secili, verildi)
        : h('p', {}, elenenNotu(d))));
}

const oyArasi = (d) => Math.min(260, 3600 / Math.max(1, d.haber.oylar.length));
export const oyAnlari = (d) => (hareketsiz() ? [] : d.haber.oylar.map((_, i) => 500 + i * oyArasi(d)));
export const hukumAni = (d) => (hareketsiz() ? 0 : d.haber.oylar.length ? 900 + d.haber.oylar.length * oyArasi(d) : 1600);

// Oylar kime verildiyse onun altında toplanır. Sıra ilk oyun düşüşüne göredir, sonucu önceden söylemez.
// Sayı yazılmaz: muhtarın iki oyu ortaya çıkar.
function dokum(d) {
  const kime = new Map();
  d.haber.oylar.forEach((oy, i) => kime.set(oy.kime, [...(kime.get(oy.kime) ?? []), [oy.kim, i]]));
  const sirali = [...kime].sort((a, b) => (a[0] === null) - (b[0] === null));
  const an = (i) => ({ style: `--v:${oyAnlari(d)[i] ?? 0}ms` });
  return h('ul.dokum', {}, sirali.map(([id, oylar]) => h('li', {},
    h('div.kime', an(oylar[0][1]), id ? foto(kisi(d, id)) : im('sandik', 44), h('strong', {}, id ? kisi(d, id)?.ad : 'Boş oy')),
    h('ul', {}, oylar.map(([kim, i]) => h('li.oy', an(i), foto(kisi(d, kim)), h('span', {}, kisi(d, kim)?.ad)))))));
}

export function sonuc(d) {
  const o = kisi(d, d.haber.giden);
  const s = kisi(d, d.haber.sevdali);
  const baslik = {
    gitti: () => `Köy ${o.ad} için karar verdi.`,
    esit: () => 'Oylar eşit çıktı, kimse gitmedi.',
    bos: () => 'Boş oylar ağır bastı, kimse gitmedi.',
  }[d.haber.sebep]();
  const gizli = d.olay === 'gizli_sandik';
  const an = hukumAni(d);
  return h('section.haber.sonuc', { style: `--v:${an}ms;--ara:${oyArasi(d)}ms;--n:${Math.max(1, d.haber.oylar.length)}` },
    h('header.ust', {}, h('span', {}, 'Oylama sonucu'), sayac()),
    h('div.kursu', {},
      h('div.bekleyen', { 'aria-hidden': 'true' }, gizli ? motif('gizli_sandik', 144) : im('sandik', 144), h('h1', {}, 'Sandık açılıyor')),
      h('div.hukum', {},
        h('div.basili', {},
          o ? [vurus(an, foto(o, '.buyuk'), lekeler(o.id)), o.rol && vurus(an + 350, portre(o.rol))]
            : vurus(an, d.haber.sebep === 'esit' ? motif('esit', 144) : im('sandik', 144))),
        h('div', sonra(an + 300), h('h1', {}, baslik), o && h('p', {}, neydi(o))))),
    s && h('ul.ardindan', {}, h('li', {},
      h('span', sonra(an + 700), iplik()), vurus(an + 1200, foto(s, '.orta')), h('p', sonra(an + 1500), `${s.ad} sevdiğinin ardından gitti. ${neydi(s)}`))),
    gizli ? h('p.not', {}, 'Sandık gizliydi, oylar açıklanmıyor.') : dokum(d));
}

const SON = {
  koy: ['Köy kurtuldu.', 'Son vampir de gitti.', 'koylu'],
  vampir: ['Köy vampirlere kaldı.', 'Vampirler sayıca yetişti.', 'vampir'],
  deli: ['Deli herkesi kandırdı.', 'Köy onu kendi eliyle gönderdi.', 'deli'],
};

const akibet = (a, id) => (a.kurtulan === id ? 'Hekim yetişti.' : a.direnen === id ? 'Direndi, yaralı kurtuldu.' : a.donusen === id ? 'Vampire döndü.' : 'Sabaha çıkmadı.');

function defter(d) {
  const ad = (id) => kisi(d, id)?.ad ?? 'ayrılan biri';
  const kim = (id) => `${ad(id)} (${rolAdi(kisi(d, id) && kimligi(kisi(d, id))).toLocaleLowerCase('tr') || 'bilinmiyor'})`;
  return h('ol.defter', {}, d.defter.map(({ gece: n, aksam: a, gunduz: g }) => h('li', {},
    h('h3', {}, a.olay ? motif(a.olay, 40) : im('ay', 28), `${n}. gece${a.olay ? `, ${OLAYLAR[a.olay][0].toLocaleLowerCase('tr')}` : ''}`),
    h('p', {}, a.hedef ? `Vampirlerin hedefi: ${kim(a.hedef)}. ${akibet(a, a.hedef)}` : a.olay === 'dugun' ? 'Düğün vardı, vampirler saldıramadı.' : 'Vampirler kimseyi seçemedi.'),
    a.ikinci_hedef && h('p', {}, `İkinci hedef: ${kim(a.ikinci_hedef)}. ${akibet(a, a.ikinci_hedef)}`),
    a.korunan && !a.kurtuldu && h('p', {}, `Hekimin koruduğu: ${kim(a.korunan)}.`),
    a.bakilan && h('p', {}, `Falcının baktığı: ${kim(a.bakilan)}.${a.olay === 'sis' ? ' Sisten bir şey göremedi.' : ''}`),
    a.kilitli && h('p', {}, `Çilingirin kilitlediği: ${kim(a.kilitli)}.`),
    a.avlanan && h('p', {}, `Avcının son kurşunu: ${kim(a.avlanan)}.`),
    a.sevdali && h('p', {}, `Sevdasından ölen: ${kim(a.sevdali)}.`),
    g && h('p', {}, g.giden ? `Oylamayla giden: ${kim(g.giden)}.${g.sevdali ? ` Ardından sevdiği ${kim(g.sevdali)} de gitti.` : ''}` : 'Oylamada kimse gitmedi.'))));
}

function puanDurumu(d) {
  const sirali = d.oyuncular.filter((o) => o.puan !== null && !o.seyirci).sort((a, b) => b.puan - a.puan);
  return h('ol.puanlar', {}, sirali.map((o) => h('li', { class: o.id === d.ben.id ? 'benim' : null },
    h('span.sirasi', {}, String(1 + sirali.filter((x) => x.puan > o.puan).length)),
    foto(o), h('span.ad', {}, o.ad),
    h('span.kucuk', {}, `bu el +${o.kazanc}`), h('strong', { 'data-once': o.puan - o.kazanc }, String(o.puan)))));
}

export function bitti(d, e) {
  const hesap = new Map(d.hesap.map((x) => [x.id, x]));
  const sira = Object.keys(ROLLER);
  const oynayan = d.oyuncular.filter((o) => o.rol).sort((a, b) => sira.indexOf(kimligi(a)) - sira.indexOf(kimligi(b)));
  const [baslik, altBaslik, yuz] = SON[d.kazanan];
  const kazandi = (o) => o.neden !== 'ayrildi' && (o.ek.muradina_erdi || (d.kazanan === 'deli' ? o.rol === 'deli' : (ROLLER[o.rol].taraf ?? 'koy') === d.kazanan));
  return h('section.bitti', {},
    h('header.final', { class: `final son-${d.kazanan}` }, d.kazanan === 'vampir' ? geceSahnesi(false) : menuSahnesi(),
      vurus(500, portre(yuz)), h('h1', {}, baslik), h('p', {}, altBaslik)),
    h('div.kenarsuyu', { 'aria-hidden': 'true' }),
    ...[['Kazananlar', oynayan.filter(kazandi)], ['Ötekiler', oynayan.filter((o) => !kazandi(o))]].map(([ad, grup]) => grup.length > 0 && [h('h2', {}, ad), h('ul.kisiler', {}, grup.map((o, i) => {
      const x = hesap.get(o.id);
      return h('li', { class: o.rol === 'vampir' ? 'vampir' : null, style: `--i:${i}` },
        foto(o),
        h('span.ad', {}, o.ad, h('span.kucuk', {}, [
          x ? `${x.toplam} işlemden ${x.dogru} doğru` : ROLLER[o.rol].gece,
          o.ek.muradina_erdi && 'hedefini oylattı',
          o.ek.sevdigi && `sevdiği ${kisi(d, o.ek.sevdigi)?.ad ?? 'ayrıldı'}`].filter(Boolean).join(', '))),
        h('span.rolu', {}, rolAdi(kimligi(o))),
        portre(kimligi(o)));
    }))]),
    h('h2', {}, 'Puan durumu'),
    puanDurumu(d),
    d.defter.length > 0 && [h('h2', {}, 'Köyün defteri'), defter(d)],
    cizgisiz('Odadan çık', e.ayril),
    h('footer.dip', {}, d.yonetici === d.ben.id
      ? dugme('Aynı kişilerle yeniden', e.yeniden)
      : h('p', {}, 'Odayı açan yeni eli başlatabilir.')));
}
