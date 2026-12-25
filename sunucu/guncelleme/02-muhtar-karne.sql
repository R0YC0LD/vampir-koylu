-- Eski kurulumu muhtar, tahmin, defter ve karneye taşır. Yeni kurulumda gerekmez.
begin;

alter table oyun.oyuncu add column puan int not null default 0, add column kazanc int not null default 0;
create table oyun.defter (
  oda_id uuid not null references oyun.oda(id) on delete cascade,
  el int not null,
  gece int not null,
  aksam jsonb not null,
  gunduz jsonb,
  primary key (oda_id, el, gece)
);

create table oyun.karne (
  kisi uuid primary key references oyun.profil(id) on delete cascade,
  oyun int not null default 0,
  kazanma int not null default 0,
  vampir int not null default 0,
  vampir_kazanma int not null default 0,
  gece_olum int not null default 0,
  dogru int not null default 0,
  toplam int not null default 0,
  tahmin int not null default 0,
  puan int not null default 0
);
alter table oyun.defter enable row level security;
alter table oyun.karne enable row level security;
update oyun.oda set ayar = '{"muhtar": false}' || ayar;

create or replace function oyun.varsayilan_ayar() returns jsonb
language sql immutable set search_path = '' as $$
  select '{"vampir": 0, "hekim": true, "falci": true, "avci": false, "deli": false, "muhtar": false,
           "tartisma_sn": 0, "tur_sn": 0, "oylama_sn": 35, "islem": "orta",
           "acik_oy": true, "rol_ac": true}'::jsonb
$$;

create or replace function oyun.rolleri(a jsonb) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(r), '{}') from unnest(array['hekim', 'falci', 'avci', 'deli', 'muhtar']) r
   where (a->>r)::boolean
$$;

create or replace function oyun.lakap(k oyun.karne) returns text
language sql immutable set search_path = '' as $$
  select case
    when k.vampir_kazanma >= 3 then 'gececi'
    when k.tahmin >= 5 then 'bilge'
    when k.toplam >= 30 and k.dogru >= k.toplam * 0.9 then 'hesapci'
    when k.gece_olum >= 5 then 'talihsiz'
    when k.kazanma >= 10 then 'eski' end
$$;

create or replace function oyun.puanla(o oyun.oda, p_kazanan text) returns void
language sql set search_path = '' as $$
  with tahminler as (
    select h.kisi, count(*)::int n
      from oyun.hamle h
      join oyun.oyuncu v on v.oda_id = h.oda_id and v.kisi = h.hedef and v.rol = 'vampir'
     where h.oda_id = o.id and h.el = o.el and h.faz = 'tahmin'
     group by h.kisi
  ), hesaplar as (
    select q.kisi, count(*)::int toplam, (count(*) filter (where h.hedef = q.dogru))::int dogru
      from oyun.soru q
      left join oyun.hamle h on h.oda_id = q.oda_id and h.el = q.el and h.gece = q.gece
                            and h.faz = 'gece' and h.tur = q.tur and h.kisi = q.kisi
     where q.oda_id = o.id and q.el = o.el group by q.kisi
  ), sonuc as (
    select p.kisi, p.rol, p.neden, coalesce(p.neden, '') <> 'ayrildi' and case p_kazanan
             when 'koy' then p.rol not in ('vampir', 'deli')
             else p.rol = p_kazanan end kazandi,
           p.canli, coalesce(t.n, 0) tahmin,
           case when p.rol = 'hekim' then (select count(*)::int from oyun.defter d
             where d.oda_id = o.id and d.el = o.el and (d.aksam->>'kurtuldu')::boolean) else 0 end kurtaran,
           case when p.rol in ('koylu', 'avci', 'deli', 'muhtar') then s.dogru else 0 end dogru,
           case when p.rol in ('koylu', 'avci', 'deli', 'muhtar') then s.toplam else 0 end toplam
      from oyun.oyuncu p
      left join tahminler t on t.kisi = p.kisi
      left join hesaplar s on s.kisi = p.kisi
     where p.oda_id = o.id and p.rol is not null
  ), puanli as (
    select *, case when neden = 'ayrildi' then 0 else
             case when kazandi then case when rol = 'deli' then 5 else 3 end else 0 end
             + canli::int + tahmin + kurtaran end kazanc
      from sonuc
  ), yazilan as (
    update oyun.oyuncu p set kazanc = q.kazanc, puan = p.puan + q.kazanc
      from puanli q where p.oda_id = o.id and p.kisi = q.kisi
  )
  insert into oyun.karne as k (kisi, oyun, kazanma, vampir, vampir_kazanma, gece_olum, dogru, toplam, tahmin, puan)
  select kisi, 1, kazandi::int, (rol = 'vampir')::int, (rol = 'vampir' and kazandi)::int,
         (neden is not distinct from 'gece')::int, coalesce(dogru, 0), coalesce(toplam, 0), tahmin, kazanc
    from puanli
  on conflict (kisi) do update set
    oyun = k.oyun + 1, kazanma = k.kazanma + excluded.kazanma, vampir = k.vampir + excluded.vampir,
    vampir_kazanma = k.vampir_kazanma + excluded.vampir_kazanma, gece_olum = k.gece_olum + excluded.gece_olum,
    dogru = k.dogru + excluded.dogru, toplam = k.toplam + excluded.toplam,
    tahmin = k.tahmin + excluded.tahmin, puan = k.puan + excluded.puan
