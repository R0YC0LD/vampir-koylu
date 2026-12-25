// taraf: lobide ve kurallarda hangi başlığın altında durduğu.
// yonerge: gece ekranındaki tek satır. Uzunlukları birbirine yakın tutulur.
export const ROLLER = {
  vampir: { taraf: 'vampir', ad: 'Vampir', sen: 'Vampirsin', yonerge: 'Kurbanının kartına dokun.', tanim: 'Geceleri ortaklarıyla bir kurban seçer. Sayıca yetişirse kazanır.', gece: 'geceleri avdaydı' },
  gulyabani: { taraf: 'vampir', ad: 'Gulyabani', sen: 'Gulyabanisin', yonerge: 'Kurbanının kartına dokun.', tanim: 'Vampirlerden biridir ama falcı ona bakınca vampir görmez.' },
  usak: { taraf: 'vampir', ad: 'Uşak', sen: 'Uşaksın', yonerge: 'Cevabın kartına dokun.', tanim: 'Vampirleri tanır, onlar uşağı tanımaz. Vampirler kazanırsa o da kazanır.' },
  hekim: { ad: 'Hekim', sen: 'Hekimsin', yonerge: 'Koruyacağın karta dokun.', tanim: 'Her gece birini korur. O kişi vampirlerden kurtulur.', gece: 'geceleri nöbetteydi' },
  falci: { ad: 'Falcı', sen: 'Falcısın', yonerge: 'Falına bakacağına dokun.', tanim: 'Her gece birinin vampir olup olmadığını öğrenir.', gece: 'geceleri fala baktı' },
  avci: { ad: 'Avcı', sen: 'Avcısın', yonerge: 'Cevabın kartına dokun.', tanim: 'Vampirler onu öldürürse içlerinden birini de götürür.' },
  cilingir: { ad: 'Çilingir', sen: 'Çilingirsin', yonerge: 'Kilitleyeceğin karta dokun.', tanim: 'Her gece birinin kapısını kilitler. O kişinin gece seçimi sayılmaz.', gece: 'geceleri kapı kilitledi' },
  pehlivan: { ad: 'Pehlivan', sen: 'Pehlivansın', yonerge: 'Cevabın kartına dokun.', tanim: 'Vampirlerin ilk saldırısından sağ çıkar, ikincisinde ölür.' },
  deli: { taraf: 'tek', ad: 'Deli', sen: 'Delisin', yonerge: 'Cevabın kartına dokun.', tanim: 'Köy onu oylamayla gönderirse tek başına kazanır.' },
  muhtar: { ad: 'Muhtar', sen: 'Muhtarsın', yonerge: 'Cevabın kartına dokun.', tanim: 'Oyu iki sayılır. Bunu kimse bilmez, açıklamak ona kalmış.' },
  hasim: { taraf: 'tek', ad: 'Hasım', sen: 'Hasımsın', yonerge: 'Cevabın kartına dokun.', tanim: 'Gizli bir hedefi var. Köy o kişiyi oylamayla gönderirse kazanır, oyun sürer.' },
  koylu: { ad: 'Köylü', sen: 'Köylüsün', yonerge: 'Cevabın kartına dokun.', tanim: 'Gece hesap yapar, gündüz vampirleri bulup oyla gönderir.' },
};
export const SECMELI = ['hekim', 'falci', 'avci', 'deli', 'muhtar', 'cilingir', 'pehlivan', 'usak', 'hasim', 'gulyabani'];

export const TARAFLAR = [['koy', 'Köyden yana'], ['vampir', 'Vampirden yana'], ['tek', 'Kendi hesabına']];

export const HALLER = {
  olaylar: ['Gece olayları', 'Dolunay, sis, düğün, kısa gün ya da gizli sandık. İkinci geceden sonra ara sıra gelir, herkese duyurulur.'],
  salgin: ['Salgın', 'Vampirlerin ilk kurbanı ölmez, vampire döner. Bunu kendisi ve vampirler bilir.'],
  sevda: ['Sevdalılar', 'İki kişi birbirine sevdalı başlar. Biri ölürse öteki de ölür.'],
  torba: ['Rol torbası', 'Açık rollerden en fazla beşi çekilir. Hangilerinin oyunda olduğunu kimse bilmez.'],
};

export const OLAYLAR = {
  dolunay: ['Dolunay', 'Vampirler ayrı kişilere giderse bu gece iki kapı çalınır.'],
  sis: ['Sis çöktü', 'Falcı bu gece hiçbir şey göremez.'],
  dugun: ['Köyde düğün var', 'Kimse yalnız kalmıyor, bu gece vampirler saldıramaz.'],
  kisa_gun: ['Kısa gün', 'Yarın tartışma süresi yarıya iner.'],
  gizli_sandik: ['Gizli sandık', 'Yarın kimin kime oy verdiği açıklanmaz.'],
};

