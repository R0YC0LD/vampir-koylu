// Supabase olmadan denemek için: aynı SQL'i bellekte çalıştırır, Google girişinin
// yerine adresteki ?kisi=1 değerini koyar. Yayına bu dosya girmez.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { veritabaniAc } from './veritabani.mjs';
import { kimlik } from './masa.mjs';

const KOK = fileURLToPath(new URL('..', import.meta.url));
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const ADLAR = ['Zeynep Karaca', 'Mert Aydın', 'Elif Şahin', 'Baran Yıldız', 'Çağla Öztürk', 'İsmail Kurt', 'Deniz Güneş',
  'Hatice Nur Demirtaş', 'Oğuzhan Çelikbilek', 'Ece Polat', 'Mert Aydın', 'Sude Koç', 'Kerem Işık', 'Aslı Tunç', 'Yusuf Eren', 'Pelin Ateş',
  'Onat Bilgin', 'Gökçe Uysal', 'Taha Ergin', 'Nehir Acar', 'Cem Duman', 'Irmak Sezer', 'Arda Toprak', 'Selin Keskin', 'Umut Bozkurt',
  'Defne Aksoy', 'Kaan Özer', 'Melis Arı', 'Tuna Şen', 'Buse Kılıç'];

const SUNUCU = `
const kisi = new URLSearchParams(location.search).get('kisi');
export const oturum = async () => (kisi ? { user: kisi } : null);
export const girisYap = async () => { location.search = '?kisi=1'; };
export const cikisYap = async () => {};
export async function cagir(ad, girdi = {}) {
  const c = await fetch('/rpc/' + ad, { method: 'POST', headers: { kisi }, body: JSON.stringify(girdi) });
  const g = await c.json();
  if (!c.ok) throw new Error(g.hata);
  return g.c;
}`;

const portre = (i) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><rect width="96" height="96" fill="hsl(${i * 47} 45% ${35 + (i * 17) % 50}%)"/>
<circle cx="48" cy="40" r="20" fill="hsl(28 45% ${40 + (i * 13) % 40}%)"/><path d="M12 96c0-24 16-34 36-34s36 10 36 34z" fill="hsl(${i * 91} 50% 30%)"/>
<path d="M28 38c0-26 40-26 40 0-8-10-32-10-40 0z" fill="hsl(${i * 29} 35% 18%)"/></svg>`;

export async function sunucuAc(port) {
  const v = await veritabaniAc();
  for (let i = 0; i < ADLAR.length; i++) {
    await v.kisiEkle(kimlik(i + 1), ADLAR[i], i % 7 === 5 ? null : `http://localhost:${port}/foto/${i + 1}`);
  }
  // Oyun yalnızca https fotoğraf kabul eder, yerel portreler için bu koşul gevşetilir.
  const { rows } = await v.db.query("select pg_get_functiondef('oyun.profil_tazele'::regproc) f");
  await v.db.exec(rows[0].f.replace('https://%', 'http://%'));
  // Denemede bekleme fazları kısalır, gece turları ve oylama gerçek süresinde kalır.
  if (process.env.HIZLI) {
    const f = await v.db.query("select pg_get_functiondef('oyun.faza_gec'::regproc) f");
    await v.db.exec(f.rows[0].f.replaceAll('p_sn', "(case when p_faz in ('rol', 'gece', 'tartisma', 'oylama') then $3 when p_faz = 'sonuc' then 9 else 5 end)")
      .replace(/\(p_oda uuid.*?\)\s+RETURNS/s, '(p_oda uuid, p_faz text, p_sn integer) RETURNS'));
  }
  const tik = setInterval(() => v.db.exec('select oyun.vadesi_gelenler()'), 5000);
  const s = createServer(async (istek, yanit) => {
    const yol = new URL(istek.url, 'http://x').pathname;
    const gonder = (kod, tur, govde) => { yanit.writeHead(kod, { 'content-type': tur, 'cache-control': 'no-store' }); yanit.end(govde); };
    try {
      if (yol.startsWith('/rpc/')) {
        let govde = '';
        for await (const p of istek) govde += p;
        try {
          const c = await v.cagir(kimlik(istek.headers.kisi), yol.slice(5), JSON.parse(govde));
          return gonder(200, 'application/json', JSON.stringify({ c: c ?? null }));
        } catch (e) {
          return gonder(400, 'application/json', JSON.stringify({ hata: e.message }));
        }
      }
      if (yol.startsWith('/foto/')) return gonder(200, TUR['.svg'], portre(Number(yol.slice(6))));
      if (yol === '/js/sunucu.js') return gonder(200, TUR['.js'], SUNUCU);
      const dosya = normalize(join(KOK, yol === '/' ? 'index.html' : decodeURIComponent(yol)));
      if (!dosya.startsWith(normalize(KOK))) return gonder(403, 'text/plain', '');
      gonder(200, TUR[extname(dosya)] ?? 'application/octet-stream', await readFile(dosya));
    } catch {
      gonder(404, 'text/plain', '');
    }
  });
  await new Promise((r) => s.listen(port, '127.0.0.1', r));
  return { ...v, kapat: () => { clearInterval(tik); s.close(); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 5199);
  await sunucuAc(port);
  console.log(`http://localhost:${port}/?kisi=1`);
}
