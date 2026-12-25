// yonerge: gece ekranındaki tek satır. Uzunlukları birbirine yakın tutulur.
export const ROLLER = {
  vampir: { ad: 'Vampir', sen: 'Vampirsin', yonerge: 'Kurbanının kartına dokun.', tanim: 'Geceleri ortaklarıyla bir kurban seçer. Sayıca yetişirse kazanır.', gece: 'geceleri avdaydı' },
  hekim: { ad: 'Hekim', sen: 'Hekimsin', yonerge: 'Koruyacağın karta dokun.', tanim: 'Her gece birini korur. O kişi vampirlerden kurtulur.', gece: 'geceleri nöbetteydi' },
  falci: { ad: 'Falcı', sen: 'Falcısın', yonerge: 'Falına bakacağına dokun.', tanim: 'Her gece birinin vampir olup olmadığını öğrenir.', gece: 'geceleri fala baktı' },
  avci: { ad: 'Avcı', sen: 'Avcısın', yonerge: 'Cevabın kartına dokun.', tanim: 'Vampirler onu öldürürse içlerinden birini de götürür.' },
  deli: { ad: 'Deli', sen: 'Delisin', yonerge: 'Cevabın kartına dokun.', tanim: 'Köy onu oylamayla gönderirse tek başına kazanır.' },
  muhtar: { ad: 'Muhtar', sen: 'Muhtarsın', yonerge: 'Cevabın kartına dokun.', tanim: 'Oyu iki sayılır. Bunu kimse bilmez, açıklamak ona kalmış.' },
  koylu: { ad: 'Köylü', sen: 'Köylüsün', yonerge: 'Cevabın kartına dokun.', tanim: 'Gece hesap yapar, gündüz vampirleri bulup oyla gönderir.' },
};
export const SECMELI = ['hekim', 'falci', 'avci', 'deli', 'muhtar'];

export const AYARLAR = [
  ['tartisma_sn', 'Tartışma', [[0, 'kişi sayısına göre'], [60, '1 dakika'], [120, '2 dakika'], [180, '3 dakika'], [300, '5 dakika']]],
  ['oylama_sn', 'Oylama', [[20, '20 saniye'], [35, '35 saniye'], [50, '50 saniye'], [75, '75 saniye']]],
  ['tur_sn', 'Gece turu', [[0, 'kişi sayısına göre'], [8, '8 saniye'], [12, '12 saniye'], [16, '16 saniye'], [20, '20 saniye']]],
  ['islem', 'İşlemler', [['kolay', 'kolay'], ['orta', 'orta'], ['zor', 'zor, çarpma da var']]],
  ['acik_oy', 'Oylar', [[true, 'herkes görür'], [false, 'gizli kalır']]],
  ['rol_ac', 'Elenenin rolü', [[true, 'açıklanır'], [false, 'oyun sonuna kadar gizli']]],
];

export const ONERILEN = {
  vampir: 0, hekim: true, falci: true, avci: false, deli: false, muhtar: false,
  tartisma_sn: 0, tur_sn: 0, oylama_sn: 35, islem: 'orta', acik_oy: true, rol_ac: true,
};

// Sunucudaki oyun.lakap ile aynı sıra ve eşikler. [ad, koşul, ilerleme, hedef]
export const LAKAPLAR = {
  gececi: ['Gece kuşu', 'Vampirken 3 el kazan', (k) => k.vampir_kazanma, 3],
  bilge: ['Mezar bilgesi', 'Elendikten sonra 5 vampir bil', (k) => k.tahmin, 5],
  hesapci: ['Hesap ustası', 'En az 30 işlemde yüzde 90 doğru yap', (k) => (k.toplam && k.dogru >= k.toplam * 0.9 ? k.toplam : 0), 30],
  talihsiz: ['Talihsiz', 'Gece 5 kez kurban ol', (k) => k.gece_olum, 5],
  eski: ['Köyün eskisi', '10 el kazan', (k) => k.kazanma, 10],
};
