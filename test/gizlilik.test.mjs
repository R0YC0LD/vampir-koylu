import test from 'node:test';
import assert from 'node:assert/strict';
import { veritabaniAc } from './veritabani.mjs';
import { kimlik, masa } from './masa.mjs';

test('otomatik vampir sayısı kişi ve rollere göre değişir', async () => {
  const { db } = await veritabaniAc();
  for (const [n, sade, rollu] of [[4, 1, 1], [5, 1, 1], [6, 1, 2], [9, 1, 2], [10, 2, 3], [14, 2, 4], [18, 3, 5], [28, 4, 8]]) {
    const { rows: [r] } = await db.query(`select oyun.vampir_sayisi($1::int, oyun.varsayilan_ayar() || '{"hekim":false,"falci":false}') s,
      oyun.vampir_sayisi($1::int, oyun.varsayilan_ayar()) r`, [n]);
    assert.deepEqual([r.s, r.r], [sade, rollu], `${n} kişi`);
  }
});

test('dört kişiden az oyuncuyla ve yönetici olmadan başlamaz', async () => {
  const m = await masa(3, { basla: false });
  await assert.rejects(m.cagir(m.kisiler[0], 'oyunu_baslat', { p_kod: m.kod }), /az_kisi/);
  await assert.rejects(m.cagir(m.kisiler[1], 'oyunu_baslat', { p_kod: m.kod }), /yetki_yok/);
});

test('tablolara, iç işlevlere ve bildirim işlevlerine dışarıdan erişilemez', async () => {
  const m = await masa(4);
  for (const rol of ['anon', 'authenticated']) {
    for (const t of ['oyuncu', 'hamle', 'soru', 'gorus', 'oda', 'profil', 'abonelik', 'vapid', 'bildirim']) {
      await assert.rejects(m.db.transaction(async (x) => {
        await x.exec(`set local role ${rol}`);
        await x.query(`select * from oyun.${t}`);
      }), /permission denied/);
    }
    const kim = rol === 'anon' ? null : m.kisiler[0];
    await assert.rejects(m.cagir(kim, 'bildirim_al', { p_id: kimlik(1) }, rol), /permission denied/);
    await assert.rejects(m.cagir(kim, 'vapid_kur', { p_acik: 'x', p_gizli: {} }, rol), /permission denied/);
  }
  await assert.rejects(m.cagir(null, 'durum', { p_kod: m.kod }), /permission denied/);
  const yabanci = await m.kisiEkle(kimlik(99), 'Yabancı');
  await assert.rejects(m.cagir(yabanci, 'durum', { p_kod: m.kod }), /odada_degilsin/);
});

test('oyun boyunca kimse başkasının rolünü göremez, vampirler yalnızca ortaklarını görür', async () => {
  const m = await masa(9, { ayar: { hekim: false, falci: false, vampir: 2 } });
  const { vampir, koylu } = await m.roller();
  assert.equal(vampir.length, 2);
  for (const faz of ['rol', 'aksam', 'gece']) {
    for (const k of m.kisiler) {
      const d = await m.durum(k);
      assert.equal(d.faz, faz);
      assert.ok(d.oyuncular.every((o) => o.rol === null));
      assert.deepEqual(d.ben.ortaklar, vampir.includes(k) ? vampir.filter((x) => x !== k) : []);
    }
    await m.atla();
  }
  const d = await m.durum(koylu[0]);
  assert.equal(d.faz, 'sabah');
  assert.equal(d.haber.kurban, null);
});

test('gece yanıtları iki rolde aynı alanlara ve aynı boya sahip', async () => {
  const m = await masa(9, { ayar: { hekim: false, falci: false, vampir: 2 } });
  await m.atla(); await m.atla();
  const { vampir, koylu } = await m.roller();
  await m.tura(2);
  const v = await m.durum(vampir[0]);
  const k = await m.durum(koylu[0]);
  assert.deepEqual(Object.keys(v).sort(), Object.keys(k).sort());
  assert.deepEqual(Object.keys(v.soru).sort(), Object.keys(k.soru).sort());
  assert.equal(JSON.stringify(v).length % 2048, JSON.stringify(k).length % 2048);
  assert.equal(v.soru.kartlar.length, k.soru.kartlar.length);
});

test('aynı addaki ikinci kişinin sırası adın başında yazar', async () => {
  const m = await masa(3, { basla: false });
  const es = await m.kisiEkle(kimlik(60), 'Kişi 2');
  await m.cagir(es, 'odaya_gir', { p_kod: m.kod });
  assert.deepEqual((await m.durum(es)).oyuncular.map((o) => o.ad), ['Kişi 1', 'Kişi 2', 'Kişi 3', '2. Kişi 2']);
});