$$;

create or replace function oyun.bitir(p_oda uuid, p_kazanan text) returns void
language sql set search_path = '' as $$
  select oyun.puanla(o, p_kazanan) from oyun.oda o where o.id = p_oda and o.faz <> 'bitti';
  update oyun.oda
     set faz = 'bitti', kazanan = p_kazanan, bitis = null, sure_sn = null, hareket = clock_timestamp()
   where id = p_oda
$$;

create or replace function oyun.geceyi_coz(p_oda uuid) returns void
language plpgsql set search_path = '' as $$
declare
  o oyun.oda;
  kurban uuid;
  avlanan uuid;
  hedeflenen uuid;
begin
  select * into o from oyun.oda where id = p_oda;

  insert into oyun.gorus (oda_id, el, gece, kisi, hedef, vampir)
  select p_oda, o.el, o.gece, f.kisi, f.hedef, c.rol = 'vampir'
    from oyun.gece_secimleri(o, 'falci') f
    join oyun.oyuncu c on c.oda_id = p_oda and c.kisi = f.hedef;

  select hedef into kurban from oyun.gece_secimleri(o, 'vampir')
   group by hedef order by count(*) desc, gen_random_uuid() limit 1;

  hedeflenen := kurban;
  if kurban in (select hedef from oyun.gece_secimleri(o, 'hekim')) then
    kurban := null;
  end if;

  insert into oyun.defter (oda_id, el, gece, aksam) values (p_oda, o.el, o.gece, jsonb_build_object(
    'hedef', hedeflenen, 'kurtuldu', hedeflenen is not null and kurban is null,
    'korunan', (select hedef from oyun.gece_secimleri(o, 'hekim')),
    'bakilan', (select hedef from oyun.gece_secimleri(o, 'falci'))));

  if kurban is not null then
    if (select rol from oyun.oyuncu where oda_id = p_oda and kisi = kurban) = 'avci' then
      select kisi into avlanan from oyun.gece_secimleri(o, 'vampir')
       where hedef = kurban order by gen_random_uuid() limit 1;
    end if;
    update oyun.oyuncu set canli = false, neden = 'gece'
     where oda_id = p_oda and kisi in (kurban, avlanan);
  end if;
  update oyun.defter set aksam = aksam || jsonb_build_object('avlanan', avlanan)
   where oda_id = p_oda and el = o.el and gece = o.gece;
  update oyun.oda set haber = jsonb_build_object('kurban', kurban, 'avlanan', avlanan) where id = p_oda;
end $$;

