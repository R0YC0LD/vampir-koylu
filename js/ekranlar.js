import qrcode from '../kutuphane/qrcode.mjs';
import { h, svg } from './h.js';
import { foto, geceFoto } from './baski.js';
import { bildirimDurumu } from './bildirim.js';
import { sesAcik } from './ses.js';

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
const rolAdi = (rol) => (rol === 'vampir' ? 'Vampir' : 'Köylü');
const adlar = (d, idler) => idler.map((id) => kisi(d, id)?.ad).join(', ');

export function giris(e, webview) {
  return h('section.giris', {},
    h('div.sahne', { 'aria-hidden': 'true' }),
    h('div.alt', {},
      h('h1', {}, 'Vampir Köylü'),
      h('p', {}, 'Aynı odada oturun, herkes kendi telefonuna baksın. Rolleri telefon dağıtır.'),
      webview
        ? [h('p.not', {}, 'Bu uygulamanın içindeki tarayıcıda Google girişi çalışmaz. Bağlantıyı kopyalayıp Chrome veya Safari’de aç.'),
          dugme('Bağlantıyı kopyala', e.kopyala)]
        : h('button.google', { type: 'button', onclick: e.giris }, svg(GOOGLE), 'Google ile giriş yap')));
}

export function kapi(e, bekleyen) {
  const kutu = h('input.kod', {
    id: 'kod', name: 'kod', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters',
    spellcheck: 'false', inputmode: 'text', enterkeyhint: 'go', placeholder: '·····', value: bekleyen ?? '',
    oninput: () => { kutu.value = kutu.value.toUpperCase().replace(/[^A-Z]/g, ''); },
  });
  return h('section.kapi', {},
    h('header.ust', {}, h('h1', {}, 'Vampir Köylü'), sesDugmesi(e)),
    h('form', { onsubmit: (olay) => { olay.preventDefault(); e.katil(kutu.value); } },
      h('label', { for: 'kod' }, 'Oda kodu'),
      kutu,
      h('button.dugme', { type: 'submit' }, 'Odaya katıl')),
    h('div.kenarsuyu', { 'aria-hidden': 'true' }),
    h('div.ac', {},
      h('p', {}, 'Kod yoksa odayı sen aç, arkadaşların telefonuyla kodu okutsun.'),
      h('button.dugme.ikincil', { type: 'button', onclick: e.odaAc }, 'Yeni oda aç')),
    cizgisiz('Hesaptan çık', e.cikis));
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
  kapali: (e) => dugme('Gece bildirimini aç', e.bildirimAc, { class: 'dugme ikincil' }),
  acik: () => h('p.not', {}, 'Gece bildirimi açık.'),
  engelli: () => h('p.not', {}, 'Bildirim engelli. Tarayıcının site ayarlarından izin verebilirsin.'),
  'ana-ekran': () => h('p.not', {}, 'iPhone’da gece bildirimi için: Paylaş, Ana Ekrana Ekle, sonra oyunu oradan aç.'),
  yok: () => h('p.not', {}, 'Bu tarayıcı bildirim desteklemiyor. Gece olunca telefon ses çıkarır.'),
};

export function lobi(d, e) {
  const yoneticiyim = d.yonetici === d.ben.id;
  const n = d.oyuncular.length;
  return h('section.lobi', {},
    h('header.davet', {},
      h('div', {},
        h('p', {}, 'Oda kodu'),
        h('p.odakodu', {}, d.kod),
        cizgisiz('Bağlantıyı gönder', e.paylas)),
      h('button.qr', { type: 'button', 'aria-label': 'Kodu büyüt', onclick: (o) => o.currentTarget.classList.toggle('buyuk') },
        qr(e.adres(d.kod)))),
    h('div.satir', {}, h('h2', {}, n === 1 ? 'Şimdilik yalnızsın' : `${n} kişi geldi`), sesDugmesi(e)),
    h('ul.kisiler', {}, d.oyuncular.map((o) => h('li', { class: o.burada ? null : 'uzakta' },
      foto(o),
      h('span.ad', {}, o.ad),
      o.id === d.yonetici && h('span.kucuk', {}, 'odayı açan'),
      yoneticiyim && o.id !== d.ben.id
        && h('button.baglanti', { type: 'button', 'aria-label': `${o.ad} çıkar`, onclick: () => e.cikar(o.id) }, 'Çıkar')))),
    BILDIRIM[bildirimDurumu()](e),
    cizgisiz('Odadan çık', e.ayril),
    h('footer.dip', {},
      yoneticiyim
        ? [h('p', {}, n < 4 ? `Başlamak için ${4 - n} kişi daha gerek.` : `${n} kişide ${d.vampir_sayisi} vampir olacak.`),
          dugme('Oyunu başlat', e.baslat, { disabled: n < 4 })]
        : h('p', {}, 'Odayı açan başlatınca roller dağıtılacak.')));
}

