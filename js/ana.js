import { oturum, girisYap, cikisYap, cagir } from './sunucu.js';
import * as ekran from './ekranlar.js';
import * as ses from './ses.js';
import { ayarDegeri, ayarYaz } from './tercih.js';
import { baskilariHazirla } from './baski.js';
import { sahneleriYukle, sacil } from './sahne.js';
import { dengeTahmini } from './denge.js';
import { SECMELI, ONERILEN, HALLER } from './roller.js';
import { bildirimleriAc, bildirimDurumu, hizmetiKaydet, bildirimleriTopla } from './bildirim.js';

const kok = document.getElementById('ekran');
const uyari = document.getElementById('uyari');
const webview = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/.test(navigator.userAgent);

const HATALAR = {
  oda_yok: 'Bu kodla açık oda yok. Kodu bir daha sor.',
  odada_degilsin: 'Bu odadan çıkarıldın.',
  kadro_dar: 'Bu kadro için kişi az. Vampiri ya da bir rolü azalt.',
  az_kisi: 'Başlamak için en az 4 kişi gerek.',
  yetki_yok: 'Bunu yalnızca odayı açan yapabilir.',
  bildirim_hazir_degil: 'Bildirim henüz kurulmadı. Gece olunca telefon ses çıkarır.',
};

let d = null;
let alindi = 0;
let istekNo = 0;
let gosterilenNo = 0;
let zamanlayici;
let cizilen = '';
let sonFaz = null;
let sonKisi = 0;
let sonSaniye = null;
let secim = { yer: '', hedef: undefined, verildi: undefined };
let kilit = null;
let girisli = false;
let oyAni = -1e4;
let siradaki;
let karne = null;
let gelenler = null;
let tanidik = new Set();
const acikBolumler = new Set();
const dengeler = new Map();

const yer = () => `${d.el}/${d.gece}/${d.faz}/${d.tur}`;
const kalan = () => (d?.kalan_ms == null ? null : Math.max(0, d.kalan_ms - (performance.now() - alindi)));
const saklanan = () => localStorage.getItem('oda');

let uyariSonu;
function haberVer(metin) {
  uyari.textContent = metin;
  uyari.hidden = false;
  clearTimeout(uyariSonu);
  uyariSonu = setTimeout(() => { uyari.hidden = true; }, 5000);
}

async function dene(is) {
  uyari.hidden = true;
  try {
    return await is();
  } catch (hata) {
    const anahtar = Object.keys(HATALAR).find((k) => hata.message?.includes(k));
    haberVer(anahtar ? HATALAR[anahtar] : 'Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.');
    return undefined;
  }
}

const ortamTuru = () => (!d || d.faz === 'lobi' || d.faz === 'bitti' ? 'menu' : document.body.dataset.zaman);

function yerlestir(dugum, zaman, gecisli) {
  siradaki = () => {
    document.body.dataset.zaman = zaman;
    document.querySelector('meta[name=theme-color]').content = zaman === 'gece' ? '#1B211F' : '#D9DED2';
    kok.replaceChildren(dugum);
    ses.ortamiAyarla(ortamTuru());
    sayaclariYaz();
  };
  const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;
  if (!gecisli || hareketsiz || !document.startViewTransition) { siradaki(); return; }
  // Eski ekranın görüntüsünde açık rol kalmasın.
  document.body.classList.remove('tutuluyor');
  document.documentElement.classList.add('gecis');
  ses.kumas();
  const gecis = document.startViewTransition(() => siradaki());
  gecis.ready.catch(() => {});
  gecis.finished.finally(() => document.documentElement.classList.remove('gecis'));
}

function sayfaGoster(kod) {
  const sayfa = history.state?.sayfa;
  const degisti = sayfaGoster.son !== undefined && sayfaGoster.son !== (sayfa ?? '');
  sayfaGoster.son = sayfa ?? '';
  const dugum = sayfa ? ekran[sayfa](eylem) : girisli ? ekran.kapi(eylem, kod) : ekran.giris(eylem, webview);
  yerlestir(dugum, 'gunduz', degisti);
  if (degisti) scrollTo(0, 0);
}

function kapiyiGoster(kod) {
  if (history.state?.sayfa) history.replaceState(null, '');
  clearTimeout(zamanlayici);
  d = null; cizilen = ''; gelenler = null; sonFaz = null; gosterilenNo = istekNo;
  localStorage.removeItem('oda');
  sayfaGoster(kod);
}

const GECE_FAZLARI = ['rol', 'aksam', 'gece'];

