import test from 'node:test';
import assert from 'node:assert/strict';
import { masa } from './masa.mjs';

const HEPSI = { ayar: { hekim: true, falci: true, avci: true, deli: true, vampir: 2 } };
const geceye = async (m) => { await m.atla(); await m.atla(); };
const oylamaya = async (m) => { await geceye(m); await m.atla(); await m.atla(); await m.atla(); };

test('açık roller birer kişiye dağılır', async () => {
  const m = await masa(9, HEPSI);
  const r = await m.roller();
  assert.deepEqual(Object.keys(r.ozel).sort(), ['avci', 'deli', 'falci', 'hekim']);
  assert.equal(r.vampir.length, 2);
  assert.equal(r.koylu.length, 3);
});

test('hekim kurbanı kurtarır, kimin kurtulduğu söylenmez', async () => {
  const m = await masa(9, HEPSI);
  const { vampir, koylu, ozel } = await m.roller();
  await geceye(m);
  const d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[0]);
  await m.sec(ozel.hekim, d, koylu[0]);
  await m.atla();
  const s = await m.durum(koylu[1]);
  assert.deepEqual(s.haber, { kurban: null, ikinci: null, avlanan: null, sevdali: null });
  assert.equal(s.oyuncular.filter((o) => o.canli).length, 9);
});

test('falcı yalnızca kendi gördüğünü öğrenir', async () => {
  const m = await masa(9, HEPSI);
  const { vampir, koylu, ozel } = await m.roller();
  await geceye(m);
  const d = await m.durum(ozel.falci);
  await m.sec(ozel.falci, d, koylu[0]);
  await m.tura(2);
  await m.sec(ozel.falci, await m.durum(ozel.falci), vampir[0]);
  assert.deepEqual((await m.durum(ozel.falci)).ben.gorduklerim, [], 'gece bitmeden sonuç çıkmaz');
  await m.atla();
  assert.deepEqual((await m.durum(ozel.falci)).ben.gorduklerim, [{ id: vampir[0], vampir: true }]);
  for (const k of [vampir[0], koylu[0], ozel.hekim]) assert.deepEqual((await m.durum(k)).ben.gorduklerim, []);
});

test('avcı ölürken saldıran vampirlerden birini götürür', async () => {
  const m = await masa(9, HEPSI);
  const { vampir, koylu, ozel } = await m.roller();
  await geceye(m);
  const d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, ozel.avci);
  await m.atla();
  const s = await m.durum(koylu[0]);
  assert.deepEqual(s.haber, { kurban: ozel.avci, ikinci: null, avlanan: vampir[0], sevdali: null });
  assert.equal(s.oyuncular.filter((o) => o.canli).length, 7);
});

test('deli oylamayla giderse tek başına kazanır, gece ölürse kazanmaz', async () => {
  let m = await masa(9, HEPSI);
  const { ozel } = await m.roller();
  await oylamaya(m);
  let d = await m.durum(ozel.deli);
  assert.equal(d.faz, 'oylama');
  for (const k of m.kisiler) await m.sec(k, d, k === ozel.deli ? null : ozel.deli);
  assert.equal((await m.durum(ozel.deli)).haber.giden, ozel.deli);
  await m.atla();
  d = await m.durum(ozel.deli);
  assert.deepEqual([d.faz, d.kazanan], ['bitti', 'deli']);

  m = await masa(9, HEPSI);
  const r = await m.roller();
  await geceye(m);
  await m.sec(r.vampir[0], await m.durum(r.vampir[0]), r.ozel.deli);
  await m.atla(); await m.atla();
  assert.equal((await m.durum(r.koylu[0])).faz, 'tartisma');
});

test('ayarları yalnızca yönetici ve lobide değiştirir, tuhaf değerler alınmaz', async () => {
  const m = await masa(6, { basla: false, ayar: null });
  const yaz = (k, p_ayar) => m.cagir(k, 'ayar_yaz', { p_kod: m.kod, p_ayar });
  await assert.rejects(yaz(m.kisiler[1], { vampir: 2 }), /yetki_yok/);
  const once = (await m.durum(m.kisiler[1])).ayar;
  await yaz(m.kisiler[0], { vampir: 99, tur_sn: 1, islem: 'x', hekim: 'evet', yok: true, tartisma_sn: null });
  assert.deepEqual((await m.durum(m.kisiler[1])).ayar, once);
  await yaz(m.kisiler[0], { vampir: 3 });
  assert.equal((await m.durum(m.kisiler[0])).baslar, false);
  await assert.rejects(m.cagir(m.kisiler[0], 'oyunu_baslat', { p_kod: m.kod }), /kadro_dar/);
  await yaz(m.kisiler[0], { vampir: 1, tur_sn: 20, tartisma_sn: 300, oylama_sn: 75 });
  await m.cagir(m.kisiler[0], 'oyunu_baslat', { p_kod: m.kod });
  await yaz(m.kisiler[0], { vampir: 2 });
  const sureler = {};
  for (let i = 0; i < 6; i++) { const d = await m.durum(m.kisiler[0]); sureler[d.faz] = d.sure_sn; assert.equal(d.ayar.vampir, 1); await m.atla(); }
  assert.deepEqual([sureler.gece, sureler.tartisma, sureler.oylama], [60, 300, 75]);
});

test('gizli oy ve gizli rol ayarı bilgiyi saklar', async () => {
  const m = await masa(9, { ayar: { ...HEPSI.ayar, acik_oy: false, rol_ac: false } });
  const { koylu } = await m.roller();
  await oylamaya(m);
  const d = await m.durum(koylu[0]);
  for (const k of m.kisiler) await m.sec(k, d, k === koylu[0] ? null : koylu[0]);
  const s = await m.durum(koylu[1]);
  assert.equal(s.haber.giden, koylu[0]);
  assert.deepEqual(s.haber.oylar, []);
  assert.ok(s.oyuncular.every((o) => o.rol === null));
});
