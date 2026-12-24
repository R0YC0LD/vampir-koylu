import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

// Supabase'in hazır getirdiği rollerin ve auth şemasının küçük bir karşılığı.
const TABAN = `
create role anon; create role authenticated; create role service_role;
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key);
create table auth.identities (user_id uuid, provider text, identity_data jsonb);
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
`;

export async function veritabaniAc() {
  const db = new PGlite();
  await db.exec(TABAN);
  await db.exec(await readFile(new URL('../sunucu/01-oyun.sql', import.meta.url), 'utf8'));

  const kisiEkle = async (id, ad, foto = null) => {
    await db.query('insert into auth.users values ($1) on conflict do nothing', [id]);
    await db.query('insert into auth.identities values ($1, $2, $3)',
      [id, 'google', { full_name: ad, avatar_url: foto }]);
    return id;
  };

  const cagir = (kisi, ad, girdi = {}, rol = kisi ? 'authenticated' : 'anon') =>
    db.transaction(async (t) => {
      await t.query("select set_config('request.jwt.claim.sub', $1, true)", [kisi ?? '']);
      await t.exec(`set local role ${rol}`);
      const adlar = Object.keys(girdi);
      if (![ad, ...adlar].every((x) => /^[a-z_]+$/.test(x))) throw new Error('gecersiz_ad');
      const { rows } = await t.query(
        `select public.${ad}(${adlar.map((a, i) => `${a} => $${i + 1}`).join(', ')}) as c`,
        Object.values(girdi));
      return rows[0].c;
    });

  return { db, kisiEkle, cagir };
}
