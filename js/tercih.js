// Yalnızca bu telefonda saklanan tercihler.
const VARSAYILAN = { ses: 'acik', duzey: 'orta', ortam: 'acik', titresim: 'acik' };

export const ayarDegeri = (ad) => localStorage.getItem(ad) ?? VARSAYILAN[ad];
export const ayarYaz = (ad, deger) => localStorage.setItem(ad, deger);

export const hareketsiz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