function ciz() {
  if (secim.yer !== yer()) secim = { yer: yer(), hedef: d.secimim?.hedef, verildi: d.secimim ? d.secimim.hedef : undefined };
  const izleyici = !d.ben.rol && d.faz !== 'lobi' && d.faz !== 'bitti';
  const { kalan_ms, dolgu, secimim, ...gorunen } = d;
  if (GECE_FAZLARI.includes(d.faz)) gorunen.oyuncular = gorunen.oyuncular.map(({ burada, ...o }) => o);
  const imza = JSON.stringify([gorunen, d.faz === 'gece' ? null : secim, ses.sesAcik(), bildirimDurumu(),
    ...['duzey', 'ortam', 'titresim'].map(ayarDegeri), d.faz === 'lobi' && eylem.denge()]);
  if (imza === cizilen) return;
  // Açık bir seçim listesi, biri katıldı diye kapanmasın.
  if (d.faz === 'lobi' && sonFaz === 'lobi' && document.activeElement?.tagName === 'SELECT') return;
  cizilen = imza;

  const kaydirma = scrollY;
  const dugum = izleyici ? ekran.seyirci(d, eylem) : {
    lobi: () => ekran.lobi(d, eylem),
    rol: () => ekran.rol(d, eylem),
    aksam: () => ekran.aksam(d),
    gece: () => ekran.gece(d, eylem, secim.hedef),
    sabah: () => ekran.sabah(d),
    tartisma: () => ekran.tartisma(d, eylem, secim.verildi !== undefined),
    oylama: () => ekran.oylama(d, eylem, secim.hedef, secim.verildi),
    sonuc: () => ekran.sonuc(d),
    bitti: () => ekran.bitti(d, eylem),
  }[d.faz]();
  yerlestir(dugum, izleyici || GECE_FAZLARI.includes(d.faz) ? 'gece' : 'gunduz', sonFaz !== null && sonFaz !== d.faz);
  if (sonFaz === d.faz) scrollTo(0, kaydirma);
}

function fazDegisti() {
  scrollTo(0, 0);
  document.body.classList.remove('tutuluyor');
  if (sonFaz === null) return;
  if (d.faz === 'aksam') {
    ses.geceCagrisi();
    if (ayarDegeri('titresim') === 'acik') navigator.vibrate?.([200, 100, 200]);
  } else if (d.faz === 'gece') {
    bildirimleriTopla();
  } else if (d.faz === 'sabah') {
    if (d.haber.kurban) ses.can(); else ses.huzur();
  } else if (d.faz === 'sonuc') {
    const hukum = yer();
    setTimeout(() => { if (d && yer() === hukum) ses.davul(); }, ekran.HUKUM_GECIKMESI(d));
  } else if (d.faz === 'bitti') {
    ses.ezgi(d.kazanan);
    sacil(d.kazanan);
  }
}

function sonrakiniKur(gecikme) {
  clearTimeout(zamanlayici);
  if (gecikme === undefined) {
    gecikme = 2500;
    const k = kalan();
    if (k !== null) {
      // Faz ya da tur dönümünde beklemeden sor, ama telefonlar aynı ana yığılmasın.
      const donum = d.faz === 'gece' ? k - (3 - d.tur) * d.tur_sn * 1000 : k;
      gecikme = Math.min(gecikme, Math.max(300, donum + 60 + Math.random() * 200));
    }
  }
  zamanlayici = setTimeout(yenile, gecikme);
}

async function yenile() {
  const kod = saklanan();
  if (!kod) return;
  clearTimeout(zamanlayici);
  const no = ++istekNo;
  let yeni;
  try {
    yeni = await cagir('durum', { p_kod: kod });
  } catch (hata) {
    if (kod !== saklanan()) return;
    if (/oda_yok|odada_degilsin/.test(hata.message)) {
      haberVer(/oda_yok/.test(hata.message) ? 'Oda kapandı.' : HATALAR.odada_degilsin);
      kapiyiGoster();
      return;
    }
    haberVer('Bağlantı koptu, yeniden deneniyor.');
    sonrakiniKur(3000);
    return;
  }
  if (no < gosterilenNo || kod !== saklanan()) return;
  gosterilenNo = no;
  d = yeni;
  alindi = performance.now();
  baskilariHazirla(d.oyuncular);
  const degisti = sonFaz !== d.faz;
  const idler = d.oyuncular.map((o) => o.id);
  tanidik = gelenler ?? new Set(idler);
  gelenler = new Set(idler);
  ciz();
  if (degisti) fazDegisti();
  if (d.faz === 'lobi' && sonFaz === 'lobi' && d.oyuncular.length > sonKisi) ses.tahta();
  sonFaz = d.faz;
  sonKisi = d.oyuncular.length;
  uyanikTut();
  sonrakiniKur();
}

