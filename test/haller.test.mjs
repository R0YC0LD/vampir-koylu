import test from 'node:test';
import assert from 'node:assert/strict';
import { masa } from './masa.mjs';
import { otomatikVampir } from '../js/denge.js';
import { SECMELI } from '../js/roller.js';

const kapali = Object.fromEntries([...SECMELI, 'olaylar', 'salgin', 'sevda', 'torba'].map((r) => [r, false]));
const kur = (n, ayar) => masa(n, { ayar: { ...kapali, vampir: 1, ...ayar } });
const atla = async (m, n) => { for (let i = 0; i < n; i++) await m.atla(); };
const olay = (m, ad) => m.db.query('update oyun.oda set olay = $1', [ad]);
const hepsiOyla = async (m, hedef) => {
  const d = await m.durum(m.kisiler[0]);
  assert.equal(d.faz, 'oylama');
  for (const k of m.kisiler) await m.sec(k, d, k === hedef ? null : hedef);
};

test('otomatik vampir sayısı sunucuda ve benzetimde aynıdır', async () => {
  const m = await masa(4, { basla: false });
  const roller = SECMELI.filter((r) => r !== 'gulyabani');
  for (let i = 0; i < 250; i++) {
    const n = 4 + (i % 27);
    const r = roller.filter(() => Math.random() < 0.4);
    const hal = Object.fromEntries(['gulyabani', 'olaylar', 'salgin'].map((x) => [x, Math.random() < 0.4]));
    const { rows } = await m.db.query('select oyun.otomatik_vampir($1::int, $2::text[], $3::jsonb) v', [n, r, hal]);
    assert.equal(rows[0].v, otomatikVampir(n, r, hal), JSON.stringify([n, r, hal]));
  }
});

test('çilingirin kilitlediği vampir saldıramaz', async () => {
  const m = await kur(6, { cilingir: true });
  const { vampir, koylu, ozel } = await m.roller();
  await atla(m, 2);
  const d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[0]);
  await m.sec(ozel.cilingir, d, vampir[0]);
  await m.atla();
  const s = await m.durum(koylu[0]);
  assert.equal(s.haber.kurban, null);
  assert.equal(s.ben.canli, true);
});

test('pehlivan ilk saldırıdan sağ çıkar, ikincisinde ölür', async () => {
  const m = await kur(6, { pehlivan: true });
  const { vampir, ozel } = await m.roller();
  await atla(m, 2);
  await m.sec(vampir[0], await m.durum(vampir[0]), ozel.pehlivan);
  await m.atla();
  assert.equal((await m.durum(vampir[0])).haber.kurban, null);
  await atla(m, 5);
  const d = await m.durum(vampir[0]);
  assert.deepEqual([d.faz, d.gece], ['gece', 2]);
  await m.sec(vampir[0], d, ozel.pehlivan);
  await m.atla();
  assert.equal((await m.durum(vampir[0])).haber.kurban, ozel.pehlivan);
});

test('uşak vampirleri tanır, vampir onu tanımaz, onlarla kazanır', async () => {
  const m = await kur(4, { usak: true });
  const { vampir, koylu, ozel } = await m.roller();
  assert.deepEqual((await m.durum(ozel.usak)).ben.ortaklar, vampir);
  assert.deepEqual((await m.durum(vampir[0])).ben.ortaklar, []);
  await atla(m, 2);
  await m.sec(vampir[0], await m.durum(vampir[0]), koylu[0]);
  await atla(m, 3);
  await hepsiOyla(m, koylu[1]);
  await m.atla();
  const s = await m.durum(ozel.usak);
  assert.deepEqual([s.faz, s.kazanan], ['bitti', 'vampir']);
  assert.equal(s.oyuncular.find((o) => o.id === ozel.usak).kazanc, 4);
});

test('gulyabani falcıya vampir görünmez, sisli gecede falcı hiçbir şey öğrenmez', async () => {
  const m = await kur(7, { falci: true, gulyabani: true });
  const { vampir, koylu, ozel } = await m.roller();
  assert.equal((await m.durum(vampir[0])).ben.gulyabani, true);
  await atla(m, 2);
  await m.sec(ozel.falci, await m.durum(ozel.falci), vampir[0]);
  await m.atla();
  assert.deepEqual((await m.durum(ozel.falci)).ben.gorduklerim, [{ id: vampir[0], vampir: false }]);
  await atla(m, 5);
  await olay(m, 'sis');
  await m.sec(ozel.falci, await m.durum(ozel.falci), koylu[0]);
  await m.atla();
  assert.equal((await m.durum(ozel.falci)).ben.gorduklerim.length, 1);
});

