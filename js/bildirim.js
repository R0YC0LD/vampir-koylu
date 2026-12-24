import { cagir } from './sunucu.js';

const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const anaEkranda = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

export function bildirimDurumu() {
  if (iOS && !anaEkranda) return 'ana-ekran';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'yok';
  return { granted: 'acik', denied: 'engelli', default: 'kapali' }[Notification.permission];
}

const coz = (metin) => Uint8Array.from(
  atob(metin.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function bildirimleriAc() {
  if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') return;
  const kayit = await navigator.serviceWorker.ready;
  const anahtar = await cagir('bildirim_anahtari');
  if (!anahtar) throw new Error('bildirim_hazir_degil');
  const abonelik = await kayit.pushManager.getSubscription()
    ?? await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: coz(anahtar) });
  await cagir('bildirim_kaydet', { p_adres: abonelik.endpoint });
}

export function hizmetiKaydet() {
  navigator.serviceWorker?.register('sw.js').catch(() => {});
}

export async function bildirimleriTopla() {
  const kayit = await navigator.serviceWorker?.getRegistration();
  for (const b of await kayit?.getNotifications?.() ?? []) b.close();
}
