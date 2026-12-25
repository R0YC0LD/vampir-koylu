import test from 'node:test';
import assert from 'node:assert/strict';
import { masa } from './masa.mjs';

const ayar = { hekim: true, falci: true, avci: false, deli: false, muhtar: true, vampir: 1 };
const atla = async (m, n) => { for (let i = 0; i < n; i++) await m.atla(); };

test('muhtarın oyu iki sayılır', async () => {
  const m = await masa(7, { ayar });
  const { vampir, koylu, ozel } = await m.roller();
  await atla(m, 5);
  const d = await m.durum(vampir[0]);
  assert.equal(d.faz, 'oylama');
  await m.sec(ozel.muhtar, d, vampir[0]);
  await m.sec(koylu[0], d, ozel.hekim);
  await m.sec(vampir[0], d, koylu[1]);
  for (const k of [koylu[1], koylu[2]]) await m.sec(k, d, koylu[0]);
  await m.sec(ozel.hekim, d, vampir[0]);
  await m.sec(ozel.falci, d, koylu[1]);
  assert.equal((await m.durum(koylu[0])).haber.giden, vampir[0]);
});

test('elenen tahmin eder, puan ve karne yazılır, defter yalnızca oyun sonunda görünür', async () => {
  const m = await masa(7, { ayar });
  const { vampir, koylu, ozel } = await m.roller();
  await atla(m, 2);
  let d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[0]);
  await m.sec(ozel.falci, d, vampir[0]);
  await atla(m, 2);
  const tahmin = (k, p_hedef) => m.cagir(k, 'tahmin_et', { p_kod: m.kod, p_hedef });
  await tahmin(koylu[0], koylu[1]);
  await tahmin(koylu[0], vampir[0]);
  await tahmin(koylu[1], vampir[0]);
  await tahmin(koylu[0], koylu[0]);
  assert.equal((await m.durum(koylu[0])).ben.tahmin, vampir[0]);
  assert.equal((await m.durum(koylu[1])).ben.tahmin, null, 'yaşayan tahmin bırakamaz');
  d = await m.durum(koylu[1]);
  assert.equal(d.defter, null);
  assert.ok(d.oyuncular.every((o) => o.puan === null && o.kazanc === null));
  await atla(m, 1);
  d = await m.durum(koylu[1]);
  for (const k of m.kisiler) if (k !== koylu[0]) await m.sec(k, d, k === vampir[0] ? null : vampir[0]);
  await atla(m, 1);
  d = await m.durum(koylu[1]);
  assert.deepEqual([d.faz, d.kazanan], ['bitti', 'koy']);
  const kazanc = Object.fromEntries(d.oyuncular.map((o) => [o.id, o.kazanc]));
  assert.deepEqual([kazanc[koylu[0]], kazanc[koylu[1]], kazanc[vampir[0]]], [4, 4, 0]);
  assert.equal(d.defter.length, 1);
  assert.equal(d.defter[0].aksam.hedef, koylu[0]);
  assert.equal(d.defter[0].aksam.bakilan, vampir[0]);
  assert.equal(d.defter[0].gunduz.giden, vampir[0]);

  const k = await m.cagir(koylu[0], 'karnem');
  assert.deepEqual([k.oyun, k.kazanma, k.gece_olum, k.tahmin, k.puan, k.toplam], [1, 1, 1, 1, 4, 3]);
  assert.equal((await m.cagir(vampir[0], 'karnem')).vampir, 1);

  await m.cagir(m.kisiler[0], 'yeniden', { p_kod: m.kod });
  const lobi = await m.durum(koylu[0]);
  assert.equal(lobi.oyuncular.find((o) => o.id === koylu[0]).puan, 4, 'puan eller arasında kalır');
});

test('hekim kurtarınca deftere yazılır ve puan alır, ayrılan puan alamaz', async () => {
  const m = await masa(7, { ayar });
  const { vampir, koylu, ozel } = await m.roller();
  await atla(m, 2);
  const d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[0]);
  await m.sec(ozel.hekim, d, koylu[0]);
  await m.atla();
  await m.cagir(koylu[2], 'odadan_cik', { p_kod: m.kod });
  await m.cagir(vampir[0], 'odadan_cik', { p_kod: m.kod });
  const s = await m.durum(ozel.hekim);
  assert.deepEqual([s.faz, s.kazanan], ['bitti', 'koy']);
  assert.equal(s.defter[0].aksam.kurtuldu, true);
  const kazanc = (k) => s.oyuncular.find((o) => o.id === k).kazanc;
  assert.deepEqual([kazanc(ozel.hekim), kazanc(koylu[0]), kazanc(koylu[2])], [5, 4, 0]);
  assert.equal((await m.cagir(vampir[0], 'karnem')).oyun, 1);
});

test('lakap karneden gelir ve lobide görünür', async () => {
  const m = await masa(4, { basla: false });
  await m.db.query("insert into oyun.karne (kisi, tahmin) values ($1, 5)", [m.kisiler[1]]);
  const d = await m.durum(m.kisiler[0]);
  assert.deepEqual(d.oyuncular.map((o) => o.lakap), [null, 'bilge', null, null]);
  assert.equal((await m.cagir(m.kisiler[0], 'karnem')).oyun, 0);
});
