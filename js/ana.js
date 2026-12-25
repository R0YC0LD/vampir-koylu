import { oturum, girisYap, cikisYap, cagir } from './sunucu.js';
import * as ekran from './ekranlar.js';
import * as ses from './ses.js';
import { ayarDegeri, ayarYaz, hareketsiz } from './tercih.js';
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
let tahminim = {};
let secim = { yer: '', hedef: undefined, verildi: undefined };
let kilit = null;
let girisli = false;
let oyAni = -1e4;
let sahneAdi;
let sahneBasi = 0;
let puanSayildi = 0;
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

// Eski ekran kumaş gibi yukarı çekilir. Yeni ekran altında hemen hazırdır, dokunuş beklemez.
function kumasiCek(eski, eskiZaman, yeniZaman) {
  document.querySelectorAll('.cekilen, #serit').forEach((x) => x.remove());
  // Çekilen ekranda açık rol kalmasın.
  eski.querySelectorAll('.bohca .acik').forEach((x) => x.remove());
  eski.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
  const kap = document.createElement('div');
  kap.className = 'cekilen';
  kap.dataset.zaman = eskiZaman;
  kap.inert = true;
  eski.style.marginTop = `${-scrollY}px`;
  kap.append(eski);
  const parcalar = [[kap, [{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 100%)' }]]];
  // Gece ışığı yandaki telefondan fark edilmesin diye yazma suyu yalnızca gündüze geçerken.
  if (yeniZaman === 'gunduz') {
    const serit = document.createElement('div');
    serit.id = 'serit';
    parcalar.push([serit, [{ transform: 'translateY(100dvh)' }, { transform: 'translateY(-40px)' }]]);
  }
  for (const [el, kareler] of parcalar) {
    document.body.append(el);
    el.animate(kareler, { duration: 560, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' }).finished.finally(() => el.remove());
  }
  ses.kumas();
}

function yerlestir(dugum, zaman, gecisli) {
  const eski = kok.firstElementChild;
  if (gecisli && eski && !hareketsiz() && !document.hidden) {
    document.body.classList.remove('tutuluyor');
    kumasiCek(eski, document.body.dataset.zaman, zaman);
  }
  document.body.dataset.zaman = zaman;
  document.querySelector('meta[name=theme-color]').content = zaman === 'gece' ? '#1B211F' : '#D9DED2';
  kok.replaceChildren(dugum);
  // Aynı sahne yeniden kurulursa hareketler baştan değil, kaldığı yerden sürer.
  const ad = d ? `${d.el}/${d.gece}/${d.faz}` : 'menu';
  if (ad !== sahneAdi) { sahneAdi = ad; sahneBasi = d && sonFaz === null ? -1e6 : performance.now(); }
  if (d && d.faz !== 'lobi' && d.faz !== 'oylama') {
    for (const a of kok.getAnimations({ subtree: true })) if (a instanceof CSSAnimation) a.currentTime = performance.now() - sahneBasi;
  }
  ses.ortamiAyarla(ortamTuru());
  sayaclariYaz();
}

function sayfaGoster(kod) {
  const sayfa = history.state?.sayfa;
  const degisti = sayfaGoster.son !== undefined && sayfaGoster.son !== (sayfa ?? '');
  sayfaGoster.son = sayfa ?? '';
  sahneAdi = undefined;
  const dugum = sayfa ? ekran[sayfa](eylem) : girisli ? ekran.kapi(eylem, kod) : ekran.giris(eylem, webview);
  yerlestir(dugum, 'gunduz', degisti);
  if (degisti) scrollTo(0, 0);
}

function kapiyiGoster(kod) {
  if (history.state?.sayfa) history.replaceState(null, '');
  clearTimeout(zamanlayici);
  d = null; cizilen = ''; gelenler = null; sonFaz = null; gosterilenNo = istekNo;
  localStorage.removeItem('oda');
  kilit?.release();
  sayfaGoster(kod);
}

const GECE_FAZLARI = ['rol', 'aksam', 'gece'];

const gun = () => `${d.kod}/${d.el}/${d.gece}`;

function ciz() {
  // Vampirin ve uşağın tahminini sunucu saymaz. Telefonları yine de herkesinki gibi görünsün,
  // yandaki kişi seçimin kaybolduğuna bakıp rolünü anlamasın.
  if (!d.ben.canli && tahminim.gun === gun()) d.ben.tahmin ??= tahminim.hedef;
  if (secim.yer !== yer()) secim = { yer: yer(), hedef: d.secimim?.hedef, verildi: d.secimim ? d.secimim.hedef : undefined };
  const izleyici = !d.ben.rol && d.faz !== 'lobi' && d.faz !== 'bitti';
  const { kalan_ms, dolgu, secimim, veren, ...gorunen } = d;
  if (d.faz !== 'lobi') gorunen.oyuncular = gorunen.oyuncular.map(({ burada, ...o }) => o);
  const imza = JSON.stringify([gorunen, d.faz !== 'gece' && [secim.yer, secim.verildi], ses.sesAcik(), bildirimDurumu(),
    ...['duzey', 'ortam', 'titresim'].map(ayarDegeri), d.faz === 'lobi' && eylem.denge()]);
  const damgalar = kok.querySelector('[data-veren]');
  if (damgalar && d.veren !== null && damgalar.childElementCount && imza === cizilen) damgalar.replaceWith(ekran.verenler(d));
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

// Kalıp yere değdiği anda çalar. Faz bu arada geçtiyse susar.
function sesKur(an, cal) {
  const buYer = yer();
  setTimeout(() => { if (d && yer() === buYer && !document.hidden) cal(); }, an + (hareketsiz() ? 0 : ekran.DEGME));
}

// Puan durumu ilk göründüğünde eldeki kazanç eskinin üstüne sayılır.
function puanlariSay() {
  if (puanSayildi === d.el || hareketsiz()) return;
  const liste = kok.querySelector('.puanlar');
  new IntersectionObserver(([g], izleyen) => {
    if (!g.isIntersecting) return;
    izleyen.disconnect();
    if (puanSayildi === d?.el) return;
    puanSayildi = d?.el;
    [...liste.querySelectorAll('[data-once]')].forEach((el, i) => {
      const son = Number(el.textContent);
      let k = Number(el.dataset.once);
      if (k === son) return;
      el.textContent = k;
      setTimeout(function say() { el.textContent = ++k; if (el.isConnected) ses.tik(); if (k < son) setTimeout(say, 130); }, 400 + i * 90);
    });
  }, { threshold: 0.4 }).observe(liste);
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
    ekran.sabahAnlari(d).forEach((an, i) => sesKur(an, i ? ses.davul : d.haber.kurban ? ses.can : ses.huzur));
  } else if (d.faz === 'sonuc') {
    ekran.oyAnlari(d).forEach((an) => sesKur(an - ekran.DEGME, ses.tik));
    sesKur(ekran.hukumAni(d), ses.davul);
  } else if (d.faz === 'bitti') {
    ses.ezgi(d.kazanan);
    sacil(d.kazanan);
    puanlariSay();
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
  if (d?.faz === 'bitti') { kilit?.release(); return; }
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
  // Ekranı baştan kurmadan işaretle, basılmakta olan düğme yerinden oynamasın.
  adaySec: (id) => {
    secim.hedef = id;
    kok.querySelectorAll('.aday').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    kok.querySelector('.ikili').replaceWith(ekran.oyDugmeleri(eylem, secim.hedef, secim.verildi));
  },
  oyVer: (id) => dene(async () => {
    const buYer = secim.yer;
    await hamle(id);
    if (secim.yer === buYer) { secim.hedef = id ?? undefined; secim.verildi = id; oyAni = performance.now(); }
    ses.muhur();
    await yenile();
  }),
  tahminEt: (p_hedef) => dene(async () => {
    d.ben.tahmin = p_hedef;
    tahminim = { gun: gun(), hedef: p_hedef };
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
  if (gizli) {
    document.body.classList.add('ortulu');
    ses.ortamiAyarla(null);
    return;
  }
  // Eski faz bir an görünmesin: örtü taze durum gelince, ağ yoksa en geç bir saniyede kalkar.
  const ac = () => document.body.classList.remove('ortulu');
  setTimeout(ac, 1000);
  yenile().finally(ac);
  ses.ortamiAyarla(ortamTuru());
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
