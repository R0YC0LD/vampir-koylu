-- PROJE_REF yerine Supabase proje kimliği, ACIK_ANAHTAR yerine herkese açık
-- (publishable) anahtar yazılır.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function oyun.bildirimi_yolla() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://PROJE_REF.supabase.co/functions/v1/gece-bildirimi',
    body := jsonb_build_object('id', new.id),
    headers := '{"Content-Type": "application/json", "apikey": "ACIK_ANAHTAR"}'::jsonb
  );
  return new;
end $$;
revoke all on function oyun.bildirimi_yolla() from public, anon, authenticated;

create or replace trigger bildirimi_yolla after insert on oyun.bildirim
  for each row execute function oyun.bildirimi_yolla();

select cron.schedule('fazlari-ilerlet', '10 seconds', 'select oyun.vadesi_gelenler()');
select cron.schedule('eskileri-sil', '17 * * * *', $$
  select oyun.temizle();
  delete from cron.job_run_details where end_time < now() - interval '2 hours';
$$);
