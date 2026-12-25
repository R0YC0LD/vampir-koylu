# Vampir Köylü tasarım özeti

**Kitle:** Aynı odada oturan, herkesin kendi telefonuna baktığı arkadaş grubu. Bir kişi kodu açar, diğerleri katılır.
**Ton:** ağırbaşlı, el işi, hafif tekinsiz.
**Referans:** Tokat yazması. Ihlamur kalıpla kumaşa basılan iki renkli motif, hafif kayan mürekkep.

## Renk
| Gündüz | Hex |
|---|---|
| Bez | #D9DED2 |
| Açık yüzey | #ECEEE5 |
| Ceviz karası | #26302B |
| İkincil metin | #55605A |
| Kökboya (eylem) | #8C2F55, üstüne #F1F2EA |
| Cehri (seçim, sayaç) | #C9A93A |

| Gece | Hex |
|---|---|
| Zemin | #1B211F |
| Hücre / seçili | #262D2A / #343C38 |
| Metin / ikincil | #A9ADA0 / #858B80 |
| Çerçeve | #6F776E |

Gece paletinde vurgu rengi, beyaz ve kırmızı yok.

## Yazı
Başlık Inknut Antiqua 600, gövde ve sayılar Asap 400/600. Boyutlar 14/16/20/28/40/64.

## Ölçü ve hareket
Aralık 4'ün katları, kenar 16. Köşe 4. Dokunma hedefi en az 48. Basma 160 ms, geçiş 240 ms, sahne 600 ms, `cubic-bezier(.2,.7,.2,1)`. `prefers-reduced-motion` açıkken geçiş yok.

Hareketin dili kalıp baskıdır. Ihlamur kalıp iner, 190 ms'de değer, kalkınca altında baskı kalır (`vurus`). Sesler değme anına kurulur. Sabah ölenler 1,1 saniye arayla basılır, oylar sandıktan tek tek düşer, karar en son gelir. Kurşun ve oylamayla gidende kökboya sıçrar, sevdalının ardından ip çekilir. Akşam gündüz sahnesi geceye karışır; dolunay, sis, düğün, kısa gün ve gizli sandık sahnede görünür. Efektler yalnızca herkesin bildiği olaydan çizilir.

Aynı faz yeniden kurulursa hareketler baştan değil, kaldığı yerden sürer. Oy dökümünde sayı yazılmaz, muhtarın iki oyu belli olur.

## Fotoğraflar
Gündüz dört tonlu baskıdır (`#26302B #55605A #A9B1A3 #ECEEE5`), gece dört koyu ton. İndirilemeyen fotoğrafın yerine baş harf gelir. 88 piksel ve üstünde çerçevelenir. Ölenin üstüne kökboya çapraz çekilir.

## Motifler
On iki olay, hüküm ve lakap çizimi `motif(ad, boy)` ile konur. Kaynak `gorsel/kaynak/motifler-asil.png`; gece tabakasında yalnızca beş olay vardır.

## Rol portreleri
On iki rol ve sevdalılar aynı üç renkli ahşap baskı dilindedir. Kaynak `gorsel/kaynak/roller-asil.png`, `muhtar-asil.png` ve `yeni-roller-asil.png`, palete çekme `ciz.py`. Lobide ve oyun sonunda gündüz tonları, rol ekranında gece tonları kullanılır. Gece hesap ekranında portre gösterilmez.

## Simgeler
On iki simge tek tabakadır: `gorsel/simgeler.webp`, kaynağı `gorsel/kaynak/simgeler-asil.png`. Rengi yazıdan alır, `im(ad, boy)` ile konur, 26 pikselin altına inmez. Gece hesap ekranında simge yoktur.

## Ses
Sesler kodla üretilir, taş avlu yankısından geçer. Menü ve lobide rüzgâr, kuş, aralıklı saz; gündüz rüzgâr ve kuş; gece rüzgâr, cırcır böceği, baykuş. Oylamada davul vuruşu, oy verince mühür, ekran değişirken kumaş hışırtısı. Role göre ses değişmez, gece ekranında dokunma sesi yoktur.

## Geçiş ve kapanış
Ekran değişirken eski ekran kumaş gibi yukarı çekilir, kenarında yazma suyu geçer; gece suyu gösterilmez. Köy kazanınca karanfil yağar, vampir kazanınca yarasalar kalkar.

## Gece ekranı kuralı
Bütün roller, ölüler dahil, aynı iskeleti görür: işlem, tek satır yönerge, fotoğraflı ve numaralı kartlar. Köylü cevabın, vampir kurbanın, hekim koruyacağının, falcı bakacağının, çilingir kilitleyeceğinin kartına dokunur. Yönerge satırlarının uzunluğu yakın tutulur. Kartlar her turda ve her telefonda yeniden karışır. Role bağlı renk, simge, ses, titreşim veya adres değişikliği eklenmez. Fotoğraflar gece dört koyu tona indirilir.
