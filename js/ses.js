import { ayarDegeri, ayarYaz } from './tercih.js';

const DUZEY = { kisik: 0.35, orta: 0.75, yuksek: 1.2 };
let ortam;
let cikis;
let ana;

const HICAZ = [146.8, 155.6, 185, 196, 220, 233.1, 261.6, 293.7];

export const sesAcik = () => ayarDegeri('ses') === 'acik';

export function duzeyiUygula() {
  ana?.gain.setTargetAtTime(sesAcik() ? DUZEY[ayarDegeri('duzey')] : 0, ortam.currentTime, 0.05);
}

export function sesiDegistir() {
  ayarYaz('ses', sesAcik() ? 'kapali' : 'acik');
  duzeyiUygula();
  if (sesAcik()) { uyandir(); tahta(); }
}

// Tarayıcı, ilk dokunuştan önce ses çalmaya izin vermez.
export function uyandir() {
  if (!ortam) {
    ortam = new AudioContext();
    cikis = ortam.createGain();
    ana = ortam.createGain();
    ana.gain.value = 0;
    const sikistirici = ortam.createDynamicsCompressor();
    cikis.connect(sikistirici).connect(ana).connect(ortam.destination);
    const avlu = ortam.createConvolver();
    avlu.buffer = yanki(1.7);
    const pay = ortam.createGain();
    pay.gain.value = 0.32;
    cikis.connect(avlu).connect(pay).connect(sikistirici);
    duzeyiUygula();
  }
  if (ortam.state !== 'running') ortam.resume();
}

// Taş avlu yankısı: sönen ve giderek boğuklaşan gürültü.
function yanki(sure) {
  const hiz = ortam.sampleRate;
  const t = ortam.createBuffer(2, hiz * sure, hiz);
  for (let k = 0; k < 2; k++) {
    const v = t.getChannelData(k);
    let onceki = 0;
    for (let i = 0; i < v.length; i++) {
      const p = i / v.length;
      onceki += (Math.random() * 2 - 1 - onceki) * (0.7 - 0.6 * p);
      v[i] = onceki * (1 - p) ** 3.2;
    }
  }
  return t;
}

const calinir = () => sesAcik() && ortam?.state === 'running';

function gurultu(sure) {
  const t = ortam.createBuffer(1, ortam.sampleRate * sure, ortam.sampleRate);
  const v = t.getChannelData(0);
  for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
  const k = ortam.createBufferSource();
  k.buffer = t;
  return k;
}

function zarf(an, tepe, sure) {
  const g = ortam.createGain();
  g.gain.setValueAtTime(0.0001, an);
  g.gain.exponentialRampToValueAtTime(tepe, an + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, an + sure);
  g.connect(cikis);
  return g;
}

function suz(kaynak, tur, frekans, q = 1) {
  const f = ortam.createBiquadFilter();
  f.type = tur; f.frequency.value = frekans; f.Q.value = q;
  kaynak.connect(f);
  return f;
}

function davulVur(an, guc = 0.9) {
  const o = ortam.createOscillator();
  o.frequency.setValueAtTime(118, an);
  o.frequency.exponentialRampToValueAtTime(52, an + 0.16);
  o.connect(zarf(an, guc, 0.75));
  o.start(an); o.stop(an + 0.8);
  const ikinci = ortam.createOscillator();
  ikinci.frequency.setValueAtTime(187, an);
  ikinci.frequency.exponentialRampToValueAtTime(96, an + 0.1);
  ikinci.connect(zarf(an, guc * 0.3, 0.28));
  ikinci.start(an); ikinci.stop(an + 0.3);
  const deri = gurultu(0.06);
  suz(deri, 'lowpass', 1100).connect(zarf(an, guc * 0.5, 0.05));
  deri.start(an);
}

function tahtaVur(an, frekans, guc = 0.5) {
  const n = gurultu(0.05);
  suz(n, 'bandpass', frekans, 9).connect(zarf(an, guc * 3, 0.05));
  n.start(an);
}

export function tahta() {
  if (!calinir()) return;
  const an = ortam.currentTime;
  tahtaVur(an, 900);
  tahtaVur(an + 0.12, 1250);
}

export function tik() {
  if (calinir()) tahtaVur(ortam.currentTime, 2100, 0.3);
}

export function geceCagrisi() {
  if (!calinir()) return;
  const an = ortam.currentTime + 0.02;
  davulVur(an); davulVur(an + 0.62); davulVur(an + 1.24, 1);
}

export function davul() {
  if (calinir()) davulVur(ortam.currentTime + 0.02);
}

