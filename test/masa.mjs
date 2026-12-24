import { veritabaniAc } from './veritabani.mjs';

export const kimlik = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;

export async function masa(n, { basla = true, ayar = { hekim: false, falci: false } } = {}) {
  const v = await veritabaniAc();
  const kisiler = [];
  for (let i = 1; i <= n; i++) kisiler.push(await v.kisiEkle(kimlik(i), `Kişi ${i}`));
  const kod = await v.cagir(kisiler[0], 'oda_ac');
  for (const k of kisiler.slice(1)) await v.cagir(k, 'odaya_gir', { p_kod: kod.toLowerCase() });
  if (ayar) await v.cagir(kisiler[0], 'ayar_yaz', { p_kod: kod, p_ayar: ayar });
  const durum = (k) => v.cagir(k, 'durum', { p_kod: kod });
  const atla = () => v.db.exec("select oyun.ilerlet(id, true) from oyun.oda");
  const sec = (k, d, hedef, ek = {}) => v.cagir(k, 'sec', {
    p_kod: kod, p_el: d.el, p_gece: d.gece, p_faz: d.faz, p_tur: d.tur, p_hedef: hedef, ...ek });
  const tura = (t) => v.db.exec(
    `update oyun.oda set bitis = clock_timestamp() + make_interval(secs => sure_sn - ${t - 1} * tur_sn - 2)`);
  if (basla) await v.cagir(kisiler[0], 'oyunu_baslat', { p_kod: kod });
  const roller = async () => {
    const { rows } = await v.db.query('select kisi, rol from oyun.oyuncu order by sira');
    return { vampir: rows.filter((r) => r.rol === 'vampir').map((r) => r.kisi),
             koylu: rows.filter((r) => r.rol === 'koylu').map((r) => r.kisi),
             ozel: Object.fromEntries(rows.filter((r) => !['vampir', 'koylu'].includes(r.rol)).map((r) => [r.rol, r.kisi])) };
  };
  return { ...v, kisiler, kod, durum, atla, sec, tura, roller };
}
