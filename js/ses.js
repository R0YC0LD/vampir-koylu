import { ayarDegeri, ayarYaz } from './tercih.js';

const DUZEY = { kisik: 0.35, orta: 0.75, yuksek: 1.2 };
let ortam;
let cikis;
let ana;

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
    cikis = ortam.createDynamicsCompressor();
    ana = ortam.createGain();
    ana.gain.value = 0;
    cikis.connect(ana).connect(ortam.destination);
    duzeyiUygula();
  }
  if (ortam.state !== 'running') ortam.resume();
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
function telVur(an, frekans) {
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
  g.gain.setValueAtTime(0.35, an);
  g.gain.exponentialRampToValueAtTime(0.0001, an + 1.4);
  suz(k, 'lowpass', 3200).connect(g).connect(cikis);
  k.start(an);
}

export function ezgi() {
  if (!calinir()) return;
  let an = ortam.currentTime + 0.05;
  for (const [frekans, sure] of [[293.7, 0.28], [349.2, 0.14], [329.6, 0.14], [293.7, 0.28], [277.2, 0.28], [233.1, 0.28], [220, 0.42], [293.7, 0.6]]) {
    telVur(an, frekans);
    an += sure;
  }
}

export function kalp() {
  if (!calinir()) return;
  const an = ortam.currentTime;
  davulVur(an, 0.4);
  davulVur(an + 0.2, 0.25);
}

// Ortam sesi: gündüz hafif rüzgâr, gece rüzgâr ve cırcır böcekleri. Herkeste aynıdır.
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
  g.gain.setTargetAtTime(1, ortam.currentTime, 1.2);
  g.connect(cikis);
  const kaynaklar = ruzgar(g, istenen === 'gece' ? 0.05 : 0.025);
  const zamanlayicilar = [];
  if (istenen === 'gece') {
    for (const [f, yer] of [[4150, -0.6], [4480, 0.5], [3920, 0.1]]) {
      const b = circir(g, f, yer);
      kaynaklar.push(b.o); zamanlayicilar.push(b.zaman);
    }
  }
  ortamSesi = { zaman: istenen, g, kaynaklar, zamanlayicilar };
}