function sayaclariYaz() {
  let k = kalan();
  if (k === null) return;
  if (d.faz === 'gece') k -= (3 - d.tur) * d.tur_sn * 1000;
  const sn = Math.max(0, Math.ceil(k / 1000));
  const metin = `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`;
  for (const el of kok.querySelectorAll('[data-sayac]')) {
    if (el.textContent !== metin) el.textContent = metin;
    el.classList.toggle('azaldi', sn <= 10 && (d.faz === 'oylama' || d.faz === 'tartisma'));
  }
  if (d.faz === 'oylama' && sn !== sonSaniye && sn > 0) {
    if (sn <= 10) ses.tik();
    if (sn <= 5 || sn % 2 === 0) ses.kalp();
  }
  sonSaniye = sn;
}

async function uyanikTut() {
  if (kilit && !kilit.released) return;
  if (document.visibilityState !== 'visible' || !d || d.faz === 'bitti') return;
  kilit = await navigator.wakeLock?.request('screen').catch(() => null);
}

const hamle = (p_hedef) => cagir('sec', {
  p_kod: d.kod, p_el: d.el, p_gece: d.gece, p_faz: d.faz, p_tur: d.tur, p_hedef,
});

const odaAdresi = (kod) => `${location.origin}${location.pathname}#${kod}`;

async function odayaGir(kod) {
  kod = kod.trim().toUpperCase();
  if (kod.length !== 5) { haberVer('Oda kodu 5 harflidir.'); return false; }
  const giren = await dene(() => cagir('odaya_gir', { p_kod: kod }));
  if (!giren) return false;
  localStorage.setItem('oda', giren);
  await yenile();
  return true;
}

async function kopyala(metin) {
  await navigator.clipboard.writeText(metin);
  haberVer('Bağlantı kopyalandı.');
}

const eylem = {
  adres: odaAdresi,
  giris: () => dene(girisYap),
  cikis: () => dene(async () => { await cikisYap(); girisli = false; sayfaGoster(); }),
  kopyala: () => dene(() => kopyala(location.href)),
  ses: () => { ses.sesiDegistir(); eylem.tazele(); },
  tazele: () => { if (d) ciz(); else sayfaGoster(document.getElementById('kod')?.value); },
  sayfa: (sayfa) => {
    history.pushState({ sayfa }, '');
    if (sayfa === 'karne') dene(async () => { karne = await cagir('karnem'); if (history.state?.sayfa === 'karne' && !d) sayfaGoster(); });
    sayfaGoster();
  },
  karnem: () => karne,
  geri: () => history.back(),
  tazeOy: () => performance.now() - oyAni < 600,
  katil: (kod) => odayaGir(kod),
  odaAc: () => dene(async () => {
    localStorage.setItem('oda', await cagir('oda_ac'));
    await yenile();
  }),
  paylas: () => dene(async () => {
    const adres = odaAdresi(d.kod);
    if (!navigator.share) return kopyala(adres);
    try {
      await navigator.share({ title: 'Vampir Köylü', text: `Odaya katıl, kod: ${d.kod}`, url: adres });
    } catch (hata) {
      if (hata.name !== 'AbortError') throw hata;
    }
  }),
  acikMi: (ad) => acikBolumler.has(ad),
  bolumAc: (ad, acik) => { if (acik) acikBolumler.add(ad); else acikBolumler.delete(ad); },
  yeniMi: (id) => !tanidik.has(id),
  ayarla: (p_ayar) => dene(async () => { await cagir('ayar_yaz', { p_kod: d.kod, p_ayar }); await yenile(); }),
  onerilen: () => eylem.ayarla(ONERILEN),
  ayarDegisik: () => Object.entries(ONERILEN).some(([k, v]) => d.ayar[k] !== v),
  tercih: (ad, deger) => {
    ayarYaz(ad, deger);
    ses.duzeyiUygula();
    ses.ortamiAyarla(ortamTuru());
    if (ad === 'duzey') ses.tahta();
    if (ad === 'titresim' && deger === 'acik') navigator.vibrate?.(80);
    eylem.tazele();
  },
  denge: () => {
    if (!d.baslar) return null;
    const n = d.oyuncular.length;
    const roller = SECMELI.filter((r) => d.ayar[r] && r !== 'gulyabani');
    const hal = Object.fromEntries(['gulyabani', ...Object.keys(HALLER)].map((x) => [x, d.ayar[x]]));
    const { vampir } = d.ayar;
    const ad = [n, vampir, roller, Object.values(hal)].join('/');
    if (!dengeler.has(ad)) {
      dengeler.set(ad, null);
      setTimeout(() => {
        const s = dengeTahmini(n, vampir, roller, hal, n > 14 ? 250 : 600);
        const [koy, deli] = [s.koy, s.deli].map((x) => Math.round(x * 20) * 5);
        dengeler.set(ad, { koy, deli, vampir: 100 - koy - deli });
        if (d?.faz === 'lobi') ciz();
      }, 50);
    }
    return dengeler.get(ad);
  },
  cikar: (p_kisi) => dene(async () => { await cagir('oyuncu_cikar', { p_kod: d.kod, p_kisi }); await yenile(); }),
  baslat: () => dene(async () => { await cagir('oyunu_baslat', { p_kod: d.kod }); await yenile(); }),
  yeniden: () => dene(async () => { await cagir('yeniden', { p_kod: d.kod }); await yenile(); }),
  ayril: () => dene(async () => { await cagir('odadan_cik', { p_kod: d.kod }); kapiyiGoster(); }),
  ayrilSor: (olay) => {
    const b = olay.currentTarget;
    if (b.dataset.emin) { eylem.ayril(); return; }
    b.dataset.emin = '1';
    b.textContent = 'Emin misin? Elenirsin, rolün açıklanır.';
  },
  bildirimAc: () => dene(async () => { await bildirimleriAc(); ciz(); }),
  goster: () => document.body.classList.add('tutuluyor'),
  gosterTus: (olay) => { if (olay.key === ' ' || olay.key === 'Enter') { olay.preventDefault(); eylem.goster(); } },
  geceSec: (id, kart) => {
    secim.hedef = id;
    for (const k of kok.querySelectorAll('.kart')) k.setAttribute('aria-pressed', String(k === kart));
    dene(() => hamle(id));
  },
  adaySec: (id) => { secim.hedef = id; ciz(); },
  oyVer: (id) => dene(async () => {
    const buYer = secim.yer;
    await hamle(id);
    if (secim.yer === buYer) { secim.hedef = id ?? undefined; secim.verildi = id; oyAni = performance.now(); }
    ses.muhur();
    await yenile();
  }),
  tahminEt: (p_hedef) => dene(async () => {
    d.ben.tahmin = p_hedef;
    ciz();
    await cagir('tahmin_et', { p_kod: d.kod, p_hedef });
  }),
  oylamaIste: () => dene(async () => {
    const buYer = secim.yer;
    await hamle(null);
    if (secim.yer === buYer) secim.verildi = null;
    await yenile();
  }),
};