test('hasım hedefi oylanınca muradına erer ve oyun sürer', async () => {
  const m = await kur(7, { hasim: true });
  const { ozel } = await m.roller();
  const hedef = (await m.durum(ozel.hasim)).ben.hasmi;
  assert.ok(hedef && hedef !== ozel.hasim);
  await atla(m, 5);
  await hepsiOyla(m, hedef);
  let s = await m.durum(ozel.hasim);
  assert.equal(s.ben.muradina_erdi, true);
  for (const k of m.kisiler) if (k !== ozel.hasim) assert.equal((await m.durum(k)).ben.muradina_erdi, false);
  await m.atla();
  s = await m.durum(ozel.hasim);
  assert.equal(s.faz, 'aksam');
});

test('hasmın hedefi gece ölürse yeni hedef gelir', async () => {
  const m = await kur(7, { hasim: true });
  const { vampir, ozel } = await m.roller();
  const hedef = (await m.durum(ozel.hasim)).ben.hasmi;
  await atla(m, 2);
  await m.sec(vampir[0], await m.durum(vampir[0]), hedef);
  await m.atla();
  const { ben } = await m.durum(ozel.hasim);
  assert.ok(ben.hasmi && ben.hasmi !== hedef);
});

test('sevdalılar birbirini bilir, biri ölünce öteki de ölür', async () => {
  const m = await kur(9, { sevda: true, vampir: 2 });
  const { vampir } = await m.roller();
  const { rows } = await m.db.query('select kisi, sevdigi from oyun.oyuncu where sevdigi is not null');
  assert.equal(rows.length, 2);
  assert.deepEqual([rows[0].sevdigi, rows[1].sevdigi], [rows[1].kisi, rows[0].kisi]);
  await atla(m, 2);
  const kurban = rows.map((r) => r.kisi).find((k) => !vampir.includes(k));
  if (!kurban) return;
  await m.sec(vampir[0], await m.durum(vampir[0]), kurban);
  await m.atla();
  const s = await m.durum(vampir[0]);
  assert.equal(s.haber.kurban, kurban);
  assert.equal(s.haber.sevdali, rows.find((r) => r.sevdigi === kurban).kisi);
  assert.equal(s.oyuncular.filter((o) => !o.canli).length, 2);
});

test('salgında ilk kurban vampire döner, ikincisi ölür', async () => {
  const m = await kur(9, { salgin: true });
  const { vampir, koylu } = await m.roller();
  await atla(m, 2);
  await m.sec(vampir[0], await m.durum(vampir[0]), koylu[0]);
  await m.atla();
  const s = await m.durum(koylu[0]);
  assert.equal(s.haber.kurban, null);
  assert.deepEqual([s.ben.rol, s.ben.canli, s.ben.ortaklar], ['vampir', true, vampir]);
  assert.ok((await m.durum(koylu[1])).oyuncular.every((o) => o.rol === null));
  await atla(m, 5);
  await m.sec(vampir[0], await m.durum(vampir[0]), koylu[1]);
  await m.atla();
  assert.equal((await m.durum(koylu[0])).haber.kurban, koylu[1]);
});

test('dolunayda iki kurban gider, düğün gecesi kimse ölmez, gizli sandıkta oylar açılmaz', async () => {
  const m = await kur(11, { vampir: 2 });
  const { vampir, koylu } = await m.roller();
  await atla(m, 2);
  await olay(m, 'dolunay');
  let d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[0]);
  await m.sec(vampir[1], d, koylu[1]);
  await m.atla();
  let s = await m.durum(vampir[0]);
  assert.deepEqual([s.haber.kurban, s.haber.ikinci].sort(), [koylu[0], koylu[1]].sort());
  await atla(m, 2);
  await olay(m, 'gizli_sandik');
  await hepsiOyla(m, koylu[2]);
  s = await m.durum(vampir[0]);
  assert.equal(s.haber.giden, koylu[2]);
  assert.deepEqual(s.haber.oylar, []);
  await atla(m, 2);
  await olay(m, 'dugun');
  d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[3]);
  await m.atla();
  assert.equal((await m.durum(vampir[0])).haber.kurban, null);
});

test('torba rollerin bir kısmını çeker ve küçük kadroda da başlar', async () => {
  const m = await kur(6, { ...Object.fromEntries(SECMELI.map((r) => [r, true])), torba: true, vampir: 0 });
  const { vampir, ozel } = await m.roller();
  assert.equal(Object.keys(ozel).length, 2);
  assert.ok(vampir.length >= 1 && vampir.length <= 2);
});

test('elenen uşak tahminden puan toplayamaz', async () => {
  const m = await kur(7, { usak: true });
  const { vampir, ozel } = await m.roller();
  await atla(m, 2);
  await m.sec(vampir[0], await m.durum(vampir[0]), ozel.usak);
  await atla(m, 2);
  const d = await m.durum(ozel.usak);
  assert.deepEqual([d.faz, d.ben.canli], ['tartisma', false]);
  await m.cagir(ozel.usak, 'tahmin_et', { p_kod: d.kod, p_hedef: vampir[0] });
  assert.equal((await m.durum(ozel.usak)).ben.tahmin, null);
});
