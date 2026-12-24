// Gece başlayınca oyunculara içeriksiz bir Web Push gönderir. Metni telefon
// kendisi yazar, bu yüzden bildirimde oda, isim ya da rol bulunmaz.
const ADRES = Deno.env.get("SUPABASE_URL")!;
const ANAHTAR = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!).default;
const SERVIS =
  /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const EC = { name: "ECDSA", namedCurve: "P-256" };

const b64 = (veri: Uint8Array) =>
  btoa(String.fromCharCode(...veri)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const metinB64 = (nesne: unknown) => b64(new TextEncoder().encode(JSON.stringify(nesne)));

async function rpc(ad: string, girdi: unknown) {
  const y = await fetch(`${ADRES}/rest/v1/rpc/${ad}`, {
    method: "POST",
    headers: { apikey: ANAHTAR, "Content-Type": "application/json" },
    body: JSON.stringify(girdi),
  });
  if (!y.ok) throw new Error(`${ad}: ${y.status}`);
  const metin = await y.text();
  return metin ? JSON.parse(metin) : null;
}

async function kur() {
  const cift = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]) as CryptoKeyPair;
  const acik = b64(new Uint8Array(await crypto.subtle.exportKey("raw", cift.publicKey)));
  return await rpc("vapid_kur", { p_acik: acik, p_gizli: await crypto.subtle.exportKey("jwk", cift.privateKey) });
}

async function imzala(kaynak: string, gizli: JsonWebKey) {
  const anahtar = await crypto.subtle.importKey("jwk", gizli, EC, false, ["sign"]);
  const govde = metinB64({ typ: "JWT", alg: "ES256" }) + "." + metinB64({
    aud: kaynak,
    exp: Math.floor(Date.now() / 1000) + 3600,
    sub: ADRES,
  });
  const imza = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, anahtar, new TextEncoder().encode(govde));
  return `${govde}.${b64(new Uint8Array(imza))}`;
}

async function yolla(id: string) {
  const is = await rpc("bildirim_al", { p_id: id });
  if (!is) return 0;
  const adresler: string[] = is.adresler.filter((a: string) => SERVIS.test(a));
  const jetonlar = new Map<string, string>();
  for (const kaynak of new Set(adresler.map((a) => new URL(a).origin))) {
    jetonlar.set(kaynak, await imzala(kaynak, is.gizli));
  }
  const sonuclar = await Promise.allSettled(adresler.map(async (adres) => {
    const y = await fetch(adres, {
      method: "POST",
      headers: {
        Authorization: `vapid t=${jetonlar.get(new URL(adres).origin)}, k=${is.acik}`,
        TTL: "60",
        Urgency: "high",
        Topic: "gece",
      },
    });
    if (y.status === 404 || y.status === 410) await rpc("bildirim_sil", { p_adres: adres });
    if (!y.ok) console.error("push", y.status, new URL(adres).host);
    return y.ok;
  }));
  return sonuclar.filter((s) => s.status === "fulfilled" && s.value).length;
}

Deno.serve(async (istek: Request) => {
  const { id, kurulum } = await istek.json().catch(() => ({}));
  if (kurulum === true) return Response.json({ kuruldu: await kur() });
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 400 });
  return Response.json({ giden: await yolla(id) });
});
