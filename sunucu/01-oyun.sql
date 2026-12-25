-- Bütün tablolar dışarıya kapalı "oyun" şemasında durur. İstemci yalnızca
-- dosyanın sonundaki public fonksiyonları çağırabilir.
create schema if not exists oyun;
revoke all on schema oyun from public, anon, authenticated;

create table oyun.profil (
  id uuid primary key references auth.users(id) on delete cascade,
  ad text not null,
  foto text
);

create table oyun.oda (
  id uuid primary key default gen_random_uuid(),
  kod text not null unique,
  yonetici uuid not null references oyun.profil(id) on delete cascade,
  faz text not null default 'lobi',
  el int not null default 0,
  gece int not null default 0,
  tur_sn int not null default 12,
  sure_sn int,
  bitis timestamptz,
  haber jsonb not null default '{}',
  ayar jsonb not null default '{}',
  kazanan text,
  olay text,
  hareket timestamptz not null default now()
);

create table oyun.oyuncu (
  oda_id uuid not null references oyun.oda(id) on delete cascade,
  kisi uuid not null references oyun.profil(id) on delete cascade,
  sira bigint generated always as identity,
  rol text,
  canli boolean not null default false,
  neden text,
  puan int not null default 0,
  kazanc int not null default 0,
  gulyabani boolean not null default false,
  yarali boolean not null default false,
  muradina_erdi boolean not null default false,
  hasmi uuid,
  sevdigi uuid,
  son_gorulme timestamptz not null default now(),
  primary key (oda_id, kisi)
);
create index on oyun.oyuncu (kisi);

create table oyun.hamle (
  oda_id uuid not null references oyun.oda(id) on delete cascade,
  el int not null,
  gece int not null,
  faz text not null,
  tur int not null,
  kisi uuid not null,
  hedef uuid,
  primary key (oda_id, el, gece, faz, tur, kisi)
);

create table oyun.soru (
  oda_id uuid not null references oyun.oda(id) on delete cascade,
  el int not null,
  gece int not null,
  tur int not null,
  kisi uuid not null,
  a int not null,
  b int not null,
  islem text not null,
  dogru uuid not null,
  kartlar jsonb not null,
  primary key (oda_id, el, gece, tur, kisi)
);

create table oyun.gorus (
  oda_id uuid not null references oyun.oda(id) on delete cascade,
  el int not null,
  gece int not null,
  kisi uuid not null,
  hedef uuid not null,
  vampir boolean not null,
  primary key (oda_id, el, gece, kisi)
);

-- Oyun sonunda okunan gece gece kayıt.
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

create table oyun.abonelik (
  adres text primary key,
  kisi uuid not null references oyun.profil(id) on delete cascade
);
create index on oyun.abonelik (kisi);

create table oyun.bildirim (
  id uuid primary key default gen_random_uuid(),
  oda_id uuid not null references oyun.oda(id) on delete cascade,
  zaman timestamptz not null default now()
);

create table oyun.vapid (
  tek boolean primary key default true check (tek),
  acik text not null,
  gizli jsonb not null
);

alter table oyun.profil enable row level security;
alter table oyun.oda enable row level security;
alter table oyun.oyuncu enable row level security;
alter table oyun.hamle enable row level security;
alter table oyun.soru enable row level security;
alter table oyun.gorus enable row level security;
alter table oyun.defter enable row level security;
alter table oyun.karne enable row level security;
alter table oyun.abonelik enable row level security;
alter table oyun.bildirim enable row level security;
alter table oyun.vapid enable row level security;


create function oyun.varsayilan_ayar() returns jsonb
language sql immutable set search_path = '' as $$
  select '{"vampir": 0, "hekim": true, "falci": true, "avci": false, "deli": false, "muhtar": false,
           "cilingir": false, "pehlivan": false, "usak": false, "hasim": false, "gulyabani": false,
           "olaylar": false, "salgin": false, "sevda": false, "torba": false,
           "tartisma_sn": 0, "tur_sn": 0, "oylama_sn": 35, "islem": "orta",
           "acik_oy": true, "rol_ac": true}'::jsonb
$$;

create function oyun.rolleri(a jsonb) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(r), '{}')
    from unnest(array['hekim', 'falci', 'avci', 'deli', 'muhtar', 'cilingir', 'pehlivan', 'usak', 'hasim']) r
   where (a->>r)::boolean
$$;

-- Bu rollerin gece seçimi bir işe yarar, diğerleri işlemi çözer.
create function oyun.gece_isi(p_rol text) returns boolean
language sql immutable set search_path = '' as $$
  select p_rol in ('vampir', 'hekim', 'falci', 'cilingir')
$$;

