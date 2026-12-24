import { ADRES, ANAHTAR } from './ayar.js';

const baglanti = window.supabase.createClient(ADRES, ANAHTAR, { auth: { flowType: 'pkce' } });

export async function oturum() {
  const { data } = await baglanti.auth.getSession();
  return data.session;
}

export async function girisYap() {
  const { error } = await baglanti.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: location.origin + location.pathname,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
}

export const cikisYap = () => baglanti.auth.signOut({ scope: 'local' });

export async function cagir(ad, girdi) {
  const { data, error } = await baglanti.rpc(ad, girdi);
  if (error) throw new Error(error.message);
  return data;
}