// Bütün rollerde aynı düzen ve aynı satır sayısı kullanılır.
function rolKarti(d, e) {
  const vampir = d.ben.rol === 'vampir';
  const ortak = d.ben.ortaklar.length ? `Ortakların: ${adlar(d, d.ben.ortaklar)}` : 'Bu köyde tek başınasın.';
  return h('button.bohca', { type: 'button', onpointerdown: e.goster, onkeydown: e.gosterTus, oncontextmenu: (o) => o.preventDefault() },
    h('span.kapali', {}, h('span.dugum', { 'aria-hidden': 'true' }), h('span', {}, 'Rolünü görmek için basılı tut')),
    h('span.acik', {},
      h('strong', {}, vampir ? 'Vampirsin' : 'Köylüsün'),
      h('span', {}, vampir ? ortak : 'Vampirleri bulup oyla gönder.')));
}

export function rol(d, e) {
  return h('section.rol', {},
    h('header.ust', {}, h('h1', {}, 'Rolün hazır'), sayac()),
    rolKarti(d, e),
    h('p', {}, 'Telefonu kendine çevir. Parmağını çekince yazı kapanır.'));
}

export function aksam(d) {
  return h('section.aksam', {},
    h('div.sahne', { 'aria-hidden': 'true' }),
    h('div.alt', {},
      h('h1', {}, `${d.gece}. gece`),
      h('p', {}, 'Konuşmayın, telefonu kendinize çevirin. Birazdan herkes üç kez bir karta dokunacak.'),
      h('p.sayi', {}, sayac())));
}

export function gece(d, e, secili) {
  const n = d.soru.kartlar.length;
  const vampir = d.ben.rol === 'vampir' && d.ben.canli;
  const yonerge = vampir ? 'Kurbanının kartına dokun.' : 'Cevabın kartına dokun.';
  return h('section.gece', {},
    h('header.ust', {}, h('span', {}, `${d.gece}. gece`), h('span', {}, `Tur ${d.tur}/3`), sayac()),
    h('p.islem', {}, `${d.soru.a} ${d.soru.islem === '+' ? '+' : '−'} ${d.soru.b}`),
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
    h('div.sahne', { 'aria-hidden': 'true' }),
    h('div.alt', {},
      h('h1', {}, 'Oyun sürüyor'),
      h('p', {}, 'Bu el bitince sen de katılacaksın. Ekranı açık bırak.'),
      cizgisiz('Odadan çık', e.ayril)));
}

export function sabah(d) {
  const o = kisi(d, d.haber.kurban);
  return h('section.haber', {},
    h('header.ust', {}, h('span', {}, `${d.gece}. sabah`), sayac()),
    o && foto(o),
    h('h1', {}, o ? `${o.ad} sabaha çıkmadı.` : 'Bu gece kimse eksilmedi.'),
    h('p', {}, o ? 'Köylüydü.' : 'Vampirler anlaşamadı ya da geç kaldı.'),
    h('div.kenarsuyu', { 'aria-hidden': 'true' }));
}

