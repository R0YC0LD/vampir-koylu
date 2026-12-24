import test from 'node:test';
import assert from 'node:assert/strict';
import { kimlik, masa } from './masa.mjs';

for (const islem of ['kolay', 'orta', 'zor']) test(`işlemler doğru, sayılar farklı, kişi kendi kartını görmez: ${islem}`, async () => {
  const m = await masa(30, { ayar: { islem } });
  await m.atla(); await m.atla();
  const { rows } = await m.db.query('select * from oyun.soru');
  assert.equal(rows.length, 90);
  for (const s of rows) {
    const sonuc = { '+': s.a + s.b, '−': s.a - s.b, '×': s.a * s.b }[s.islem];
    assert.ok(sonuc > 0);
    assert.equal(s.kartlar.find((x) => x.id === s.dogru).sayi, sonuc);
    assert.equal(new Set(s.kartlar.map((x) => x.sayi)).size, 29);
    assert.ok(!s.kartlar.some((x) => x.id === s.kisi));
  }
});

test('vampirlerin son seçimi sayılır, köylünün dokunuşu kimseyi öldürmez', async () => {
  const m = await masa(9, { ayar: { hekim: false, falci: false, vampir: 2 } });
  const { vampir, koylu } = await m.roller();
  await m.atla(); await m.atla();
  let d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[0]);
  await m.sec(vampir[1], d, koylu[1]);
  for (const k of koylu.slice(3)) await m.sec(k, d, koylu[2]);
  await m.tura(2);
  d = await m.durum(vampir[0]);
  assert.equal(d.tur, 2);
  assert.match(d.soru.onceki, /^Önceki tur: Kişi \d+ 1, Kişi \d+ 1$/);
  assert.match((await m.durum(koylu[5])).soru.onceki, /^Önceki tur: \d+ [+−×] \d+ = \d+$/);
  await m.sec(vampir[0], d, koylu[1]);
  await m.sec(vampir[1], d, vampir[0]);
  await m.atla();
  d = await m.durum(koylu[1]);
  assert.equal(d.haber.kurban, koylu[1]);
  assert.equal(d.ben.canli, false);
  assert.equal(d.oyuncular.filter((o) => o.rol !== null).length, 1);
});

test('geç, eski ve yanlış hamleler sayılmaz', async () => {
  const m = await masa(5);
  const { vampir, koylu } = await m.roller();
  await m.atla(); await m.atla();
  const d = await m.durum(vampir[0]);
  await m.sec(vampir[0], d, koylu[0], { p_tur: 3 });
  await m.sec(vampir[0], d, koylu[0], { p_gece: 0 });
  await m.sec(vampir[0], d, koylu[0], { p_faz: 'oylama' });
  await m.sec(vampir[0], d, vampir[0]);
  await m.sec(vampir[0], d, kimlik(77));
  assert.equal((await m.db.query('select count(*)::int n from oyun.hamle')).rows[0].n, 0);
});

test('süre dolunca faz tek kez ilerler', async () => {
  const m = await masa(4);
  await m.db.exec("update oyun.oda set bitis = clock_timestamp() - interval '1 second'");
  const hepsi = await Promise.all(Array.from({ length: 40 }, (_, i) => m.durum(m.kisiler[i % 4])));
  assert.ok(hepsi.every((d) => d.faz === 'aksam' && d.gece === 1));
  assert.equal((await m.db.query('select count(*)::int n from oyun.bildirim')).rows[0].n, 1);
});

test('bildirim yalnızca bilinen servislere ve bir kez gider', async () => {
  const m = await masa(4);
  await assert.rejects(m.cagir(m.kisiler[0], 'bildirim_kaydet', { p_adres: 'https://kotu.example/x' }), /adres_gecersiz/);
  const adres = 'https://fcm.googleapis.com/fcm/send/abc';
  await m.cagir(m.kisiler[0], 'bildirim_kaydet', { p_adres: adres });
  await m.cagir(null, 'vapid_kur', { p_acik: 'a', p_gizli: { d: 1 } }, 'service_role');
  await m.atla();
  const { rows } = await m.db.query('select id from oyun.bildirim');
  const ilk = await m.cagir(null, 'bildirim_al', { p_id: rows[0].id }, 'service_role');
  assert.deepEqual(ilk.adresler, [adres]);
  assert.equal(await m.cagir(null, 'bildirim_al', { p_id: rows[0].id }, 'service_role'), null);
});