for (const olay of ['pointerup', 'pointercancel', 'keyup', 'blur']) {
  addEventListener(olay, () => document.body.classList.remove('tutuluyor'));
}
addEventListener('pointerdown', ses.uyandir, { capture: true });
addEventListener('pointerup', () => {
  ses.uyandir();
  setTimeout(() => ses.ortamiAyarla(ortamTuru()), 100);
}, { capture: true });
// Gece ekranlarında dokunma sesi yok, kimin ne zaman bastığı duyulmasın.
addEventListener('click', (olay) => {
  if (document.body.dataset.zaman === 'gunduz' && olay.target.closest('button, summary')) ses.dokun();
}, { capture: true });

// Uygulama değiştirici önizlemesinde rol ya da gece ekranı görünmesin.
document.addEventListener('visibilitychange', () => {
  const gizli = document.visibilityState === 'hidden';
  document.body.classList.toggle('ortulu', gizli);
  if (gizli) ses.ortamiAyarla(null);
  else { ses.ortamiAyarla(ortamTuru()); yenile(); }
});
addEventListener('hashchange', () => basla());
addEventListener('popstate', () => { if (!d && !location.hash) sayfaGoster(); });

setInterval(sayaclariYaz, 200);

async function basla() {
  const adresteki = location.hash.slice(1).toUpperCase();
  if (/^[A-Z]{5}$/.test(adresteki)) {
    sessionStorage.setItem('bekleyen', adresteki);
    history.replaceState(null, '', location.pathname + location.search);
  }
  girisli = !!await dene(oturum);
  const donus = new URLSearchParams(location.search);
  if (donus.has('code') || donus.has('error')) {
    history.replaceState(null, '', location.pathname);
    if (!girisli) haberVer('Giriş tamamlanmadı. Yeniden dene.');
  }
  if (!girisli) { sayfaGoster(); return; }
  const bekleyen = sessionStorage.getItem('bekleyen');
  sessionStorage.removeItem('bekleyen');
  if (bekleyen) {
    if (!await odayaGir(bekleyen)) kapiyiGoster(bekleyen);
  } else if (saklanan()) {
    await yenile();
  } else {
    kapiyiGoster();
  }
}

hizmetiKaydet();
basla();
setTimeout(sahneleriYukle, 1500);