-- Yüzde bir vampir cinsinden puan. Katsayılar js/denge.js benzetiminde köyle
-- vampirin başa baş kaldığı sayıya uydurulmuştur, orada da aynısı durur.
create function oyun.otomatik_vampir(n int, r text[], a jsonb) returns int
language sql immutable set search_path = '' as $$
  select least((n - 1) / 2, greatest(1, (91 + 11 * n
    + case when 'hekim' = any (r) then 4 * n - 23 else 0 end
    + case when 'falci' = any (r) then 9 * n - 28 else 0 end
    + case when 'avci' = any (r) then least(42, 6 * n) else 0 end
    + case when 'muhtar' = any (r) then 23 else 0 end
    + case when 'pehlivan' = any (r) then 12 else 0 end
    - case when 'usak' = any (r) then 38 else 0 end
    - case when 'hasim' = any (r) then 25 else 0 end
    - case when (a->>'gulyabani')::boolean then 13 else 0 end
    - case when (a->>'olaylar')::boolean then 7 else 0 end
    - case when (a->>'salgin')::boolean then 96 else 0 end) / 100))
$$;

-- Sıfır "otomatik" demektir.
create function oyun.vampir_sayisi(n int, a jsonb) returns int
language sql immutable set search_path = '' as $$
  select case when (a->>'vampir')::int > 0 then (a->>'vampir')::int
              else greatest(1, oyun.otomatik_vampir(n, oyun.rolleri(a), a)) end
$$;