create or replace function public.durum(p_kod text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  o oyun.oda := oyun.odam(p_kod, false);
  ben oyun.oyuncu;
  simdi timestamptz;
  t int := 0;
  s oyun.soru;
  onceki text;
  gorunen_adlar jsonb;
  cevap jsonb;
  acik boolean;
  kadro int;
begin
  if o.bitis <= clock_timestamp() then
    perform oyun.ilerlet(o.id);
  end if;

  update oyun.oyuncu set son_gorulme = clock_timestamp()
   where oda_id = o.id and kisi = oyun.kimim() and son_gorulme < clock_timestamp() - interval '10 seconds';

  update oyun.oda od set yonetici = oyun.kimim()
   where od.id = o.id and exists (
     select 1 from oyun.oyuncu where oda_id = o.id and kisi = od.yonetici
        and son_gorulme < clock_timestamp() - interval '60 seconds');

  select * into o from oyun.oda where id = o.id;
  select * into ben from oyun.oyuncu where oda_id = o.id and kisi = oyun.kimim();
  simdi := clock_timestamp();
  acik := o.faz = 'bitti';
  select count(*) into kadro from oyun.oyuncu where oda_id = o.id and (o.faz = 'lobi' or rol is not null);

  select jsonb_object_agg(kisi, case when r = 1 then ad else r || '. ' || ad end) into gorunen_adlar from (
    select p.kisi, f.ad, row_number() over (partition by f.ad order by p.sira) r
      from oyun.oyuncu p join oyun.profil f on f.id = p.kisi where p.oda_id = o.id
  ) q;

  if o.faz = 'gece' and ben.rol is not null then
    t := least(3, 1 + floor(greatest(0, o.sure_sn - extract(epoch from o.bitis - simdi)) / o.tur_sn)::int);
    select * into s from oyun.soru
     where oda_id = o.id and el = o.el and gece = o.gece and tur = t and kisi = ben.kisi;
    if t = 1 then
      onceki := 'Üç tur sürer.';
    elsif ben.rol in ('vampir', 'hekim', 'falci') and ben.canli then
      select 'Önceki tur: ' || coalesce(string_agg((gorunen_adlar->>(hedef::text))
               || case when ben.rol = 'vampir' then ' ' || n else '' end, ', ' order by n desc), 'seçim yok')
        into onceki from (
          select h.hedef, count(*) n from oyun.hamle h
            join oyun.oyuncu v on v.oda_id = h.oda_id and v.kisi = h.kisi and v.rol = ben.rol and v.canli
           where h.oda_id = o.id and h.el = o.el and h.gece = o.gece and h.faz = 'gece' and h.tur = t - 1
           group by h.hedef
        ) q;
    else
      select 'Önceki tur: ' || a || ' ' || islem || ' ' || b || ' = '
             || case islem when '+' then a + b when '×' then a * b else a - b end
        into onceki from oyun.soru
       where oda_id = o.id and el = o.el and gece = o.gece and tur = t - 1 and kisi = ben.kisi;
    end if;
  end if;

  cevap := jsonb_build_object(
    'kod', o.kod, 'faz', o.faz, 'el', o.el, 'gece', o.gece, 'tur', t, 'tur_sn', o.tur_sn,
    'sure_sn', o.sure_sn,
    'kalan_ms', case when o.bitis is not null
                     then greatest(0, round(extract(epoch from o.bitis - simdi) * 1000)) end,
    'yonetici', o.yonetici,
    'ayar', o.ayar,
    'vampir_sayisi', oyun.vampir_sayisi(kadro, o.ayar),
    'baslar', o.faz = 'lobi' and oyun.kadro_uygun(kadro, o.ayar),
    'ben', jsonb_build_object('id', ben.kisi, 'canli', ben.canli, 'rol', ben.rol, 'neden', ben.neden,
      'ortaklar', case when ben.rol = 'vampir' then coalesce((
          select jsonb_agg(kisi order by sira) from oyun.oyuncu
           where oda_id = o.id and rol = 'vampir' and kisi <> ben.kisi), '[]') else '[]' end,
      'gorduklerim', coalesce((
          select jsonb_agg(jsonb_build_object('id', hedef, 'vampir', vampir) order by gece) from oyun.gorus
           where oda_id = o.id and el = o.el and kisi = ben.kisi), '[]'),
      'tahmin', (select hedef from oyun.hamle where oda_id = o.id and el = o.el and gece = o.gece
                    and faz = 'tahmin' and kisi = ben.kisi)),
    'oyuncular', (
      select jsonb_agg(jsonb_build_object(
          'id', p.kisi, 'ad', gorunen_adlar->>(p.kisi::text), 'foto', f.foto, 'canli', p.canli,
          'seyirci', p.rol is null and o.faz <> 'lobi',
          'burada', p.son_gorulme > simdi - interval '45 seconds',
          'neden', p.neden,
          'puan', case when o.faz in ('lobi', 'bitti') then p.puan end,
          'kazanc', case when acik then p.kazanc end,
          'lakap', case when o.faz = 'lobi' then (select oyun.lakap(k) from oyun.karne k where k.kisi = p.kisi) end,
          'rol', case when acik or (p.neden is not null and (o.ayar->>'rol_ac')::boolean) then p.rol end) order by p.sira)
        from oyun.oyuncu p join oyun.profil f on f.id = p.kisi where p.oda_id = o.id),
    'soru', case when s.kisi is not null then
      jsonb_build_object('a', s.a, 'b', s.b, 'islem', s.islem, 'kartlar', s.kartlar, 'onceki', onceki) end,
    'secimim', (select jsonb_build_object('hedef', hedef) from oyun.hamle
                 where oda_id = o.id and el = o.el and gece = o.gece and faz = o.faz and tur = t and kisi = ben.kisi),
    'veren', case when o.faz in ('tartisma', 'oylama') then (select count(*) from oyun.hamle
                 where oda_id = o.id and el = o.el and gece = o.gece and faz = o.faz) end,
    'haber', case when o.faz in ('sabah', 'sonuc') then o.haber end,
    'kazanan', o.kazanan,
    'defter', case when acik then (select coalesce(jsonb_agg(jsonb_build_object('gece', gece, 'aksam', aksam, 'gunduz', gunduz) order by gece), '[]')
                 from oyun.defter where oda_id = o.id and el = o.el) end,
    'hesap', case when acik then (
      select coalesce(jsonb_agg(jsonb_build_object('id', kisi, 'dogru', dogru, 'toplam', toplam) order by dogru desc, kisi), '[]')
        from (select q.kisi, count(*) toplam, count(*) filter (where h.hedef = q.dogru) dogru
                from oyun.soru q
                join oyun.oyuncu p on p.oda_id = q.oda_id and p.kisi = q.kisi and p.rol in ('koylu', 'avci', 'deli', 'muhtar')
                left join oyun.hamle h on h.oda_id = q.oda_id and h.el = q.el and h.gece = q.gece
                                      and h.faz = 'gece' and h.tur = q.tur and h.kisi = q.kisi
               where q.oda_id = o.id and q.el = o.el group by q.kisi) z) end
  );
  -- Yanıt boyu 2 KB basamaklarına yuvarlanır, böylece ağı izleyen rolü boydan çıkaramaz.
  return cevap || jsonb_build_object('dolgu', repeat('.', 2048 - length(cevap::text) % 2048));
end $$;

create or replace function oyun.oylari_say(p_oda uuid) returns void
language plpgsql set search_path = '' as $$
declare
  o oyun.oda;
  oylar jsonb;
  bos int; en_cok int; esit int;
  giden uuid;
begin
  select * into o from oyun.oda where id = p_oda;

  select coalesce(jsonb_agg(jsonb_build_object('kim', p.kisi, 'kime', c.kisi) order by p.sira), '[]'),
         sum(case when p.rol = 'muhtar' then 2 else 1 end) filter (where c.kisi is null)
    into oylar, bos
    from oyun.oyuncu p
    left join oyun.hamle h on h.oda_id = p.oda_id and h.el = o.el and h.gece = o.gece
                          and h.faz = 'oylama' and h.kisi = p.kisi
    left join oyun.oyuncu c on c.oda_id = p.oda_id and c.kisi = h.hedef and c.canli
   where p.oda_id = p_oda and p.canli;

  select max(n), count(*) filter (where n = m) into en_cok, esit from (
    select sum(agirlik) n, max(sum(agirlik)) over () m from (
      select e->>'kime' kime, case when p.rol = 'muhtar' then 2 else 1 end agirlik
        from jsonb_array_elements(oylar) e
        join oyun.oyuncu p on p.oda_id = p_oda and p.kisi = (e->>'kim')::uuid
       where e->>'kime' is not null) a group by kime
  ) q;

  bos := coalesce(bos, 0);
  if esit = 1 and en_cok > bos then
    select (e->>'kime')::uuid into giden
      from jsonb_array_elements(oylar) e
      join oyun.oyuncu p on p.oda_id = p_oda and p.kisi = (e->>'kim')::uuid
     where e->>'kime' is not null
     group by e->>'kime' order by sum(case when p.rol = 'muhtar' then 2 else 1 end) desc limit 1;
    update oyun.oyuncu set canli = false, neden = 'oylama' where oda_id = p_oda and kisi = giden;
  end if;

  update oyun.oda
     set haber = jsonb_build_object('giden', giden,
           'oylar', case when (o.ayar->>'acik_oy')::boolean then oylar else '[]' end,
           'sebep', case when giden is not null then 'gitti'
                         when en_cok is null or bos >= en_cok then 'bos' else 'esit' end)
   where id = p_oda;
  update oyun.defter set gunduz = (select haber - 'oylar' from oyun.oda where id = p_oda)
   where oda_id = p_oda and el = o.el and gece = o.gece;

  -- Altı dakikadır hiç görünmeyen oyuncu oyunu kilitlemesin.
  update oyun.oyuncu set canli = false, neden = 'ayrildi'
   where oda_id = p_oda and canli and son_gorulme < clock_timestamp() - interval '6 minutes';
end $$;

create or replace function public.ayar_yaz(p_kod text, p_ayar jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o oyun.oda := oyun.odam(p_kod);
  yeni jsonb;
begin
  if o.yonetici <> oyun.kimim() then
    raise exception 'yetki_yok';
  end if;
  if o.faz <> 'lobi' then
    return;
  end if;
  select o.ayar || coalesce(jsonb_object_agg(k, v), '{}') into yeni from jsonb_each(p_ayar) e(k, v)
   where case
     when k = 'vampir' then v in ('0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10')
     when k in ('hekim', 'falci', 'avci', 'deli', 'muhtar', 'acik_oy', 'rol_ac') then jsonb_typeof(v) = 'boolean'
     when k = 'tartisma_sn' then v in ('0', '60', '120', '180', '300')
     when k = 'tur_sn' then v in ('0', '8', '12', '16', '20')
     when k = 'oylama_sn' then v in ('20', '35', '50', '75')
     when k = 'islem' then v in ('"kolay"', '"orta"', '"zor"')
     else false end;
  update oyun.oda set ayar = yeni, hareket = clock_timestamp() where id = o.id;
end $$;

create or replace function public.oyunu_baslat(p_kod text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o oyun.oda := oyun.odam(p_kod);
  n int;
  v int;
  r text[];
begin
  if o.yonetici <> oyun.kimim() then
    raise exception 'yetki_yok';
  end if;
  if o.faz <> 'lobi' then
    return;
  end if;
  select count(*) into n from oyun.oyuncu where oda_id = o.id;
  if n < 4 then
    raise exception 'az_kisi';
  end if;
  if not oyun.kadro_uygun(n, o.ayar) then
    raise exception 'kadro_dar';
  end if;
  v := oyun.vampir_sayisi(n, o.ayar);
  r := oyun.rolleri(o.ayar);
  delete from oyun.hamle where oda_id = o.id;
  delete from oyun.soru where oda_id = o.id;
  delete from oyun.gorus where oda_id = o.id;
  delete from oyun.defter where oda_id = o.id;
  update oyun.oyuncu p
     set canli = true, neden = null, kazanc = 0,
         rol = case when q.no <= v then 'vampir' else coalesce(r[q.no - v], 'koylu') end
    from (select kisi, (row_number() over (order by gen_random_uuid()))::int no
            from oyun.oyuncu where oda_id = o.id) q
   where p.oda_id = o.id and p.kisi = q.kisi;
  update oyun.oda set el = el + 1, gece = 0, haber = '{}', kazanan = null where id = o.id;
  perform oyun.faza_gec(o.id, 'rol', 20);
end $$;

create or replace function public.tahmin_et(p_kod text, p_hedef uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o oyun.oda := oyun.odam(p_kod);
begin
  if o.faz not in ('tartisma', 'oylama')
     or not exists (select 1 from oyun.oyuncu where oda_id = o.id and kisi = oyun.kimim()
                      and not canli and neden in ('gece', 'oylama') and rol <> 'vampir')
     or not exists (select 1 from oyun.oyuncu where oda_id = o.id and kisi = p_hedef and canli) then
    return;
  end if;
  insert into oyun.hamle (oda_id, el, gece, faz, tur, kisi, hedef)
  values (o.id, o.el, o.gece, 'tahmin', 0, oyun.kimim(), p_hedef)
  on conflict (oda_id, el, gece, faz, tur, kisi) do update set hedef = excluded.hedef;
end $$;

create or replace function public.karnem() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select to_jsonb(k) - 'kisi' || jsonb_build_object('lakap', oyun.lakap(k))
                     from oyun.karne k where k.kisi = oyun.kimim()),
    '{"oyun": 0, "kazanma": 0, "vampir": 0, "vampir_kazanma": 0, "gece_olum": 0,
      "dogru": 0, "toplam": 0, "tahmin": 0, "puan": 0, "lakap": null}')
$$;

revoke all on all tables in schema oyun from public, anon, authenticated;
revoke all on all functions in schema oyun from public, anon, authenticated;
revoke all on function public.tahmin_et(text, uuid), public.karnem() from public, anon, authenticated;
grant execute on function public.tahmin_et(text, uuid), public.karnem() to authenticated;

commit;
