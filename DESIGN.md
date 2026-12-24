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

Hareketin dili kalıp baskıdır: yeni gelen, ölen ve giden kişi kumaşa basılır gibi yerine oturur. Akşam gündüz sahnesi geceye karışır, ay doğar, pencereler yanar, yarasalar geçer. Oylar tek tek açılır, karar en son gelir.

## Rol portreleri
Altı rol aynı üç renkli ahşap baskı dilindedir. Kaynak `gorsel/kaynak/roller-asil.png`, palete çekme `ciz.py`. Lobide ve oyun sonunda gündüz tonları, rol ekranında gece tonları kullanılır. Gece hesap ekranında portre gösterilmez.

## Ses
Herkeste aynı: gece rüzgâr ve cırcır böceği, gündüz hafif rüzgâr, oylamada davul vuruşu. Role göre ses değişmez.

## Gece ekranı kuralı
Bütün roller, ölüler dahil, aynı iskeleti görür: işlem, tek satır yönerge, fotoğraflı ve numaralı kartlar. Köylü cevabın, vampir kurbanın, hekim koruyacağının, falcı bakacağının kartına dokunur. Yönerge satırlarının uzunluğu yakın tutulur. Kartlar her turda ve her telefonda yeniden karışır. Role bağlı renk, simge, ses, titreşim veya adres değişikliği eklenmez. Fotoğraflar gece dört koyu tona indirilir.