create function oyun.kadro_uygun(n int, a jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select n >= 4 and v * 2 < n
     and v + case when (a->>'torba')::boolean then least(k, 5, greatest(1, n * 2 / 5)) else k end <= n
    from (select oyun.vampir_sayisi(n, a) v, cardinality(oyun.rolleri(a)) k) q
$$;

create function oyun.kimim() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'giris_gerekli';
  end if;
  return auth.uid();
end $$;

-- Ad ve fotoğraf, kullanıcının değiştirebildiği alandan değil Google kimliğinden gelir.
create function oyun.profil_tazele() returns uuid
language plpgsql set search_path = '' as $$
declare
  ben uuid := oyun.kimim();
  k jsonb;
begin
  select identity_data into k from auth.identities
   where user_id = ben and provider = 'google' limit 1;
  insert into oyun.profil (id, ad, foto) values (
    ben,
    left(coalesce(nullif(trim(coalesce(k->>'full_name', k->>'name')), ''), 'İsimsiz'), 40),
    case when coalesce(k->>'avatar_url', k->>'picture') like 'https://%'
         then coalesce(k->>'avatar_url', k->>'picture') end
  )
  on conflict (id) do update set ad = excluded.ad, foto = excluded.foto;
  return ben;
end $$;

create function oyun.faza_gec(p_oda uuid, p_faz text, p_sn int) returns void
language sql set search_path = '' as $$
  update oyun.oda
     set faz = p_faz, sure_sn = p_sn, hareket = clock_timestamp(),
         bitis = clock_timestamp() + make_interval(secs => p_sn)
   where id = p_oda
$$;

create function oyun.kazanan_bul(p_oda uuid) returns text
language sql stable set search_path = '' as $$
  select case
    when count(*) filter (where rol = 'vampir') = 0 then 'koy'
    when count(*) filter (where rol = 'vampir') >= count(*) filter (where rol <> 'vampir') then 'vampir'
  end
  from oyun.oyuncu where oda_id = p_oda and canli
$$;

create function oyun.lakap(k oyun.karne) returns text
language sql immutable set search_path = '' as $$
  select case
    when k.vampir_kazanma >= 3 then 'gececi'
    when k.tahmin >= 5 then 'bilge'
    when k.toplam >= 30 and k.dogru >= k.toplam * 0.9 then 'hesapci'
    when k.gece_olum >= 5 then 'talihsiz'
    when k.kazanma >= 10 then 'eski' end
$$;

-- Kazanan 3 puan alır (tek kazanan deli 5), sağ kalan 1, elenenin her doğru
-- vampir tahmini 1, hekimin kurtardığı her can 1.
create function oyun.puanla(o oyun.oda, p_kazanan text) returns void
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
             when 'koy' then p.rol not in ('vampir', 'usak', 'deli', 'hasim')
             when 'vampir' then p.rol in ('vampir', 'usak')
             else p.rol = 'deli' end or p.muradina_erdi kazandi,
           p.canli, coalesce(t.n, 0) tahmin,
           case when p.rol = 'hekim' then (select count(*)::int from oyun.defter d
             where d.oda_id = o.id and d.el = o.el and (d.aksam->>'kurtuldu')::boolean) else 0 end kurtaran,
           case when oyun.gece_isi(p.rol) is false then s.dogru else 0 end dogru,
           case when oyun.gece_isi(p.rol) is false then s.toplam else 0 end toplam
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

create function oyun.bitir(p_oda uuid, p_kazanan text) returns void
language sql set search_path = '' as $$
  select oyun.puanla(o, p_kazanan) from oyun.oda o where o.id = p_oda and o.faz <> 'bitti';
  update oyun.oda
     set faz = 'bitti', kazanan = p_kazanan, bitis = null, sure_sn = null, hareket = clock_timestamp()
   where id = p_oda
$$;

-- Her kişi ve tur için ayrı işlem ve ayrı kart sırası üretir. Sıra her turda
-- değişir ki aynı kurbana üç kez dokunan parmak aynı yere gitmesin.
create function oyun.sorulari_hazirla(p_oda uuid) returns void
language plpgsql set search_path = '' as $$
declare
  o oyun.oda;
  k record;
  t int;
  x int; y int; s int; isl text;
  hedefler uuid[];
  sayilar int[];
  n int;
  zorluk text;
begin
  select * into o from oyun.oda where id = p_oda;
  zorluk := o.ayar->>'islem';
  for k in select kisi from oyun.oyuncu where oda_id = p_oda and rol is not null loop
    for t in 1..3 loop
      select array_agg(kisi order by gen_random_uuid()) into hedefler
        from oyun.oyuncu where oda_id = p_oda and canli and kisi <> k.kisi;
      n := cardinality(hedefler);
      if zorluk = 'zor' and random() < 0.4 then
        isl := '×';
        x := 3 + floor(random() * 7); y := 6 + floor(random() * 7); s := x * y;
      elsif random() < 0.5 then
        isl := '+';
        if zorluk = 'kolay' then
          x := 3 + floor(random() * 15); y := 2 + floor(random() * 8);
        else
          x := 11 + floor(random() * 50); y := 5 + floor(random() * 34);
        end if;
        s := x + y;
      else
        isl := '−';
        if zorluk = 'kolay' then
          x := 11 + floor(random() * 9); y := 2 + floor(random() * 8);
        else
          x := 30 + floor(random() * 69); y := 5 + floor(random() * 21);
        end if;
        s := x - y;
      end if;
      select array_agg(v order by gen_random_uuid()) into sayilar from (
        select v from generate_series(greatest(1, s - n - 6), s + n + 6) v
         where v <> s order by gen_random_uuid() limit n - 1
      ) q;
      sayilar := array_prepend(s, coalesce(sayilar, '{}'));
      insert into oyun.soru (oda_id, el, gece, tur, kisi, a, b, islem, dogru, kartlar)
      select p_oda, o.el, o.gece, t, k.kisi, x, y, isl, hedefler[1],
             jsonb_agg(jsonb_build_object('id', hedefler[i], 'sayi', sayilar[i]) order by gen_random_uuid())
        from generate_series(1, n) i;
    end loop;
  end loop;
end $$;

create function oyun.geceyi_cagir(p_oda uuid) returns void
language plpgsql set search_path = '' as $$
declare n int;
begin
  select count(*) into n from oyun.oyuncu where oda_id = p_oda and canli;
  update oyun.oda
     set gece = gece + 1, haber = '{}',
         olay = case when (ayar->>'olaylar')::boolean and gece >= 1 and random() < 0.6 then (
           select e from unnest(array['dolunay', 'sis', 'dugun', 'kisa_gun', 'gizli_sandik']) e
            where e is distinct from olay order by gen_random_uuid() limit 1) end,
         tur_sn = case when (ayar->>'tur_sn')::int > 0 then (ayar->>'tur_sn')::int
                       when n <= 12 then 12 when n <= 20 then 15 else 18 end
   where id = p_oda;
  perform oyun.sorulari_hazirla(p_oda);
  perform oyun.faza_gec(p_oda, 'aksam', 8);
  insert into oyun.bildirim (oda_id) values (p_oda);
end $$;

-- Çilingirin bu gece kapısını kilitlediği kişi. Onun gece seçimi sayılmaz.
create function oyun.kilitli(o oyun.oda) returns uuid
language sql stable set search_path = '' as $$
  select h.hedef from oyun.hamle h
    join oyun.oyuncu k on k.oda_id = h.oda_id and k.kisi = h.kisi and k.canli and k.rol = 'cilingir'
   where h.oda_id = o.id and h.el = o.el and h.gece = o.gece and h.faz = 'gece'
   order by h.tur desc limit 1
$$;

-- Hasmın hedefi oylamadan başka yolla ölürse yerine yenisi seçilir.
create function oyun.hasmi_yonelt(p_oda uuid) returns void
language sql set search_path = '' as $$
  update oyun.oyuncu p set hasmi = (
    select kisi from oyun.oyuncu h where h.oda_id = p_oda and h.canli and h.kisi <> p.kisi and h.rol <> 'vampir'
       and h.kisi is distinct from p.sevdigi order by gen_random_uuid() limit 1)
   where p.oda_id = p_oda and p.rol = 'hasim' and p.canli and not p.muradina_erdi
     and not exists (select 1 from oyun.oyuncu h where h.oda_id = p_oda and h.kisi = p.hasmi and h.canli)
$$;

-- Bir roldeki canlı oyuncuların bu geceki son geçerli seçimleri.
create function oyun.gece_secimleri(o oyun.oda, p_rol text) returns table (kisi uuid, hedef uuid)
language sql stable set search_path = '' as $$
  select distinct on (h.kisi) h.kisi, h.hedef
    from oyun.hamle h
    join oyun.oyuncu k on k.oda_id = h.oda_id and k.kisi = h.kisi and k.canli and k.rol = p_rol
    join oyun.oyuncu c on c.oda_id = h.oda_id and c.kisi = h.hedef and c.canli
                      and (p_rol <> 'vampir' or c.rol <> 'vampir')
   where h.oda_id = o.id and h.el = o.el and h.gece = o.gece and h.faz = 'gece'
     and (p_rol = 'cilingir' or h.kisi is distinct from oyun.kilitli(o))
   order by h.kisi, h.tur desc
$$;

create function oyun.geceyi_coz(p_oda uuid) returns void
language plpgsql set search_path = '' as $$
declare
  o oyun.oda;
  hedefler uuid[];
  olenler uuid[] := '{}';
  h uuid;
  r text;
  avlanan uuid;
  direnen uuid;
  donusen uuid;
  kurtulan uuid;
  sevdali uuid;
  korunan uuid;
begin
  select * into o from oyun.oda where id = p_oda;
  select hedef into korunan from oyun.gece_secimleri(o, 'hekim');

  if o.olay is distinct from 'sis' then
    insert into oyun.gorus (oda_id, el, gece, kisi, hedef, vampir)
    select p_oda, o.el, o.gece, f.kisi, f.hedef, c.rol = 'vampir' and not c.gulyabani
      from oyun.gece_secimleri(o, 'falci') f
      join oyun.oyuncu c on c.oda_id = p_oda and c.kisi = f.hedef;
  end if;

  if o.olay is distinct from 'dugun' then
    select array_agg(hedef order by n desc, sira) into hedefler from (
      select hedef, count(*) n, gen_random_uuid() sira from oyun.gece_secimleri(o, 'vampir')
       group by hedef order by n desc, sira limit case when o.olay = 'dolunay' then 2 else 1 end) q;
  end if;

  foreach h in array coalesce(hedefler, '{}') loop
    select rol into r from oyun.oyuncu where oda_id = p_oda and kisi = h;
    if h = korunan then
      kurtulan := h;
    elsif r = 'pehlivan' and exists (select 1 from oyun.oyuncu where oda_id = p_oda and kisi = h and not yarali) then
      update oyun.oyuncu set yarali = true where oda_id = p_oda and kisi = h;
      direnen := h;
    elsif (o.ayar->>'salgin')::boolean and donusen is null and not exists (
      select 1 from oyun.defter where oda_id = p_oda and el = o.el and aksam->>'donusen' is not null) then
      update oyun.oyuncu set rol = 'vampir' where oda_id = p_oda and kisi = h;
      donusen := h;
    else
      olenler := olenler || h;
      if r = 'avci' then
        select kisi into avlanan from oyun.gece_secimleri(o, 'vampir') where hedef = h order by gen_random_uuid() limit 1;
      end if;
    end if;
  end loop;

  select e.kisi into sevdali from oyun.oyuncu g
    join oyun.oyuncu e on e.oda_id = g.oda_id and e.kisi = g.sevdigi and e.canli
   where g.oda_id = p_oda and (g.kisi = any (olenler) or g.kisi = avlanan)
     and e.kisi <> all (olenler) and e.kisi is distinct from avlanan limit 1;

  insert into oyun.defter (oda_id, el, gece, aksam) values (p_oda, o.el, o.gece, jsonb_build_object(
    'olay', o.olay, 'hedef', hedefler[1], 'ikinci_hedef', hedefler[2], 'korunan', korunan,
    'kurtulan', kurtulan, 'kurtuldu', kurtulan is not null, 'direnen', direnen, 'donusen', donusen,
    'avlanan', avlanan, 'sevdali', sevdali, 'kilitli', oyun.kilitli(o),
    'bakilan', (select hedef from oyun.gece_secimleri(o, 'falci'))));

  update oyun.oyuncu set canli = false, neden = 'gece'
   where oda_id = p_oda and (kisi = any (olenler) or kisi in (avlanan, sevdali));
  update oyun.oda set haber = jsonb_build_object(
    'kurban', olenler[1], 'ikinci', olenler[2], 'avlanan', avlanan, 'sevdali', sevdali) where id = p_oda;
  perform oyun.hasmi_yonelt(p_oda);
end $$;

-- Muhtarın oyu, boş verse bile iki sayılır.
create function oyun.oylari_say(p_oda uuid) returns void
language plpgsql set search_path = '' as $$
declare
  o oyun.oda;
  oylar jsonb;
  bos int; en_cok int; esit int;
  giden uuid;
  sevdali uuid;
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
    update oyun.oyuncu set muradina_erdi = true
     where oda_id = p_oda and rol = 'hasim' and canli and hasmi = giden;
    select e.kisi into sevdali from oyun.oyuncu e join oyun.oyuncu g on g.oda_id = e.oda_id and g.sevdigi = e.kisi
     where g.oda_id = p_oda and g.kisi = giden and e.canli;
    update oyun.oyuncu set canli = false, neden = 'oylama' where oda_id = p_oda and kisi in (giden, sevdali);
  end if;

  update oyun.oda
     set haber = jsonb_build_object('giden', giden, 'sevdali', sevdali,
           'oylar', case when (o.ayar->>'acik_oy')::boolean and o.olay is distinct from 'gizli_sandik' then oylar else '[]' end,
           'sebep', case when giden is not null then 'gitti'
                         when en_cok is null or bos >= en_cok then 'bos' else 'esit' end)
   where id = p_oda;
  update oyun.defter set gunduz = (select haber - 'oylar' from oyun.oda where id = p_oda)
   where oda_id = p_oda and el = o.el and gece = o.gece;

  -- Altı dakikadır hiç görünmeyen oyuncu oyunu kilitlemesin.
  update oyun.oyuncu set canli = false, neden = 'ayrildi'
   where oda_id = p_oda and canli and son_gorulme < clock_timestamp() - interval '6 minutes';
  perform oyun.hasmi_yonelt(p_oda);
end $$;

-- Süresi dolan fazı bir kez ilerletir. Satır kilidi sayesinde aynı anda gelen
-- istekler sıraya girer, ikincisi yeni bitiş zamanını görüp hiçbir şey yapmaz.
create function oyun.ilerlet(p_oda uuid, p_hemen boolean default false) returns void
language plpgsql set search_path = '' as $$
declare
  o oyun.oda;
  k text;
  n int;
begin
  select * into o from oyun.oda where id = p_oda for update;
  if o.bitis is null or (not p_hemen and o.bitis > clock_timestamp()) then
    return;
  end if;

  if o.faz = 'rol' then
    perform oyun.geceyi_cagir(p_oda);
  elsif o.faz = 'aksam' then
    perform oyun.faza_gec(p_oda, 'gece', o.tur_sn * 3);
  elsif o.faz = 'gece' then
    perform oyun.geceyi_coz(p_oda);
    perform oyun.faza_gec(p_oda, 'sabah', 10);
  elsif o.faz = 'tartisma' then
    perform oyun.faza_gec(p_oda, 'oylama', (o.ayar->>'oylama_sn')::int);
  elsif o.faz = 'oylama' then
    perform oyun.oylari_say(p_oda);
    perform oyun.faza_gec(p_oda, 'sonuc', 12);
  elsif o.faz in ('sabah', 'sonuc') then
    k := case when o.faz = 'sonuc' and exists (
                select 1 from oyun.oyuncu where oda_id = p_oda and kisi = (o.haber->>'giden')::uuid and rol = 'deli')
              then 'deli' else oyun.kazanan_bul(p_oda) end;
    if k is not null then
      perform oyun.bitir(p_oda, k);
    elsif o.faz = 'sabah' then
      select count(*) into n from oyun.oyuncu where oda_id = p_oda and canli;
      n := case when (o.ayar->>'tartisma_sn')::int > 0 then (o.ayar->>'tartisma_sn')::int else least(60 + 10 * n, 240) end;
      perform oyun.faza_gec(p_oda, 'tartisma', case when o.olay = 'kisa_gun' then greatest(30, n / 2) else n end);
    else
      perform oyun.geceyi_cagir(p_oda);
    end if;
  end if;
end $$;

-- Bütün telefonlar kilitliyken de gece gelsin diye zamanlayıcı bunu çağırır.
create function oyun.vadesi_gelenler() returns void
language plpgsql set search_path = '' as $$
declare r record;
begin
  for r in
    select o.id from oyun.oda o
     where o.bitis <= clock_timestamp()
       and exists (select 1 from oyun.oyuncu p where p.oda_id = o.id
                    and p.son_gorulme > clock_timestamp() - interval '10 minutes')
  loop
    perform oyun.ilerlet(r.id);
  end loop;
end $$;

create function oyun.temizle() returns void
language sql set search_path = '' as $$
  delete from oyun.oda where hareket < now() - interval '12 hours'
$$;

create function oyun.odam(p_kod text, p_kilitle boolean default true) returns oyun.oda
language plpgsql set search_path = '' as $$
declare
  o oyun.oda;
begin
  if p_kilitle then
    select * into o from oyun.oda where kod = upper(trim(p_kod)) for update;
  else
    select * into o from oyun.oda where kod = upper(trim(p_kod));
  end if;
  if o.id is null then
    raise exception 'oda_yok';
  end if;
  if not exists (select 1 from oyun.oyuncu where oda_id = o.id and kisi = oyun.kimim()) then
    raise exception 'odada_degilsin';
  end if;
  return o;
end $$;

create function oyun.cikar(o oyun.oda, p_kisi uuid) returns void
language plpgsql set search_path = '' as $$
declare k text;
begin
  if o.faz in ('lobi', 'bitti') or exists (
    select 1 from oyun.oyuncu where oda_id = o.id and kisi = p_kisi and rol is null
  ) then
    delete from oyun.oyuncu where oda_id = o.id and kisi = p_kisi;
  else
    update oyun.oyuncu
       set canli = false, neden = coalesce(neden, 'ayrildi'), son_gorulme = 'epoch'
     where oda_id = o.id and kisi = p_kisi;
    k := oyun.kazanan_bul(o.id);
    if k is not null then
      perform oyun.bitir(o.id, k);
    end if;
  end if;

  if not exists (select 1 from oyun.oyuncu where oda_id = o.id and son_gorulme > 'epoch') then
    delete from oyun.oda where id = o.id;
  elsif o.yonetici = p_kisi then
    update oyun.oda set yonetici = (
      select kisi from oyun.oyuncu where oda_id = o.id and kisi <> p_kisi and son_gorulme > 'epoch'
       order by son_gorulme > clock_timestamp() - interval '45 seconds' desc, sira limit 1
    ) where id = o.id;
  end if;
end $$;


create function public.oda_ac() returns text
language plpgsql security definer set search_path = '' as $$
declare
  ben uuid := oyun.profil_tazele();
  harfler constant text := 'ABCDEFGHJKLMNPRSTUVYZ';
  yeni text;
  oda uuid;
begin
  if (select count(*) from oyun.oda where yonetici = ben) >= 5 then
    delete from oyun.oda where id = (
      select id from oyun.oda where yonetici = ben order by hareket limit 1);
  end if;
  loop
    select string_agg(substr(harfler, 1 + get_byte(uuid_send(gen_random_uuid()), 0) % 21, 1), '')
      into yeni from generate_series(1, 5);
    insert into oyun.oda (kod, yonetici, ayar) values (yeni, ben, oyun.varsayilan_ayar())
      on conflict (kod) do nothing returning id into oda;
    exit when oda is not null;
  end loop;
  insert into oyun.oyuncu (oda_id, kisi) values (oda, ben);
  return yeni;
end $$;

create function public.odaya_gir(p_kod text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  ben uuid := oyun.profil_tazele();
  o oyun.oda;
begin
  select * into o from oyun.oda where kod = upper(trim(p_kod)) for update;
  if o.id is null then
    raise exception 'oda_yok';
  end if;
  insert into oyun.oyuncu (oda_id, kisi) values (o.id, ben)
    on conflict (oda_id, kisi) do update set son_gorulme = clock_timestamp();
  update oyun.oda set hareket = clock_timestamp() where id = o.id;
  return o.kod;
end $$;

create function public.odadan_cik(p_kod text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform oyun.cikar(oyun.odam(p_kod), oyun.kimim());
end $$;

create function public.oyuncu_cikar(p_kod text, p_kisi uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o oyun.oda := oyun.odam(p_kod);
begin
  if o.yonetici <> oyun.kimim() then
    raise exception 'yetki_yok';
  end if;
  perform oyun.cikar(o, p_kisi);
end $$;

create function public.ayar_yaz(p_kod text, p_ayar jsonb) returns void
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
     when k in ('hekim', 'falci', 'avci', 'deli', 'muhtar', 'cilingir', 'pehlivan', 'usak', 'hasim', 'gulyabani',
                'olaylar', 'salgin', 'sevda', 'torba', 'acik_oy', 'rol_ac') then jsonb_typeof(v) = 'boolean'
     when k = 'tartisma_sn' then v in ('0', '60', '120', '180', '300')
     when k = 'tur_sn' then v in ('0', '8', '12', '16', '20')
     when k = 'oylama_sn' then v in ('20', '35', '50', '75')
     when k = 'islem' then v in ('"kolay"', '"orta"', '"zor"')
     else false end;
  update oyun.oda set ayar = yeni, hareket = clock_timestamp() where id = o.id;
end $$;

create function public.oyunu_baslat(p_kod text) returns void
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
  r := oyun.rolleri(o.ayar);
  if (o.ayar->>'torba')::boolean then
    select coalesce(array_agg(x), '{}') into r from (
      select x from unnest(r) x order by gen_random_uuid() limit least(5, greatest(1, n * 2 / 5))) q;
  end if;
  v := case when (o.ayar->>'vampir')::int > 0 then (o.ayar->>'vampir')::int else oyun.otomatik_vampir(n, r, o.ayar) end;
  delete from oyun.hamle where oda_id = o.id;
  delete from oyun.soru where oda_id = o.id;
  delete from oyun.gorus where oda_id = o.id;
  delete from oyun.defter where oda_id = o.id;
  update oyun.oyuncu p
     set canli = true, neden = null, kazanc = 0, yarali = false, muradina_erdi = false, hasmi = null, sevdigi = null,
         gulyabani = q.no = 1 and coalesce((o.ayar->>'gulyabani')::boolean, false),
         rol = case when q.no <= v then 'vampir' else coalesce(r[q.no - v], 'koylu') end
    from (select kisi, (row_number() over (order by gen_random_uuid()))::int no
            from oyun.oyuncu where oda_id = o.id) q
   where p.oda_id = o.id and p.kisi = q.kisi;
  if (o.ayar->>'sevda')::boolean then
    with cift as (select array_agg(kisi) k from (
      select kisi from oyun.oyuncu where oda_id = o.id order by gen_random_uuid() limit 2) s)
    update oyun.oyuncu p set sevdigi = case when p.kisi = k[1] then k[2] else k[1] end
      from cift where p.oda_id = o.id and p.kisi = any (k);
  end if;
  perform oyun.hasmi_yonelt(o.id);
  update oyun.oda set el = el + 1, gece = 0, haber = '{}', olay = null, kazanan = null where id = o.id;
  perform oyun.faza_gec(o.id, 'rol', 20);
end $$;

create function public.yeniden(p_kod text) returns void
language plpgsql security definer set search_path = '' as $$
declare o oyun.oda := oyun.odam(p_kod);
begin
  if o.yonetici <> oyun.kimim() then
    raise exception 'yetki_yok';
  end if;
  if o.faz <> 'bitti' then
    return;
  end if;
  delete from oyun.oyuncu where oda_id = o.id and son_gorulme = 'epoch';
  update oyun.oyuncu set rol = null, canli = false, neden = null, hasmi = null, sevdigi = null where oda_id = o.id;
  update oyun.oda
     set faz = 'lobi', bitis = null, sure_sn = null, haber = '{}', olay = null, kazanan = null, hareket = clock_timestamp()
   where id = o.id;
end $$;

-- Gece seçimi, gündüz oyu ve "oylamaya geç" isteği aynı uçtan geçer. Geçersiz
-- hamle sessizce yok sayılır ki cevap rol hakkında bir şey söylemesin.
create function public.sec(p_kod text, p_el int, p_gece int, p_faz text, p_tur int, p_hedef uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  o oyun.oda := oyun.odam(p_kod);
  ben oyun.oyuncu;
  gecen double precision;
  canlilar int; verenler int;
begin
  if o.el <> p_el or o.gece <> p_gece or o.faz <> p_faz
     or o.bitis is null or o.bitis <= clock_timestamp() then
    return;
  end if;
  select * into ben from oyun.oyuncu where oda_id = o.id and kisi = oyun.kimim();
  if ben.rol is null or (p_faz <> 'gece' and not ben.canli) then
    return;
  end if;
  if p_hedef is not null and (p_hedef = ben.kisi or not exists (
    select 1 from oyun.oyuncu where oda_id = o.id and kisi = p_hedef and canli)) then
    return;
  end if;

  if p_faz = 'gece' then
    gecen := o.sure_sn - extract(epoch from o.bitis - clock_timestamp());
    if p_hedef is null or p_tur not between 1 and 3
       or gecen < (p_tur - 1) * o.tur_sn or gecen > p_tur * o.tur_sn + 1 then
      return;
    end if;
  elsif p_faz in ('tartisma', 'oylama') then
    p_tur := 0;
  else
    return;
  end if;

  insert into oyun.hamle (oda_id, el, gece, faz, tur, kisi, hedef)
  values (o.id, o.el, o.gece, p_faz, p_tur, ben.kisi, case when p_faz <> 'tartisma' then p_hedef end)
  on conflict (oda_id, el, gece, faz, tur, kisi) do update set hedef = excluded.hedef;

  if p_faz <> 'gece' then
    select count(*) filter (where p_faz = 'tartisma' or h.kisi is not null
                                  or p.son_gorulme > clock_timestamp() - interval '45 seconds'),
           count(h.kisi)
      into canlilar, verenler
      from oyun.oyuncu p
      left join oyun.hamle h on h.oda_id = p.oda_id and h.el = o.el and h.gece = o.gece
                            and h.faz = p_faz and h.kisi = p.kisi
     where p.oda_id = o.id and p.canli;
    if (p_faz = 'tartisma' and verenler * 2 > canlilar) or (p_faz = 'oylama' and verenler >= canlilar) then
      perform oyun.ilerlet(o.id, true);
    end if;
  end if;
end $$;

-- Elenen köylü gündüz bir vampir tahmini bırakır. Yalnızca kendisi görür.
create function public.tahmin_et(p_kod text, p_hedef uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o oyun.oda := oyun.odam(p_kod);
begin
  if o.faz not in ('tartisma', 'oylama')
     or not exists (select 1 from oyun.oyuncu where oda_id = o.id and kisi = oyun.kimim()
                      and not canli and neden in ('gece', 'oylama') and rol not in ('vampir', 'usak'))
     or not exists (select 1 from oyun.oyuncu where oda_id = o.id and kisi = p_hedef and canli) then
    return;
  end if;
  insert into oyun.hamle (oda_id, el, gece, faz, tur, kisi, hedef)
  values (o.id, o.el, o.gece, 'tahmin', 0, oyun.kimim(), p_hedef)
  on conflict (oda_id, el, gece, faz, tur, kisi) do update set hedef = excluded.hedef;
end $$;

create function public.karnem() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select to_jsonb(k) - 'kisi' || jsonb_build_object('lakap', oyun.lakap(k))
                     from oyun.karne k where k.kisi = oyun.kimim()),
    '{"oyun": 0, "kazanma": 0, "vampir": 0, "vampir_kazanma": 0, "gece_olum": 0,
      "dogru": 0, "toplam": 0, "tahmin": 0, "puan": 0, "lakap": null}')
$$;

create function public.durum(p_kod text) returns jsonb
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
    elsif oyun.gece_isi(ben.rol) and ben.canli then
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
      'gulyabani', ben.gulyabani, 'yarali', ben.yarali, 'hasmi', ben.hasmi, 'sevdigi', ben.sevdigi, 'muradina_erdi', ben.muradina_erdi,
      'ortaklar', case when ben.rol in ('vampir', 'usak') then coalesce((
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
          'ek', case when acik then jsonb_build_object('gulyabani', p.gulyabani, 'sevdigi', p.sevdigi, 'muradina_erdi', p.muradina_erdi) end,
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
    'olay', o.olay,
    'defter', case when acik then (select coalesce(jsonb_agg(jsonb_build_object('gece', gece, 'aksam', aksam, 'gunduz', gunduz) order by gece), '[]')
                 from oyun.defter where oda_id = o.id and el = o.el) end,
    'hesap', case when acik then (
      select coalesce(jsonb_agg(jsonb_build_object('id', kisi, 'dogru', dogru, 'toplam', toplam) order by dogru desc, kisi), '[]')
        from (select q.kisi, count(*) toplam, count(*) filter (where h.hedef = q.dogru) dogru
                from oyun.soru q
                join oyun.oyuncu p on p.oda_id = q.oda_id and p.kisi = q.kisi and not oyun.gece_isi(p.rol)
                left join oyun.hamle h on h.oda_id = q.oda_id and h.el = q.el and h.gece = q.gece
                                      and h.faz = 'gece' and h.tur = q.tur and h.kisi = q.kisi
               where q.oda_id = o.id and q.el = o.el group by q.kisi) z) end
  );
  -- Yanıt boyu 2 KB basamaklarına yuvarlanır, böylece ağı izleyen rolü boydan çıkaramaz.
  return cevap || jsonb_build_object('dolgu', repeat('.', 2048 - length(cevap::text) % 2048));
end $$;

create function public.bildirim_anahtari() returns text
language sql stable security definer set search_path = '' as $$
  select acik from oyun.vapid
$$;

create function public.bildirim_kaydet(p_adres text) returns void
language plpgsql security definer set search_path = '' as $$
declare ben uuid := oyun.profil_tazele();
begin
  if length(p_adres) > 1000 or p_adres !~
     '^https://(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then
    raise exception 'adres_gecersiz';
  end if;
  insert into oyun.abonelik (adres, kisi) values (p_adres, ben)
    on conflict (adres) do update set kisi = excluded.kisi;
  delete from oyun.abonelik where kisi = ben and adres not in (
    select adres from oyun.abonelik where kisi = ben order by adres = p_adres desc limit 5);
end $$;

-- Aşağıdaki üçü yalnızca bildirim gönderen sunucu işlevi içindir.
create function public.bildirim_al(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare oda uuid;
begin
  delete from oyun.bildirim where id = p_id and zaman > now() - interval '1 minute' returning oda_id into oda;
  if oda is null then
    return null;
  end if;
  return (select jsonb_build_object('acik', v.acik, 'gizli', v.gizli, 'adresler', coalesce((
            select jsonb_agg(a.adres) from oyun.oyuncu p join oyun.abonelik a on a.kisi = p.kisi
             where p.oda_id = oda and p.rol is not null and p.son_gorulme > 'epoch'), '[]'))
            from oyun.vapid v);
end $$;

create function public.bildirim_sil(p_adres text) returns void
language sql security definer set search_path = '' as $$
  delete from oyun.abonelik where adres = p_adres
$$;

create function public.vapid_kur(p_acik text, p_gizli jsonb) returns boolean
language sql security definer set search_path = '' as $$
  with e as (insert into oyun.vapid (acik, gizli) values (p_acik, p_gizli) on conflict do nothing returning 1)
  select exists (select 1 from e)
$$;


revoke all on all tables in schema oyun from public, anon, authenticated;
revoke all on all functions in schema oyun from public, anon, authenticated;

revoke all on function
  public.oda_ac(), public.odaya_gir(text), public.odadan_cik(text), public.oyuncu_cikar(text, uuid),
  public.ayar_yaz(text, jsonb), public.oyunu_baslat(text), public.yeniden(text), public.sec(text, int, int, text, int, uuid),
  public.durum(text), public.tahmin_et(text, uuid), public.karnem(), public.bildirim_anahtari(), public.bildirim_kaydet(text),
  public.bildirim_al(uuid), public.bildirim_sil(text), public.vapid_kur(text, jsonb)
from public, anon, authenticated;

grant execute on function
  public.oda_ac(), public.odaya_gir(text), public.odadan_cik(text), public.oyuncu_cikar(text, uuid),
  public.ayar_yaz(text, jsonb), public.oyunu_baslat(text), public.yeniden(text), public.sec(text, int, int, text, int, uuid),
  public.durum(text), public.tahmin_et(text, uuid), public.karnem(), public.bildirim_anahtari(), public.bildirim_kaydet(text)
to authenticated;

grant execute on function
  public.bildirim_al(uuid), public.bildirim_sil(text), public.vapid_kur(text, jsonb)
to service_role;
