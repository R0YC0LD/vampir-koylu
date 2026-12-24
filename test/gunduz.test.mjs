import test from 'node:test';
import assert from 'node:assert/strict';
import { kimlik, masa } from './masa.mjs';

test('oylama: çoğunluk gönderir, eşitlik ve boş oy göndermez', async () => {
  for (const [oylar, sebep] of [[[1, 0, 1, 1, 1, 1], 'gitti'], [[1, 0, 1, 0, 1, 0], 'esit'], [[1, 0, 1, null, null, null], 'bos']]) {
    const m = await masa(6);
    await m.atla(); await m.atla(); await m.atla(); await m.atla(); await m.atla();
    const d = await m.durum(m.kisiler[0]);
    assert.equal(d.faz, 'oylama');
    for (let i = 0; i < 6; i++) {
      await m.sec(m.kisiler[i], d, oylar[i] === null ? null : m.kisiler[oylar[i]]);
    }
    const s = await m.durum(m.kisiler[0]);
    assert.equal(s.faz, 'sonuc', 'herkes oy verince hemen biter');
    assert.equal(s.haber.sebep, sebep);
    assert.equal(s.haber.giden, sebep === 'gitti' ? m.kisiler[1] : null);
    assert.equal(s.haber.oylar.length, 6);
  }
});

test('tartışma çoğunluk isteyince biter', async () => {
  const m = await masa(5);
  for (let i = 0; i < 4; i++) await m.atla();
  const d = await m.durum(m.kisiler[0]);
  assert.equal(d.faz, 'tartisma');
  await m.sec(m.kisiler[0], d, null);
  await m.sec(m.kisiler[0], d, null);
  await m.sec(m.kisiler[1], d, null);
  assert.equal((await m.durum(m.kisiler[0])).faz, 'tartisma');
  await m.sec(m.kisiler[2], d, null);
  assert.equal((await m.durum(m.kisiler[0])).faz, 'oylama');
});

test('son vampir ayrılınca köy kazanır, roller açılır, yeniden oynanır', async () => {
  const m = await masa(5);
  const { vampir, koylu } = await m.roller();
  await m.cagir(vampir[0], 'odadan_cik', { p_kod: m.kod });
  let d = await m.durum(koylu[0]);
  assert.equal(d.faz, 'bitti');
  assert.equal(d.kazanan, 'koy');
  assert.ok(d.oyuncular.every((o) => o.rol));
  await m.cagir(d.yonetici, 'yeniden', { p_kod: m.kod });
  d = await m.durum(koylu[0]);
  assert.equal(d.faz, 'lobi');
  assert.equal(d.oyuncular.length, 4);
  assert.ok(d.oyuncular.every((o) => !o.rol));
  await m.cagir(d.yonetici, 'oyunu_baslat', { p_kod: m.kod });
  assert.equal((await m.durum(koylu[0])).el, 2);
});

test('vampirler sayıca yetişince kazanır', async () => {
  const m = await masa(4);
  const { vampir, koylu } = await m.roller();
  await m.atla(); await m.atla();
  let d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[0]);
  await m.atla(); await m.atla(); await m.atla();
  d = await m.durum(vampir[0]);
  assert.equal(d.faz, 'oylama');
  for (const k of [vampir[0], koylu[1], koylu[2]]) await m.sec(k, d, k === koylu[1] ? koylu[2] : koylu[1]);
  await m.atla();
  d = await m.durum(koylu[0]);
  assert.equal(d.faz, 'bitti');
  assert.equal(d.kazanan, 'vampir');
  assert.equal(d.hesap.length, 3);
});

test('oyun sürerken gelen seyirci kalır, yönetici kaybolunca yetki geçer', async () => {
  const m = await masa(4);
  const gec = await m.kisiEkle(kimlik(50), 'Geç Kalan');
  await m.cagir(gec, 'odaya_gir', { p_kod: m.kod });
  const d = await m.durum(gec);
  assert.equal(d.ben.rol, null);
  assert.equal(d.oyuncular.at(-1).seyirci, true);
  await m.db.query("update oyun.oyuncu set son_gorulme = now() - interval '2 minutes' where kisi = $1", [m.kisiler[0]]);
  assert.equal((await m.durum(m.kisiler[1])).yonetici, m.kisiler[1]);
});
