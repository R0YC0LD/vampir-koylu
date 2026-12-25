# Vampir Köylü

Aynı odadaki arkadaşların kendi telefonlarından oynadığı vampir köylü. Google hesabıyla girilir, biri oda açar, diğerleri kodu yazar ya da QR okutur. Rolleri sunucu dağıtır, anlatıcı gerekmez. En az 4 kişi.

Gece herkes aynı ekranı görür: bir işlem ve üstünde sayı yazan fotoğraflı kartlar. Köylü cevabın kartına, vampir kurbanının, hekim koruyacağının, falcı falına bakacağının, çilingir kapısını kilitleyeceğinin kartına dokunur. Diğer roller gece köylü gibi hesap yapar.

Elenen köylü gündüzleri gizlice vampir tahmini bırakır. Oyun bitince geceler defterden okunur, puanlar oda boyunca birikir. Uzun vadeli sayılar ve lakaplar menüdeki karnededir.

Lobideki oyun modları (`js/roller.js`, `MODLAR`) rolleri, köy hallerini ve süreleri tek dokunuşla kurar: gece olayları, salgın, sevdalılar ve rol torbası.

Odayı açan rolleri, vampir sayısını, süreleri, işlem zorluğunu, oyların ve elenenin rolünün açıklanıp açıklanmayacağını lobide seçer. Vampir sayısı "otomatik" kaldığında kişi sayısına ve açık rollere göre belirlenir. Bu hesap `oyun.otomatik_vampir` ile `js/denge.js` içinde aynıdır, birini değiştiren ötekini de değiştirir. Lobideki kazanma payı `js/denge.js` içindeki benzetimin tahminidir, gerçek oyunlardan ölçülmüş değildir.

## Bilgisayarda denemek

    npm install
    npm run yerel

`http://localhost:5199/?kisi=1` adresini aç, diğer oyuncular için sayıyı değiştir (1-30). Google girişi ve Supabase gerekmez.

    npm test
    python test/tarayici.py 10
    python test/modlar.py "Karışık torba" 9
    python test/sesler.py

İlki kuralları, ikincisi 10 ayrı telefon ekranında tam bir eli, üçüncüsü seçilen modu rasgele oynayarak dener (Playwright ve Edge gerekir).

## Kurulum

1. Supabase projesinde `sunucu/01-oyun.sql`, ardından `PROJE_REF` ve `ACIK_ANAHTAR` doldurulmuş `sunucu/02-zamanlayici.sql` çalıştırılır.
2. `sunucu/gece-bildirimi` işlevi yüklenir ve herkese açık anahtar `apikey` başlığında olacak şekilde bir kez `{"kurulum": true}` ile çağrılır.
3. Supabase'de Google sağlayıcısı açılır, site adresi yönlendirme listesine eklenir.
4. Proje adresi ve herkese açık anahtar `js/ayar.js` içine yazılır.