export const AYARLAR = [
  ['tartisma_sn', 'Tartışma', [[0, 'kişi sayısına göre'], [60, '1 dakika'], [120, '2 dakika'], [180, '3 dakika'], [300, '5 dakika']]],
  ['oylama_sn', 'Oylama', [[20, '20 saniye'], [35, '35 saniye'], [50, '50 saniye'], [75, '75 saniye']]],
  ['tur_sn', 'Gece turu', [[0, 'kişi sayısına göre'], [8, '8 saniye'], [12, '12 saniye'], [16, '16 saniye'], [20, '20 saniye']]],
  ['islem', 'İşlemler', [['kolay', 'kolay'], ['orta', 'orta'], ['zor', 'zor, çarpma da var']]],
  ['acik_oy', 'Oylar', [[true, 'herkes görür'], [false, 'gizli kalır']]],
  ['rol_ac', 'Elenenin rolü', [[true, 'açıklanır'], [false, 'oyun sonuna kadar gizli']]],
];

const SADE = {
  vampir: 0, ...Object.fromEntries([...SECMELI, 'olaylar', 'salgin', 'sevda', 'torba'].map((x) => [x, false])),
  hekim: true, falci: true, tartisma_sn: 0, tur_sn: 0, oylama_sn: 35,
};
export const ONERILEN = { ...SADE, islem: 'orta', acik_oy: true, rol_ac: true };

// enAz: js/denge.js benzetiminde iki tarafın da şansının kaldığı en küçük kadro.
export const MODLAR = {
  klasik: { ad: 'Klasik', yuz: 'koylu', enAz: 4, tanim: 'Hekim ve falcı. İlk kez oynayanlar bununla başlasın.', ayar: SADE },
  cabuk: { ad: 'Çabuk el', yuz: 'muhtar', enAz: 4, tanim: 'Klasik kadro, kısa süreler. Gündüzler iki dakikayı bulmaz.', ayar: { ...SADE, tartisma_sn: 60, tur_sn: 8, oylama_sn: 20 } },
  firtina: { ad: 'Tekinsiz geceler', yuz: 'cilingir', enAz: 6, tanim: 'Çilingir ve pehlivan var, geceler olaylı geçer.', ayar: { ...SADE, cilingir: true, pehlivan: true, olaylar: true } },
  salgin: { ad: 'Salgın', yuz: 'pehlivan', enAz: 6, tanim: 'Vampirlerin ilk kurbanı onlara katılır.', ayar: { ...SADE, pehlivan: true, salgin: true } },
  sevda: { ad: 'Kara sevda', yuz: 'sevda', enAz: 7, tanim: 'İki sevdalı, bir hasım, bir avcı. Ölümler zincirleme gelebilir.', ayar: { ...SADE, avci: true, hasim: true, sevda: true } },
  sinsi: { ad: 'Herkes yalancı', yuz: 'usak', enAz: 7, tanim: 'Uşak, gulyabani ve deli. Köy için en zoru, falcıya bile güvenme.', ayar: { ...SADE, usak: true, gulyabani: true, deli: true } },
  torba: { ad: 'Karışık torba', yuz: 'falci', enAz: 6, tanim: 'Roller torbadan çekilir, kimin ne olabileceği belli değildir.', ayar: { ...SADE, ...Object.fromEntries([...SECMELI, 'olaylar', 'torba'].map((x) => [x, true])) } },
};
export const modu = (ayar) => Object.keys(MODLAR).find((m) => Object.entries(MODLAR[m].ayar).every(([k, v]) => ayar[k] === v));

// Sunucudaki oyun.lakap ile aynı sıra ve eşikler. [ad, koşul, ilerleme, hedef]
export const LAKAPLAR = {
  gececi: ['Gece kuşu', 'Vampirken 3 el kazan', (k) => k.vampir_kazanma, 3],
  bilge: ['Mezar bilgesi', 'Elendikten sonra 5 vampir bil', (k) => k.tahmin, 5],
  hesapci: ['Hesap ustası', 'En az 30 işlemde yüzde 90 doğru yap', (k) => (k.toplam && k.dogru >= k.toplam * 0.9 ? k.toplam : 0), 30],
  talihsiz: ['Talihsiz', 'Gece 5 kez kurban ol', (k) => k.gece_olum, 5],
  eski: ['Köyün eskisi', '10 el kazan', (k) => k.kazanma, 10],
};