export function can() {
  if (!calinir()) return;
  const an = ortam.currentTime + 0.02;
  for (const [oran, guc, sure] of [[1, 0.3, 2.6], [2.01, 0.16, 1.8], [2.74, 0.13, 1.2], [4.09, 0.07, 0.8], [5.43, 0.05, 0.45]]) {
    const o = ortam.createOscillator();
    o.frequency.value = 392 * oran;
    o.connect(zarf(an, guc, sure));
    o.start(an); o.stop(an + sure);
  }
}

// Karplus-Strong: kısa bir gürültüyü geciktirip süzerek telli çalgı sesi üretir.
function telVur(an, frekans, guc = 0.35, cikisa = cikis) {
  const hiz = ortam.sampleRate;
  const boy = Math.round(hiz / frekans);
  const t = ortam.createBuffer(1, hiz * 1.4, hiz);
  const v = t.getChannelData(0);
  for (let i = 0; i < v.length; i++) {
    v[i] = i < boy ? Math.random() * 2 - 1 : 0.4975 * (v[i - boy] + v[i - boy + 1]);
  }
  const k = ortam.createBufferSource();
  k.buffer = t;
  const g = ortam.createGain();
  g.gain.setValueAtTime(guc, an);
  g.gain.exponentialRampToValueAtTime(0.0001, an + 1.4);
  suz(k, 'lowpass', 3200).connect(g).connect(cikisa);
  k.start(an);
}

const EZGILER = {
  koy: [[293.7, 0.2], [329.6, 0.2], [370, 0.2], [440, 0.4], [493.9, 0.2], [440, 0.2], [370, 0.2], [440, 0.2], [587.3, 0.8]],
  vampir: [[293.7, 0.32], [349.2, 0.16], [329.6, 0.16], [293.7, 0.32], [277.2, 0.32], [233.1, 0.32], [220, 0.5], [146.8, 0.9]],
  deli: [[440, 0.14], [440, 0.14], [466.2, 0.14], [440, 0.28], [370, 0.14], [311.1, 0.14], [370, 0.28], [293.7, 0.14], [587.3, 0.5]],
};

export function ezgi(kazanan) {
  if (!calinir()) return;
  let an = ortam.currentTime + 0.05;
  davulVur(an, 0.5);
  for (const [frekans, sure] of EZGILER[kazanan]) {
    telVur(an, frekans);
    telVur(an + 0.012, frekans / 2, 0.18);
    an += sure;
  }
  davulVur(an, kazanan === 'vampir' ? 0.9 : 0.5);
}

export function dokun() {
  if (calinir()) tahtaVur(ortam.currentTime, 760, 0.4);
}

export function muhur() {
  if (!calinir()) return;
  const an = ortam.currentTime;
  davulVur(an, 0.55);
  tahtaVur(an + 0.015, 520, 0.6);
}

// Ekran değişirken çekilen kumaşın hışırtısı.
export function kumas() {
  if (!calinir()) return;
  const an = ortam.currentTime;
  const n = gurultu(0.55);
  const f = suz(n, 'bandpass', 500, 0.8);
  f.frequency.setValueAtTime(500, an);
  f.frequency.exponentialRampToValueAtTime(2400, an + 0.4);
  const g = ortam.createGain();
  g.gain.setValueAtTime(0.0001, an);
  g.gain.exponentialRampToValueAtTime(0.22, an + 0.16);
  g.gain.exponentialRampToValueAtTime(0.0001, an + 0.52);
  f.connect(g).connect(cikis);
  n.start(an);
}

function kusOt(an, cikisa, guc) {
  const o = ortam.createOscillator();
  const g = ortam.createGain();
  g.gain.value = 0;
  const temel = 2600 + Math.random() * 1400;
  const hece = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < hece; i++) {
    const t = an + i * 0.13;
    o.frequency.setValueAtTime(temel, t);
    o.frequency.exponentialRampToValueAtTime(temel * (i % 2 ? 0.8 : 1.35), t + 0.08);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(guc, t + 0.015);
    g.gain.linearRampToValueAtTime(0, t + 0.09);
  }
  o.connect(g).connect(cikisa);
  o.start(an); o.stop(an + hece * 0.13 + 0.1);
}

function baykusOt(an, cikisa) {
  for (const [ara, sure] of [[0, 0.22], [0.42, 0.16], [0.66, 0.55]]) {
    const o = ortam.createOscillator();
    const g = ortam.createGain();
    o.frequency.setValueAtTime(345, an + ara);
    o.frequency.linearRampToValueAtTime(312, an + ara + sure);
    g.gain.setValueAtTime(0, an + ara);
    g.gain.linearRampToValueAtTime(0.035, an + ara + 0.06);
    g.gain.linearRampToValueAtTime(0, an + ara + sure);
    o.connect(g).connect(cikisa);
    o.start(an + ara); o.stop(an + ara + sure);
  }
}