export function tartisma(d, e, istedim) {
  const canli = yasayanlar(d);
  const gerek = Math.floor(canli.length / 2) + 1;
  return h('section.tartisma', {},
    h('p.buyuksayi', {}, sayac()),
    h('h1', {}, 'Kim yalan söylüyor?'),
    h('ul.koy', {}, d.oyuncular.filter((o) => !o.seyirci).map((o) => h('li', { class: o.canli ? null : 'gitti' },
      foto(o), h('span.ad', {}, o.ad), !o.canli && h('span.kucuk', {}, rolAdi(o.rol))))),
    d.ben.canli && rolKarti(d, e),
    h('button.baglanti', { type: 'button', onclick: e.ayrilSor }, 'Oyundan ayrıl'),
    h('footer.dip', {},
      d.ben.canli
        ? [h('p', {}, `Oylama için ${gerek} kişi istemeli, şu an ${d.veren}.`),
          dugme(istedim ? 'Oylamayı istedin' : 'Oylamaya geç', e.oylamaIste, { disabled: istedim })]
        : h('p', {}, 'Elendin. Bildiklerini kendine sakla.')));
}

export function oylama(d, e, secili, verildi) {
  const canli = yasayanlar(d);
  const digerleri = canli.filter((o) => o.id !== d.ben.id);
  return h('section.oylama', {},
    h('header.ust', {}, h('h1', {}, 'Köyden kim gitsin?'), sayac()),
    h('div.adaylar', {}, digerleri.map((o) => h('button.aday', {
      type: 'button', disabled: !d.ben.canli, 'aria-pressed': String(secili === o.id), onclick: () => e.adaySec(o.id),
    }, foto(o), h('span.ad', {}, o.ad)))),
    h('footer.dip', {},
      h('p', {}, `Oy veren: ${d.veren} / ${canli.length}`),
      d.ben.canli
        ? h('div.ikili', {},
          dugme('Boş oy', () => e.oyVer(null), { class: 'dugme ikincil', 'aria-pressed': String(verildi === null) }),
          dugme(verildi && verildi === secili ? 'Oyun alındı' : 'Oyumu ver', () => e.oyVer(secili), { disabled: !secili || verildi === secili }))
        : h('p', {}, 'Elendin, bu oylamayı izliyorsun.')));
}

export function sonuc(d) {
  const o = kisi(d, d.haber.giden);
  const baslik = {
    gitti: () => `Köy ${o.ad} için karar verdi.`,
    esit: () => 'Oylar eşit çıktı, kimse gitmedi.',
    bos: () => 'Boş oylar ağır bastı, kimse gitmedi.',
  }[d.haber.sebep]();
  return h('section.haber', {},
    h('header.ust', {}, h('span', {}, 'Oylama sonucu'), sayac()),
    o && foto(o),
    h('h1', {}, baslik),
    o && h('p', {}, o.rol === 'vampir' ? 'Vampirdi.' : 'Köylüydü.'),
    h('ul.oylar', {}, d.haber.oylar.map((oy) => h('li', {},
      h('span', {}, kisi(d, oy.kim)?.ad), h('span', {}, oy.kime ? kisi(d, oy.kime)?.ad : 'boş oy')))));
}

export function bitti(d, e) {
  const hesap = new Map(d.hesap.map((x) => [x.id, x]));
  const oynayan = d.oyuncular.filter((o) => o.rol);
  oynayan.sort((a, b) => (b.rol === 'vampir') - (a.rol === 'vampir'));
  const yoneticiyim = d.yonetici === d.ben.id;
  return h('section.bitti', {},
    h('div.sahne', { 'aria-hidden': 'true' }),
    h('h1', {}, d.kazanan === 'koy' ? 'Köy kurtuldu.' : 'Köy vampirlere kaldı.'),
    h('ul.kisiler', {}, oynayan.map((o) => {
      const x = hesap.get(o.id);
      return h('li', { class: o.rol === 'vampir' ? 'vampir' : null },
        foto(o),
        h('span.ad', {}, o.ad, h('span.kucuk', {}, x ? `${x.toplam} işlemden ${x.dogru} doğru` : 'geceleri avdaydı')),
        h('span.rolu', {}, rolAdi(o.rol)));
    })),
    cizgisiz('Odadan çık', e.ayril),
    h('footer.dip', {}, yoneticiyim
      ? dugme('Aynı kişilerle yeniden', e.yeniden)
      : h('p', {}, 'Odayı açan yeni eli başlatabilir.')));
}
