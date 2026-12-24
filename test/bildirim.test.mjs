import test from 'node:test';
import assert from 'node:assert/strict';
import { masa } from './masa.mjs';

test('gece bildirimi içeriksiz, geçerli imzalı gider ve ölü adresi siler', async () => {
  const m = await masa(4);
  let karsila;
  globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: 'https://proje.test', SUPABASE_SECRET_KEYS: '{"default":"gizli"}' })[k] }, serve: (f) => { karsila = f; } };
  const gidenler = [];
  const asilFetch = globalThis.fetch;
  globalThis.fetch = async (adres, secenek) => {
    adres = String(adres);
    const rpc = adres.match(/^https:\/\/proje\.test\/rest\/v1\/rpc\/(\w+)$/);
    if (rpc) return Response.json(await m.cagir(null, rpc[1], JSON.parse(secenek.body), 'service_role') ?? null);
    gidenler.push([adres, secenek]);
    return new Response(null, { status: adres.endsWith('olu') ? 410 : 201 });
  };
  try {
    await import('../sunucu/gece-bildirimi/index.ts');
    const iste = (govde) => karsila(new Request('https://x.test', { method: 'POST', body: JSON.stringify(govde) }));
    assert.equal((await (await iste({ kurulum: true })).json()).kuruldu, true);
    assert.equal((await (await iste({ kurulum: true })).json()).kuruldu, false);
    assert.equal((await iste({ id: 'x' })).status, 400);

    const canli = 'https://web.push.apple.com/canli';
    const olu = 'https://fcm.googleapis.com/fcm/send/olu';
    await m.cagir(m.kisiler[0], 'bildirim_kaydet', { p_adres: canli });
    await m.cagir(m.kisiler[1], 'bildirim_kaydet', { p_adres: olu });
    await m.atla();
    const { rows: [{ id }] } = await m.db.query('select id from oyun.bildirim');
    assert.equal((await (await iste({ id })).json()).giden, 1);
    assert.equal((await (await iste({ id })).json()).giden, 0);
    assert.equal(gidenler.length, 2);

    const [, istek] = gidenler.find(([a]) => a === canli);
    assert.equal(istek.body, undefined);
    const [, jeton, acik] = istek.headers.Authorization.match(/^vapid t=(.+), k=(.+)$/);
    assert.equal(acik, await m.cagir(m.kisiler[0], 'bildirim_anahtari'));
    const [bas, govde, imza] = jeton.split('.');
    const bayt = (s) => Buffer.from(s, 'base64url');
    const anahtar = await crypto.subtle.importKey('raw', bayt(acik), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, anahtar, bayt(imza), Buffer.from(`${bas}.${govde}`)));
    assert.equal(JSON.parse(bayt(govde)).aud, 'https://web.push.apple.com');
    assert.deepEqual((await m.db.query('select adres from oyun.abonelik')).rows, [{ adres: canli }]);
  } finally {
    globalThis.fetch = asilFetch;
  }
});