// Kimsenin eksilmediği sabah: kuşlar ve yükselen üç tel.
export function huzur() {
  if (!calinir()) return;
  const an = ortam.currentTime + 0.05;
  [293.7, 370, 440].forEach((f, i) => telVur(an + i * 0.22, f, 0.28));
  for (let i = 0; i < 4; i++) kusOt(an + 0.5 + i * 0.45, cikis, 0.05);
}

function sazGezin(an, cikisa) {
  let yer = 2 + Math.floor(Math.random() * 4);
  const vurus = 3 + Math.floor(Math.random() * 4);
  for (let i = 0; i < vurus; i++) {
    telVur(an, HICAZ[yer], 0.13, cikisa);
    an += Math.random() < 0.35 ? 0.62 : 0.31;
    yer = Math.max(0, Math.min(HICAZ.length - 1, yer + (Math.random() < 0.6 ? -1 : 1)));
  }
  telVur(an, HICAZ[0], 0.16, cikisa);
}

export function kalp() {
  if (!calinir()) return;
  const an = ortam.currentTime;
  davulVur(an, 0.4);
  davulVur(an + 0.2, 0.25);
}

// Ortam sesi. Menü: rüzgâr, kuş, aralıklı saz. Gündüz: rüzgâr, kuş. Gece: rüzgâr, cırcır böceği, baykuş.
// Oyun içinde role göre değişmez.
let ortamSesi = null;

function ruzgar(cikisa, guc) {
  const n = gurultu(4);
  n.loop = true;
  const f = suz(n, 'bandpass', 420, 0.6);
  const g = ortam.createGain();
  g.gain.value = guc;
  const dalga = ortam.createOscillator();
  dalga.frequency.value = 0.11;
  const derinlik = ortam.createGain();
  derinlik.gain.value = guc * 0.6;
  dalga.connect(derinlik).connect(g.gain);
  f.connect(g).connect(cikisa);
  n.start(); dalga.start();
  return [n, dalga];
}

function circir(cikisa, frekans, yer) {
  const o = ortam.createOscillator();
  o.frequency.value = frekans;
  const g = ortam.createGain();
  g.gain.value = 0;
  const p = ortam.createStereoPanner();
  p.pan.value = yer;
  o.connect(g).connect(p).connect(cikisa);
  o.start();
  let sonraki = ortam.currentTime + Math.random();
  const kur = () => {
    while (sonraki < ortam.currentTime + 2) {
      const vurus = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < vurus; i++) {
        const an = sonraki + i * 0.045;
        g.gain.setValueAtTime(0, an);
        g.gain.linearRampToValueAtTime(0.022, an + 0.008);
        g.gain.linearRampToValueAtTime(0, an + 0.032);
      }
      sonraki += 0.55 + Math.random() * 0.7;
    }
  };
  kur();
  return { o, zaman: setInterval(kur, 900) };
}

function arada(enAz, enCok, is) {
  let sonraki = ortam.currentTime + enAz * (0.3 + Math.random() * 0.5);
  return setInterval(() => {
    if (ortam.currentTime < sonraki) return;
    is(ortam.currentTime + 0.05);
    sonraki = ortam.currentTime + enAz + Math.random() * (enCok - enAz);
  }, 500);
}

export function ortamiAyarla(zaman) {
  const istenen = calinir() && ayarDegeri('ortam') === 'acik' ? zaman : null;
  if ((ortamSesi?.zaman ?? null) === istenen) return;
  if (ortamSesi) {
    const { g, kaynaklar, zamanlayicilar } = ortamSesi;
    g.gain.setTargetAtTime(0, ortam.currentTime, 0.4);
    zamanlayicilar.forEach(clearInterval);
    kaynaklar.forEach((k) => k.stop(ortam.currentTime + 2));
    ortamSesi = null;
  }
  if (!istenen) return;
  const g = ortam.createGain();
  g.gain.value = 0;
  g.gain.setTargetAtTime(1.8, ortam.currentTime, 1.2);
  g.connect(cikis);
  const kaynaklar = ruzgar(g, istenen === 'gece' ? 0.05 : 0.025);
  const zamanlayicilar = [];
  if (istenen === 'gece') {
    for (const [f, yer] of [[4150, -0.6], [4480, 0.5], [3920, 0.1]]) {
      const b = circir(g, f, yer);
      kaynaklar.push(b.o); zamanlayicilar.push(b.zaman);
    }
    zamanlayicilar.push(arada(14, 32, (an) => baykusOt(an, g)));
  } else {
    zamanlayicilar.push(arada(4, 11, (an) => kusOt(an, g, 0.016)));
    if (istenen === 'menu') zamanlayicilar.push(arada(6, 12, (an) => sazGezin(an, g)));
  }
  ortamSesi = { zaman: istenen, g, kaynaklar, zamanlayicilar };
}
