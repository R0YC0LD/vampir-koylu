# Vampir Köylü

Aynı odadaki arkadaşların kendi telefonlarından oynadığı vampir köylü. Google hesabıyla girilir, biri oda açar, diğerleri kodu yazar ya da QR okutur. Rolleri sunucu dağıtır, anlatıcı gerekmez. En az 4 kişi.

Gece herkes aynı ekranı görür: bir işlem ve üstünde sayı yazan fotoğraflı kartlar. Köylü cevabın kartına, vampir kurbanının kartına dokunur.

## Bilgisayarda denemek

    npm install
    npm run yerel

`http://localhost:5199/?kisi=1` adresini aç, diğer oyuncular için sayıyı değiştir (1-30). Google girişi ve Supabase gerekmez.

    npm test
    python test/tarayici.py 10

İlki kuralları, ikincisi 10 ayrı telefon ekranında tam bir eli dener (Playwright ve Edge gerekir).

## Kurulum

1. Supabase projesinde `sunucu/01-oyun.sql`, ardından `PROJE_REF` değiştirilmiş `sunucu/02-zamanlayici.sql` çalıştırılır.
2. `sunucu/gece-bildirimi` işlevi JWT denetimi kapalı olarak yüklenir ve bir kez `{"kurulum": true}` ile çağrılır.
3. Supabase'de Google sağlayıcısı açılır, site adresi yönlendirme listesine eklenir.
4. Proje adresi ve herkese açık anahtar `js/ayar.js` içine yazılır.
